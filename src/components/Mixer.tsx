/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Track } from '../types';
import { SlidersHorizontal, Volume2, ShieldAlert, Zap } from 'lucide-react';

interface MixerProps {
  tracks: Track[];
  onVolumeChange: (id: string, val: number) => void;
  onPanChange: (id: string, val: number) => void;
  onMuteToggle: (id: string) => void;
  onSoloToggle: (id: string) => void;
  onEffectChange?: (id: string, effect: 'delay' | 'reverb', val: number) => void;
  onColorChange?: (id: string, color: string) => void;
  playbackStep: number;
  playing: boolean;
}

export default function Mixer({
  tracks,
  onVolumeChange,
  onPanChange,
  onMuteToggle,
  onSoloToggle,
  onEffectChange,
  onColorChange,
  playbackStep,
  playing
}: MixerProps) {
  
  // Helper to check if any track has triggered a beat on the active currentStep
  const isChannelTriggered = (track: Track) => {
    if (!playing) return false;
    // Check if any note in the grid column corresponding to currentStep is active
    return track.grid.some(row => row[playbackStep]);
  };

  return (
    <div id="mixer-board" className="bg-[#0b0c0e] border border-[#2a2a2a] rounded-lg p-4 flex flex-col shadow-xl flex-1">
      {/* HEADER */}
      <div className="flex items-center space-x-2 border-b border-[#2a2a2a] pb-3 mb-4">
        <SlidersHorizontal className="w-4 h-4 text-[#00d4ff]" />
        <span className="text-xs font-mono font-bold text-slate-200">
          TRACK CHANNEL MIXING CONSOLE
        </span>
      </div>

      {/* STRIPS LAYOUT */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4" id="mixer-strips-grid">
        {tracks.map((track) => {
          const isTriggering = isChannelTriggered(track);
          const volumePercent = Math.round(track.volume * 100);
          
          return (
            <div
              key={track.id}
              id={`mixer-strip-${track.id}`}
              className={`p-3 rounded-lg bg-[#151619] border transition-all ${
                track.muted 
                  ? 'border-[#441111] bg-black/40 opacity-70' 
                  : track.soloed 
                    ? 'border-[#ffaa00]/60 shadow-lg shadow-[#ffaa00]/5' 
                    : 'border-[#2a2a2a] hover:border-[#3a3a3a]'
              }`}
            >
              {/* TRACK IDENTIFICATION AT WORK */}
              <div className="flex items-center justify-between mb-3 border-b border-[#2a2a2a] pb-1.5">
                <div className="flex items-center space-x-1.5 min-w-0">
                  <div
                    className="relative w-3 h-3 rounded-full cursor-pointer overflow-hidden border border-[#ffffff30]"
                    style={{ backgroundColor: track.color || (track.type === 'drum' ? '#00ff88' : track.type === 'bass' ? '#ffaa00' : '#00d4ff') }}
                    title="Track Color Coding"
                  >
                    <input 
                      type="color" 
                      value={track.color || (track.type === 'drum' ? '#00ff88' : track.type === 'bass' ? '#ffaa00' : '#00d4ff')}
                      onChange={(e) => onColorChange && onColorChange(track.id, e.target.value)}
                      className="absolute inset-0 opacity-0 cursor-pointer" 
                    />
                  </div>
                  <span className="text-xs font-mono font-bold text-slate-200 truncate uppercase">
                    {track.name}
                  </span>
                </div>
                
                <span className="text-[9px] font-mono text-slate-500">
                  {track.type}
                </span>
              </div>

              {/* EFFECTS RACK CHANNEL STRIP */}
              <div className="flex gap-2 mb-3 bg-black/50 border border-[#1a1a1a] rounded p-1.5">
                <div className="flex flex-col items-center flex-1">
                  <span className="text-[8px] font-mono text-[#00d4ff] mb-1">DLY</span>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={track.effects?.delay || 0}
                    onChange={(e) => onEffectChange && onEffectChange(track.id, 'delay', parseFloat(e.target.value))}
                    className="w-full h-1 bg-[#1a1a1a] accent-[#00d4ff] rounded appearance-none cursor-pointer"
                  />
                </div>
                <div className="flex flex-col items-center flex-1">
                  <span className="text-[8px] font-mono text-[#ff4e00] mb-1">REV</span>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={track.effects?.reverb || 0}
                    onChange={(e) => onEffectChange && onEffectChange(track.id, 'reverb', parseFloat(e.target.value))}
                    className="w-full h-1 bg-[#1a1a1a] accent-[#ff4e00] rounded appearance-none cursor-pointer"
                  />
                </div>
              </div>

              {/* FADER STRIP LAYOUT */}
              <div className="flex h-28 space-x-3 items-center">
                {/* MIXER VU LED METER */}
                <div className="flex flex-col justify-between h-full w-2.5 bg-black rounded border border-[#2a2a2a] p-0.5" id={`vu-meter-${track.id}`}>
                  {/* RED PEAK LED */}
                  <div className={`w-full h-1.5 rounded-sm transition-all duration-75 ${
                    isTriggering && track.volume > 0.85 && !track.muted
                      ? 'bg-[#ff4444] shadow-sm shadow-[#ff4444]/50' 
                      : 'bg-[#ff4444]/10'
                  }`} />
                  {/* ORANGE OVERDRIVE LED */}
                  <div className={`w-full h-1.5 rounded-sm transition-all duration-75 ${
                    isTriggering && track.volume > 0.6 && !track.muted
                      ? 'bg-[#ffaa00] shadow-sm shadow-[#ffaa00]/40' 
                      : 'bg-[#ffaa00]/10'
                  }`} />
                  {/* EMERALD AUDIO LEVEL LEDS */}
                  <div className={`w-full h-1.5 rounded-sm transition-all duration-75 ${
                    isTriggering && track.volume > 0.4 && !track.muted
                      ? 'bg-[#00ff88] shadow-sm shadow-[#00ff88]/40' 
                      : 'bg-[#00ff88]/10'
                  }`} />
                  <div className={`w-full h-1.5 rounded-sm transition-all duration-75 ${
                    isTriggering && track.volume > 0.2 && !track.muted
                      ? 'bg-[#00ff88] shadow-sm shadow-[#00ff88]/40' 
                      : 'bg-[#00ff88]/10'
                  }`} />
                  <div className={`w-full h-1.5 rounded-sm transition-all duration-75 ${
                    isTriggering && track.volume > 0.02 && !track.muted
                      ? 'bg-[#00ff88] shadow-sm shadow-[#00ff88]/40' 
                      : 'bg-[#00ff88]/10'
                  }`} />
                </div>

                {/* VOLUME ACCENT SLIDER */}
                <div className="flex-1 flex flex-col justify-center h-full">
                  <div className="flex justify-between items-center text-[10px] font-mono text-slate-400 mb-1">
                    <span className="flex items-center space-x-0.5">
                      <Volume2 className="w-3 h-3 text-slate-500" />
                      <span>Vol</span>
                    </span>
                    <span className="font-semibold text-slate-300">{volumePercent}%</span>
                  </div>
                  
                  <div className="relative flex items-center h-12">
                    <input
                      id={`volume fader-${track.id}`}
                      type="range"
                      min="0.0"
                      max="1.0"
                      step="0.02"
                      value={track.volume}
                      onChange={(e) => onVolumeChange(track.id, parseFloat(e.target.value))}
                      className={`w-full bg-black rounded border border-[#2a2a2a] appearance-none h-2 cursor-pointer ${
                        track.type === 'drum'
                          ? 'accent-[#00ff88]'
                          : track.type === 'bass'
                            ? 'accent-[#ffaa00]'
                            : 'accent-[#00d4ff]'
                      }`}
                    />
                  </div>

                  {/* PANNING DIAL CONTROLS */}
                  <div className="mt-1">
                    <div className="flex justify-between items-center text-[9px] font-mono text-slate-500">
                      <span>L</span>
                      <span>Center Pan</span>
                      <span>R</span>
                    </div>
                    <input
                      id={`pan-fader-${track.id}`}
                      type="range"
                      min="-1.0"
                      max="1.0"
                      step="0.1"
                      value={track.pan}
                      onChange={(e) => onPanChange(track.id, parseFloat(e.target.value))}
                      className="w-full h-1.5 accent-slate-500 bg-black rounded appearance-none cursor-pointer border border-[#1d1f22]"
                    />
                    <div className="text-[9px] font-mono text-center text-slate-400 mt-0.5">
                      {track.pan === 0 ? 'C' : track.pan > 0 ? `R ${Math.round(track.pan * 100)}` : `L ${Math.round(Math.abs(track.pan) * 100)}`}
                    </div>
                  </div>
                </div>

                {/* SOLO & MUTE CONTROLS COLUMN */}
                <div className="flex flex-col space-y-2 justify-center h-full w-10">
                  {/* SOLO */}
                  <button
                    id={`solo-btn-${track.id}`}
                    onClick={() => onSoloToggle(track.id)}
                    className={`h-9 w-full flex items-center justify-center font-mono text-xs font-bold rounded-md border cursor-pointer transition-all ${
                      track.soloed
                        ? 'bg-[#ffaa00] text-black border-[#ffb732] shadow shadow-[#ffaa00]/30 font-bold'
                        : 'bg-black border-[#2a2a2a] text-[#ffaa00]/70 hover:text-[#ffaa00] hover:border-[#3a3a3a]'
                    }`}
                    title="Solo this channel (mutes all others)"
                  >
                    S
                  </button>

                  {/* MUTE */}
                  <button
                    id={`mute-btn-${track.id}`}
                    onClick={() => onMuteToggle(track.id)}
                    className={`h-9 w-full flex items-center justify-center font-mono text-xs font-bold rounded-md border cursor-pointer transition-all ${
                      track.muted
                        ? 'bg-[#ff4444] text-black border-[#ff6666] shadow shadow-[#ff4444]/30 font-bold'
                        : 'bg-black border-[#2a2a2a] text-[#ff4444]/75 hover:text-[#ff4444] hover:border-[#3a3a3a]'
                    }`}
                    title="Mute this channel"
                  >
                    M
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-3 bg-[#151619]/40 border border-[#2a2a2a] p-2.5 rounded flex items-center space-x-2">
        <Zap className="w-3.5 h-3.5 text-[#ffaa00] animate-pulse" />
        <span className="text-[9px] font-mono text-slate-400 leading-snug">
          <strong>Mixer Signal Routing:</strong> Mutings are calculated prior to Master processing; soloing a channel temporarily disables secondary audio streams. 
        </span>
      </div>
    </div>
  );
}
