import { useState, useEffect, useRef } from 'react';
import { Track, PlaybackState, SynthParams } from './types';
import { PRESETS } from './presets';
import {
  initAudioEngine,
  ensureAudioContextRunning,
  getAudioContext,
  setMasterVolume,
  triggerSynthNote,
  triggerKick,
  triggerSnare,
  triggerHihat,
  triggerClap,
  triggerRhodesChord,
  triggerVocalChop,
  triggerScratchFX,
  triggerVinylCrackle,
  triggerBrassStab,
  triggerPercBell,
  bounceProjectToWav
} from './audioEngine';

import Visualizer from './components/Visualizer';
import SynthEditor from './components/SynthEditor';
import PianoRoll from './components/PianoRoll';
import Mixer from './components/Mixer';
import SongArranger from './components/SongArranger';

import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  Sliders,
  Music,
  Maximize2,
  ListRestart,
  VolumeX,
  Radio,
  Power,
  Layers,
  Sparkles,
  HelpCircle,
  Clock,
  Volume1
} from 'lucide-react';

export default function App() {
  // Loaded presets and tracks state
  const [currentPresetIndex, setCurrentPresetIndex] = useState<number>(0);
  const [tracks, setTracks] = useState<Track[]>([]);
  const [selectedTrackId, setSelectedTrackId] = useState<string>('track-lead');
  const [activeTab, setActiveTab] = useState<'sequencer' | 'synth' | 'arranger'>('sequencer');

  // Song Arranger State
  const [arrangement, setArrangement] = useState<(number | null)[]>(Array(16).fill(null));
  const [playbackMode, setPlaybackMode] = useState<'pattern' | 'song'>('pattern');

  // Playback state
  const [playback, setPlayback] = useState<PlaybackState>({
    playing: false,
    bpm: 126,
    currentStep: 0,
    looping: true,
  });

  const [masterVol, setMasterVol] = useState<number>(0.7);
  const [audioEngineStarted, setAudioEngineStarted] = useState<boolean>(false);
  const [showInfoPanel, setShowInfoPanel] = useState<boolean>(true);
  const [isBouncing, setIsBouncing] = useState<boolean>(false);

  // Mutable refs for playback tracking to prevent interval delays
  const currentStepRef = useRef<number>(0);
  const globalStepRef = useRef<number>(0);
  const intervalIdRef = useRef<any>(null);

  // Frequency lists for note map conversions
  const leadFrequencies = [523.25, 440.00, 392.00, 329.63, 293.66, 261.63, 220.00, 196.00]; // C5 down to G3 (Pentatonic minor scale)
  const bassFrequencies = [130.81, 110.00, 98.00, 82.41, 73.42, 65.41, 55.00, 49.00];    // C3 down to G1

  // Load preset on mount or index change
  useEffect(() => {
    const selectedPreset = PRESETS[currentPresetIndex];
    if (selectedPreset) {
      // Re-map simple tracks inside preset to full Track structures
      const formattedTracks: Track[] = selectedPreset.tracks.map((t) => {
        let name = "Synth";
        let type: 'synth' | 'bass' | 'drum' | 'sampler' = 'synth';
        if (t.id === 'track-lead') {
          name = "Synth Lead";
          type = 'synth';
        } else if (t.id === 'track-bass') {
          name = "Bass Synth";
          type = 'bass';
        } else if (t.id === 'track-drum') {
          name = "Drum Machine";
          type = 'drum';
        } else if (t.id === 'track-sampler') {
          name = "Sampler MPC";
          type = 'sampler';
        }

        return {
          id: t.id,
          name,
          type,
          volume: t.volume,
          pan: t.pan,
          muted: t.muted,
          soloed: false,
          synthParams: t.synthParams,
          grid: JSON.parse(JSON.stringify(t.grid)), // deep copy
        };
      });

      setTracks(formattedTracks);
      setPlayback((prev) => ({
        ...prev,
        bpm: selectedPreset.bpm,
        currentStep: 0
      }));
      currentStepRef.current = 0;
    }
  }, [currentPresetIndex]);

  // Handle master volume adjustments
  useEffect(() => {
    setMasterVolume(masterVol);
  }, [masterVol, audioEngineStarted]);

  // POWER UP & PLAY SCHEDULER
  const handlePowerOn = () => {
    initAudioEngine();
    setAudioEngineStarted(true);
    setMasterVolume(masterVol);
  };

  const handlePlayToggle = () => {
    if (!audioEngineStarted) {
      initAudioEngine();
      setAudioEngineStarted(true);
    }
    
    ensureAudioContextRunning();

    setPlayback((prev) => {
      const nextPlaying = !prev.playing;
      
      if (nextPlaying) {
        startScheduler(prev.bpm);
      } else {
        stopScheduler();
      }

      return { ...prev, playing: nextPlaying };
    });
  };

  const handleStop = () => {
    stopScheduler();
    setPlayback((prev) => ({ ...prev, playing: false, currentStep: 0 }));
    currentStepRef.current = 0;
    globalStepRef.current = 0;
  };

  const updateBPM = (newBPM: number) => {
    setPlayback((prev) => {
      const updated = { ...prev, bpm: newBPM };
      if (prev.playing) {
        // Hot-swap interval triggers
        stopScheduler();
        startScheduler(newBPM);
      }
      return updated;
    });
  };

  // SCHEDULER IMPLEMENTATION
  const startScheduler = (bpm: number) => {
    // 16th notes calculation: beats per minute * 4 steps per beat.
    const stepsPerSec = (bpm * 4) / 60;
    const stepDurationMs = (1 / stepsPerSec) * 1000;

    const playTick = () => {
      let step = currentStepRef.current;
      const globalStep = globalStepRef.current;
      const currentBar = Math.floor(globalStep / 16) % arrangement.length;
      
      triggerStepAudio(step, currentBar);

      // Advance clock
      const nextStep = (step + 1) % 16;
      currentStepRef.current = nextStep;
      globalStepRef.current = globalStep + 1;
      setPlayback((prev) => ({ ...prev, currentStep: step }));
    };

    // First trigger immediately
    playTick();

    // Establish repeating clock interval
    intervalIdRef.current = setInterval(playTick, stepDurationMs);
  };

  const stopScheduler = () => {
    if (intervalIdRef.current) {
      clearInterval(intervalIdRef.current);
      intervalIdRef.current = null;
    }
  };

  // AUDIO PLAYER SCHEDULER FOR TRIGGERING ACTIVE GRID NODES
  const triggerStepAudio = (stepIndex: number, currentBar: number = 0) => {
    const ctx = getAudioContext();
    if (!ctx) return;

    const schedTime = ctx.currentTime;
    
    // Choose what to play based on playback mode
    let activeTracks = tracks;
    let fallbackPresetId = currentPresetIndex;
    
    // In song mode, pull down the arrangement pattern dynamically if different from edited tracks
    if (playbackMode === 'song') {
      const patternId = arrangement[currentBar];
      if (patternId !== null && patternId !== currentPresetIndex) {
        const preset = PRESETS[patternId];
        fallbackPresetId = patternId;
        if (preset) {
           activeTracks = preset.tracks.map((t) => {
            let name = "Synth";
            let type: 'synth' | 'bass' | 'drum' | 'sampler' = 'synth';
            if (t.id === 'track-lead') {
              type = 'synth';
            } else if (t.id === 'track-bass') {
              type = 'bass';
            } else if (t.id === 'track-drum') {
              type = 'drum';
            } else if (t.id === 'track-sampler') {
              type = 'sampler';
            }
            return {
              id: t.id,
              name,
              type,
              volume: t.volume,
              pan: t.pan,
              muted: t.muted,
              soloed: false,
              synthParams: t.synthParams,
              grid: t.grid,
            };
           });
        } else {
           activeTracks = []; // Empty or unknown pattern
        }
      } else if (patternId === null) {
        activeTracks = []; // empty bar
      }
    }

    // Check if any track is soloed
    const hasSoloedTrack = activeTracks.some((t) => t.soloed);

    activeTracks.forEach((track) => {
      // Solo/Mute logical gates
      if (track.muted) return;
      if (hasSoloedTrack && !track.soloed) return;

      const trackVol = track.volume;
      const trackPan = track.pan;

      // Determine genre-specific drum kit to pass down
      const presetName = PRESETS[fallbackPresetId]?.name || '';
      let kit = 'trap-808';
      if (presetName === 'Boom Bap') {
        kit = 'vintage-mpc';
      } else if (presetName === 'Sunset R&B') {
        kit = 'neo-soul';
      } else if (presetName === 'Neon Synthwave' || presetName === 'Ambient Dreamscape') {
        kit = 'lofi-vinyl';
      }

      // Handle Drum Track Synthesizers with dynamic kit selection
      if (track.type === 'drum') {
        // [0: Hi-hat, 1: Clap, 2: Snare, 3: Kick]
        if (track.grid[0]?.[stepIndex]) triggerHihat(trackVol, trackPan, schedTime, kit);
        if (track.grid[1]?.[stepIndex]) triggerClap(trackVol, trackPan, schedTime, kit);
        if (track.grid[2]?.[stepIndex]) triggerSnare(trackVol, trackPan, schedTime, kit);
        if (track.grid[3]?.[stepIndex]) triggerKick(trackVol, trackPan, schedTime, kit);
      }

      // Handle Sampler Track (Hip-Hop / R&B acoustic stabs & cuts)
      else if (track.type === 'sampler') {
        const stepSecs = (60 / (playback.bpm * 4));

        // Rows mapping:
        // 0: Vocal Hey
        // 1: Vocal Ouh
        // 2: Rhodes Chord A
        // 3: Rhodes Chord B
        // 4: Horn Stab
        // 5: Scratch (wicka-wicka!)
        // 6: Perc Bell
        // 7: Vinyl Crackle Loop (continuous crackle trigger)
        if (track.grid[0]?.[stepIndex]) triggerVocalChop('hey', trackVol, trackPan, schedTime);
        if (track.grid[1]?.[stepIndex]) triggerVocalChop('ouh', trackVol, trackPan, schedTime);
        if (track.grid[2]?.[stepIndex]) triggerRhodesChord(0, trackVol, trackPan, schedTime, stepSecs * 4);
        if (track.grid[3]?.[stepIndex]) triggerRhodesChord(1, trackVol, trackPan, schedTime, stepSecs * 4);
        if (track.grid[4]?.[stepIndex]) triggerBrassStab(trackVol, trackPan, schedTime, stepSecs * 2);
        if (track.grid[5]?.[stepIndex]) triggerScratchFX(trackVol, trackPan, schedTime);
        if (track.grid[6]?.[stepIndex]) triggerPercBell(trackVol, trackPan, schedTime);
        if (track.grid[7]?.[stepIndex]) triggerVinylCrackle(trackVol, trackPan, schedTime, stepSecs * 8);
      }

      // Handle Lead Synth
      else if (track.type === 'synth' && track.synthParams) {
        track.grid.forEach((row, rowIndex) => {
          if (row[stepIndex]) {
            const freq = leadFrequencies[rowIndex] || 440;
            triggerSynthNote(freq, track.synthParams!, trackVol, trackPan, schedTime, 0.22);
          }
        });
      }

      // Handle Bass Synth
      else if (track.type === 'bass' && track.synthParams) {
        track.grid.forEach((row, rowIndex) => {
          if (row[stepIndex]) {
            const freq = bassFrequencies[rowIndex] || 110;
            triggerSynthNote(freq, track.synthParams!, trackVol, trackPan, schedTime, 0.28);
          }
        });
      }
    });
  };

  // TRACK UPDATER EVENTS
  const handleToggleCell = (trackId: string, rowIndex: number, stepIndex: number) => {
    // If audio isn't initialized, start it on first write gesture to be helpful
    if (!audioEngineStarted) {
      handlePowerOn();
    }

    setTracks((prevTracks) =>
      prevTracks.map((track) => {
        if (track.id !== trackId) return track;
        const newGrid = track.grid.map((row) => [...row]);
        newGrid[rowIndex][stepIndex] = !newGrid[rowIndex][stepIndex];
        return { ...track, grid: newGrid };
      })
    );
  };

  const handleClearTrack = (trackId: string) => {
    setTracks((prevTracks) =>
      prevTracks.map((track) => {
        if (track.id !== trackId) return track;
        const newGrid = track.grid.map((row) => row.map(() => false));
        return { ...track, grid: newGrid };
      })
    );
  };

  const handleRandomizeTrack = (trackId: string) => {
    setTracks((prevTracks) =>
      prevTracks.map((track) => {
        if (track.id !== trackId) return track;
        const newGrid = track.grid.map((row, rIndex) =>
          row.map(() => {
            // Procedural generation: density differs based on track context
            const probability =
              track.type === 'drum'
                ? rIndex === 3 // Kick drum on downbeats primarily
                  ? 0.35
                  : 0.15
                : 0.08; // Arpeggiated rare lead synth notes
            return Math.random() < probability;
          })
        );
        return { ...track, grid: newGrid };
      })
    );
  };

  const handleVolumeChange = (id: string, volume: number) => {
    setTracks((prev) => prev.map((t) => (t.id === id ? { ...t, volume } : t)));
  };

  const handlePanChange = (id: string, pan: number) => {
    setTracks((prev) => prev.map((t) => (t.id === id ? { ...t, pan } : t)));
  };

  const handleMuteToggle = (id: string) => {
    setTracks((prev) => prev.map((t) => (t.id === id ? { ...t, muted: !t.muted } : t)));
  };

  const handleSoloToggle = (id: string) => {
    setTracks((prev) => {
      const track = prev.find((t) => t.id === id);
      if (!track) return prev;
      const willSolo = !track.soloed;
      return prev.map((t) => (t.id === id ? { ...t, soloed: willSolo } : t));
    });
  };

  const handleEffectChange = (id: string, effect: 'delay'|'reverb', val: number) => {
    setTracks((prev) => prev.map((t) => (t.id === id ? { ...t, effects: { ...(t.effects || { delay: 0, reverb: 0 }), [effect]: val } } : t)));
  };

  const handleColorChange = (id: string, color: string) => {
    setTracks((prev) => prev.map((t) => (t.id === id ? { ...t, color } : t)));
  };

  const handleSynthParamChange = (newParams: SynthParams) => {
    setTracks((prev) =>
      prev.map((t) => (t.id === selectedTrackId ? { ...t, synthParams: newParams } : t))
    );
  };

  const currentSelectedTrack = tracks.find((t) => t.id === selectedTrackId);

  const handleBounceWav = async () => {
    if (!audioEngineStarted) {
      handlePowerOn();
    }

    setIsBouncing(true);

    try {
      const activePresetName = PRESETS[currentPresetIndex]?.name || 'DAW Project';

      const wavBlob = await bounceProjectToWav(
        tracks,
        playback.bpm,
        activePresetName,
        leadFrequencies,
        bassFrequencies
      );

      // Create download anchor and trigger browser download
      const url = URL.createObjectURL(wavBlob);
      const link = document.createElement('a');
      link.href = url;

      const cleanName = activePresetName.toLowerCase().replace(/\s+/g, '-');
      link.download = `ardour-bounce-${cleanName}-${playback.bpm}bpm.wav`;

      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (e) {
      console.error('Error bouncing project to WAV:', e);
    } finally {
      setIsBouncing(false);
    }
  };

  // Clear ticking clock timers on component destruction
  useEffect(() => {
    return () => {
      stopScheduler();
    };
  }, []);

  return (
    <div className="min-h-screen bg-[#0b0c0e] text-[#b3b3b3] flex flex-col font-sans selection:bg-[#ff4e00]/30 selection:text-white">
      
      {/* POWER WARNING MODAL OVERLAY (Autoplay work-around) */}
      {!audioEngineStarted && (
        <div id="audio-power-modal" className="fixed inset-0 bg-[#0b0c0e]/95 backdrop-blur-md z-50 flex flex-col justify-center items-center p-6 text-center animate-fade-in">
          <div className="max-w-md bg-[#151619] border border-[#2a2a2a] rounded-2xl p-8 shadow-2xl relative flex flex-col items-center">
            
            <div className="w-16 h-16 rounded-full bg-[#ff4e00]/10 border border-[#ff4e00]/20 flex items-center justify-center mb-5 animate-pulse">
              <Power className="w-8 h-8 text-[#ff4e00]" />
            </div>

            <h1 className="text-xl font-mono font-bold tracking-tight text-white uppercase">
              Digital Audio Workstation
            </h1>
            
            <p className="text-slate-400 text-xs font-mono mt-1 uppercase tracking-widest text-[9px] text-[#ff4e00]/80">
              Web Audio Synthesizer Engine
            </p>

            <div className="my-6 border-y border-[#2a2a2a] py-4 w-full">
              <p className="text-xs text-slate-400 leading-relaxed text-left">
                To comply with browser security constraints, audio processing must be started manually. Clicking below compiles the real-time DSP, white noise buffers, oscillators, and multi-track routing matrices.
              </p>
              
              <ul className="mt-3 text-[10px] font-mono text-slate-500 space-y-1 text-left list-disc list-inside">
                <li>3-Channel DSP synthesis chains</li>
                <li>Fully-custom ADSR analog simulator</li>
                <li>Live spectral FFT Visualizer</li>
              </ul>
            </div>

            <button
              id="power-daw-engine-btn"
              onClick={handlePowerOn}
              className="w-full flex items-center justify-center space-x-2 py-3 px-6 rounded-lg bg-[#ff4e00] hover:bg-[#ff6a22] font-bold text-black font-mono transition-all uppercase cursor-pointer text-xs shadow-lg shadow-[#ff4e00]/20 hover:scale-[1.02]"
            >
              <Power className="w-4 h-4 fill-black text-black" />
              <span>POWER ON DAW ENGINE</span>
            </button>
          </div>
        </div>
      )}

      {/* TOP DESKTOP HEADER BAR (Inspired by Ardour hardware metrics) */}
      <header className="bg-[#151619] border-b border-[#2a2a2a] px-4 py-3 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 shrink-0">
        
        {/* BRAND & STATS */}
        <div className="flex items-center space-x-3 justify-between lg:justify-start">
          <div className="flex items-center space-x-2 pr-4 border-r border-[#2a2a2a]">
            <div className="w-8 h-8 rounded bg-[#ff4e00] flex items-center justify-center shadow-md shadow-[#ff4e00]/15">
              <Music className="w-4.5 h-4.5 text-black stroke-[3]" />
            </div>
            <div>
              <span className="text-xs font-mono font-bold tracking-tight text-white block leading-none">
                ARDOUR WEB-DAW
              </span>
              <span className="text-[8px] font-mono text-[#00ff88] font-bold uppercase tracking-widest block mt-0.5 animate-pulse">
                ● DSP ONLINE
              </span>
            </div>
          </div>

          {/* Quick preset selector */}
          <div className="flex items-center space-x-1.5" id="presets-selector-panel">
            <span className="text-[9px] font-mono text-slate-500 select-none hidden sm:inline uppercase">
              Preset:
            </span>
            <div className="flex rounded bg-[#0b0c0e] p-0.5 border border-[#2a2a2a]" id="preset-buttons">
              {PRESETS.map((p, index) => (
                <button
                  key={index}
                  id={`btn-preset-${index}`}
                  onClick={() => setCurrentPresetIndex(index)}
                  className={`px-2.5 py-1 text-[9px] font-mono rounded font-semibold transition-all cursor-pointer ${
                    currentPresetIndex === index
                      ? 'bg-[#ff4e00] text-black shadow-inner shadow-black/20'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                  title={p.description}
                >
                  {p.name.replace("Midnight ", "").replace("Neon ", "").replace("Ambient ", "")}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* HIGH PRECISION TRANSPORT GRID */}
        <div className="flex items-center space-x-2.5 justify-center lg:justify-start bg-[#0b0c0e] py-1.5 px-3 rounded-lg border border-[#2a2a2a] max-w-full overflow-x-auto">
          {/* PLAY / PAUSE */}
          <button
            id="transport-play-btn"
            onClick={handlePlayToggle}
            className={`cursor-pointer w-9 h-9 flex items-center justify-center rounded-full transition-all text-black ${
              playback.playing
                ? 'bg-[#ff4444] shadow-lg shadow-rose-900/30 glow-red'
                : 'bg-[#00ff88] shadow-lg shadow-green-900/20 hover:bg-[#2eff9e]'
            }`}
            title={playback.playing ? "Pause loop" : "Begin sequential synthesis loop"}
          >
            {playback.playing ? <Pause className="w-4 h-4 fill-black text-black" /> : <Play className="w-4 h-4 fill-black text-black ml-0.5" />}
          </button>

          {/* STOP / RESET */}
          <button
            id="transport-stop-btn"
            onClick={handleStop}
            className="cursor-pointer w-8 h-8 flex items-center justify-center rounded bg-[#2a2a2a] border border-[#3a3a3a] text-white hover:bg-[#3a3a3a]"
            title="Stop loop and return cursor to step zero"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          {/* LOOPING */}
          <button
            id="transport-loop-btn"
            onClick={() => setPlayback((prev) => ({ ...prev, looping: !prev.looping }))}
            className={`cursor-pointer px-2.5 h-8 text-[9px] font-mono font-bold rounded border transition-all ${
              playback.looping
                ? 'bg-[#00d4ff]/10 border-[#00d4ff]/30 text-[#00d4ff]'
                : 'bg-[#151619] border-[#2a2a2a] text-slate-500 hover:text-slate-400'
            }`}
          >
            LOOPING
          </button>

          <div className="w-px h-6 bg-[#2a2a2a] mx-1" />

          {/* BPM CHANGER */}
          <div className="flex items-center space-x-2" id="bpm-fader-block">
            <Clock className="w-3.5 h-3.5 text-slate-500" />
            <span className="text-[10px] font-mono font-bold text-slate-300 w-14">
              {playback.bpm} BPM
            </span>
            <input
              id="master-bpm-slider"
              type="range"
              min="60"
              max="180"
              step="1"
              value={playback.bpm}
              onChange={(e) => updateBPM(parseInt(e.target.value))}
              className="w-16 sm:w-24 accent-[#ff4e00] bg-[#151619] appearance-none h-1 cursor-pointer"
            />
          </div>

          <div className="w-px h-6 bg-[#2a2a2a] mx-1 select-none" />

          {/* MASTER VOLUME KNOB */}
          <div className="flex items-center space-x-1.5" id="master-vol-knob">
            <Volume2 className="w-3.5 h-3.5 text-slate-500" />
            <span className="text-[10px] font-mono text-slate-400 w-9">
              {Math.round(masterVol * 100)}%
            </span>
            <input
              id="master-volume-fader"
              type="range"
              min="0.0"
              max="1.0"
              step="0.05"
              value={masterVol}
              onChange={(e) => setMasterVol(parseFloat(e.target.value))}
              className="w-16 sm:w-20 accent-[#00d4ff] bg-[#151619] appearance-none h-1 cursor-pointer"
            />
          </div>

          <div className="w-px h-6 bg-[#2a2a2a] mx-1" />

          {/* BOUNCE TO WAV BUTTON */}
          <button
            id="bounce-wav-btn"
            onClick={handleBounceWav}
            disabled={isBouncing}
            className={`cursor-pointer px-3 py-1.5 text-[9px] font-mono font-bold rounded border transition-all flex items-center gap-1.5 shrink-0 ${
              isBouncing
                ? 'bg-[#ffe600]/10 border-[#ffe600]/30 text-[#ffe600] animate-pulse cursor-not-allowed'
                : 'bg-[#ff4e00]/10 border-[#ff4e00]/30 text-[#ff4e00] hover:bg-[#ff4e00]/20 hover:border-[#ff4e00]/50'
            }`}
            title="Compile output mix offline and export as a high-quality 16-bit stereo WAV file"
          >
            {isBouncing ? (
              <span className="flex items-center gap-1 animate-pulse">BOUNCING...</span>
            ) : (
              <>
                <Maximize2 className="w-3 h-3 rotate-45 text-[#ff4e00]" />
                <span>BOUNCE MIX (WAV)</span>
              </>
            )}
          </button>
        </div>

        {/* LIVE TIME RESOLUTION & SAMPLE RATES */}
        <div className="hidden sm:flex items-center space-x-3 text-[10px] font-mono text-slate-500 self-center">
          <div className="flex flex-col bg-black px-3 py-1 rounded border border-[#2a2a2a] min-w-[130px]" id="primary-clock">
            <div className="text-[8px] text-[#555] uppercase tracking-widest font-mono line-none">Primary Clock</div>
            <div className="text-base font-mono text-[#00ff88] leading-none tracking-wider mt-0.5">
              00:00:16:{(playback.currentStep + 1).toString().padStart(2, '0')}
            </div>
          </div>
          <div className="bg-[#0b0c0e] px-2 py-1.5 rounded border border-[#2a2a2a] text-[9px]">
            LATENCY: <span className="text-[#00ff88] font-bold">~12ms</span>
          </div>
        </div>
      </header>

      {/* DASHBOARD SYSTEM WORKSPACE */}
      <main className="flex-1 overflow-y-auto p-4 space-y-4" id="primary-daw-workspace">
        
        {/* BRIEF WORKSPACE TIPS ROW (Dismisable) */}
        {showInfoPanel && (
          <div className="bg-[#151619] border border-[#2a2a2a] p-3 rounded-lg flex items-center justify-between text-xs text-slate-300 shadow">
            <div className="flex items-center space-x-2">
              <Sparkles className="w-4 h-4 text-[#ff4e00] fill-[#ff4e00]/20 shrink-0" />
              <p className="leading-relaxed">
                <strong>Ardour Synthesizer Studio:</strong> Multi-track sequencing running completely in client sandboxes! Toggle note cells in the grid, dial custom frequencies in the **SYNTH DECK** tab, and monitor outputs inside the master oscilloscope analyzer immediately.
              </p>
            </div>
            <button
              id="dismiss-help-tip-btn"
              onClick={() => setShowInfoPanel(false)}
              className="text-[#ff4e00] hover:text-[#ff6a22] ml-3 text-[11px] font-mono underline cursor-pointer hover:no-underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* TOP ROW bento grids: Mixer Track Lists (Left) & Master Analyser Output (Right) */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
          
          {/* TRACK LISTING CARD BLOCK (Col Span 4) */}
          <div className="xl:col-span-4 flex flex-col bg-[#0b0c0e] border border-[#2a2a2a] rounded-lg p-3.5 shadow-xl">
            <h2 className="text-xs font-mono font-bold text-slate-300 mb-3 uppercase tracking-wider flex items-center space-x-1.5">
              <Layers className="w-4 h-4 text-slate-400" />
              <span>DASHBOARD SOUND TRACKS</span>
            </h2>

            <div className="space-y-2 flex-1 flex flex-col justify-between" id="track-selectors-list">
              <div className="space-y-2">
                {tracks.map((track) => {
                  const isSelected = track.id === selectedTrackId;
                  const isPlayingBeat = playback.playing && track.grid.some(row => row[playback.currentStep]);
                  
                  return (
                    <div
                      key={track.id}
                      id={`track-list-item-${track.id}`}
                      onClick={() => setSelectedTrackId(track.id)}
                      className={`flex items-center justify-between p-3 rounded-lg border transition-all cursor-pointer ${
                        isSelected
                          ? track.type === 'drum'
                            ? 'bg-[#00ff88]/5 border-[#00ff88] shadow-md shadow-[#00ff88]/10'
                            : track.type === 'bass'
                              ? 'bg-[#ffaa00]/5 border-[#ffaa00] shadow-md shadow-[#ffaa00]/10'
                              : 'bg-[#00d4ff]/5 border-[#00d4ff] shadow-md shadow-[#00d4ff]/10'
                          : 'bg-[#151619]/60 border-[#2a2a2a] hover:bg-[#151619] hover:border-[#3a3a3a]'
                      }`}
                    >
                      <div className="flex items-center space-x-2.5 min-w-0">
                        {/* Selected Tracker Neon Spot */}
                        <div
                          className={`w-1.5 h-6 rounded-sm ${
                            isPlayingBeat && !track.muted
                              ? 'animate-pulse bg-[#ff4444] shadow-sm'
                              : isSelected
                                ? track.type === 'drum'
                                  ? 'bg-[#00ff88]'
                                  : track.type === 'bass'
                                    ? 'bg-[#ffaa00]'
                                    : 'bg-[#00d4ff]'
                                : 'bg-[#2a2a2a]'
                          }`}
                        />
                        <div className="truncate">
                          <span className="text-xs font-mono font-bold text-slate-200 uppercase block">
                            {track.name}
                          </span>
                          <span className="text-[9px] font-mono text-slate-500">
                            Faders: P:{track.pan === 0 ? 'C' : track.pan > 0 ? `R${track.pan}` : `L${Math.abs(track.pan)}`} | V:{(track.volume * 10).toFixed(0)}/10
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center space-x-2 shrink-0">
                        {/* Audio track tags */}
                        <span className={`text-[8px] font-mono px-1.5 py-0.5 rounded font-bold uppercase transition-all ${
                          track.muted 
                            ? 'bg-[#441111] text-[#ff4444] border border-[#ff4444]/30' 
                            : 'bg-black/40 text-slate-400'
                        }`}>
                          {track.muted ? 'MUTED' : 'ON'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-4 pt-3 border-t border-[#1a1c20] text-[10px] font-mono text-slate-500 leading-relaxed bg-[#151619]/30 p-2.5 rounded">
                Click a track to inspect its step-sequencer patterns or configure filter parameters dynamically.
              </div>
            </div>
          </div>

          {/* Master mixer controller (Col Span 5) */}
          <div className="xl:col-span-5">
            <Mixer
              tracks={tracks}
              onVolumeChange={handleVolumeChange}
              onPanChange={handlePanChange}
              onMuteToggle={handleMuteToggle}
              onSoloToggle={handleSoloToggle}
              onEffectChange={handleEffectChange}
              onColorChange={handleColorChange}
              playbackStep={playback.currentStep}
              playing={playback.playing}
            />
          </div>

          {/* Master visualizer oscilloscope spectrum analyzer (Col Span 3) */}
          <div className="xl:col-span-3 flex-1 flex">
            <Visualizer />
          </div>

        </div>

        {/* WORKSPACE NAVIGATION TABS: Toggles Sequencer OR synthesizer Controls */}
        <div className="flex flex-col bg-[#0b0c0e] border border-[#2a2a2a] rounded-lg shadow-xl" id="sequencer-synthesizer-deck-container">
          
          <div className="flex bg-[#151619] border-b border-[#2a2a2a] p-1 rounded-t-lg justify-start" id="view-mode-tabs">
            <button
              id="set-active-tab-sequencer"
              onClick={() => setActiveTab('sequencer')}
              className={`flex items-center space-x-2 px-5 py-2.5 font-mono text-xs font-bold transition-all border-b-2 cursor-pointer ${
                activeTab === 'sequencer'
                  ? 'border-[#ff4e00] text-[#ff4e00] bg-[#0b0c0e]'
                  : 'border-transparent text-slate-500 hover:text-slate-300'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>SEQUENCER GRID</span>
            </button>
            <button
              id="set-active-tab-synth"
              onClick={() => setActiveTab('synth')}
              className={`flex items-center space-x-2 px-5 py-2.5 font-mono text-xs font-bold transition-all border-b-2 cursor-pointer ${
                activeTab === 'synth'
                  ? 'border-[#ff4e00] text-[#ff4e00] bg-[#0b0c0e]'
                  : 'border-transparent text-slate-500 hover:text-slate-300'
              }`}
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>SYNTH DECK</span>
            </button>
            <button
              id="set-active-tab-arranger"
              onClick={() => setActiveTab('arranger')}
              className={`flex items-center space-x-2 px-5 py-2.5 font-mono text-xs font-bold transition-all border-b-2 cursor-pointer ${
                activeTab === 'arranger'
                  ? 'border-[#ff4e00] text-[#ff4e00] bg-[#0b0c0e]'
                  : 'border-transparent text-slate-500 hover:text-slate-300'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>SONG ARRANGER</span>
            </button>
            
            <div className="ml-auto flex items-center pr-2">
               <span className="text-[9px] font-mono font-bold mr-2 text-slate-500 uppercase tracking-widest">
                  Playback Mode:
               </span>
               <div className="flex rounded border border-[#2a2a2a] overflow-hidden bg-black">
                 <button
                   onClick={() => setPlaybackMode('pattern')}
                   className={`px-3 py-1 text-[9px] font-mono font-bold uppercase transition-colors cursor-pointer ${playbackMode === 'pattern' ? 'bg-[#ff4e00] text-black' : 'text-slate-400 hover:text-slate-200'}`}
                 >
                    Pattern
                 </button>
                 <button
                   onClick={() => setPlaybackMode('song')}
                   className={`px-3 py-1 text-[9px] font-mono font-bold uppercase transition-colors cursor-pointer ${playbackMode === 'song' ? 'bg-[#00ff88] text-black' : 'text-slate-400 hover:text-slate-200'}`}
                 >
                    Song
                 </button>
               </div>
            </div>
          </div>

          <div className="p-4" id="view-mode-active-workspace">
            {activeTab === 'sequencer' ? (
              currentSelectedTrack ? (
                <PianoRoll
                   track={currentSelectedTrack}
                   currentStep={playback.currentStep}
                   playing={playback.playing}
                   onToggleCell={handleToggleCell}
                   onClearTrack={handleClearTrack}
                   onRandomizeTrack={handleRandomizeTrack}
                />
              ) : (
                <div className="text-center p-6 text-slate-500 font-mono text-xs">
                  Please select a track from the left menu panel.
                </div>
              )
            ) : activeTab === 'synth' ? (
              currentSelectedTrack ? (
                <SynthEditor
                  track={currentSelectedTrack}
                  onChangeParams={handleSynthParamChange}
                />
              ) : (
                <div className="text-center p-6 text-[#555] font-mono text-xs">
                  Please select a synthetic track from the left menu panel.
                </div>
              )
            ) : (
              <SongArranger
                arrangement={arrangement}
                setArrangement={setArrangement}
                currentBar={Math.floor(globalStepRef.current / 16) % arrangement.length}
              />
            )}
          </div>
        </div>

      </main>

      {/* FOOTER SYSTEM GREET */}
      <footer className="bg-[#151619] border-t border-[#2a2a2a] py-3.5 px-4 flex flex-col sm:flex-row items-center justify-between text-[11px] font-mono text-slate-500 shrink-0">
        <div>
          <span>WEB-DAW IN MEMORY OF ARDOUR // COMPILING ANALOG DSP IN REAL-TIME</span>
        </div>
        <div className="flex items-center space-x-4 mt-1.5 sm:mt-0">
          <span>SAMPLE RATE: 44100 Hz</span>
          <span>BINS: 512 FFT</span>
          <span>LATENCY: ZERO-CACHE</span>
        </div>
      </footer>
    </div>
  );
}
