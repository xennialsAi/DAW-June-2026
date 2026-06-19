/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { SynthParams } from './types';

let audioCtx: AudioContext | null = null;
let masterGain: GainNode | null = null;
let masterAnalyser: AnalyserNode | null = null;
let noiseBuffer: AudioBuffer | null = null;

// Initialize Audio Context lazily on user interaction
export function initAudioEngine() {
  if (audioCtx) return;

  const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
  audioCtx = new AudioContextClass();

  // Create Master routing
  masterAnalyser = audioCtx.createAnalyser();
  masterAnalyser.fftSize = 512;
  
  masterGain = audioCtx.createGain();
  masterGain.gain.setValueAtTime(0.7, audioCtx.currentTime); // Default master volume is 70%

  // Route: Track Gain/Pan -> Master Gain -> Master Analyser -> Destination
  masterGain.connect(masterAnalyser);
  masterAnalyser.connect(audioCtx.destination);

  // Generate white noise buffer for drums (2 seconds loop)
  const bufferSize = audioCtx.sampleRate * 2;
  noiseBuffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
  const data = noiseBuffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = Math.random() * 2 - 1;
  }
}

export function getAudioContext(): AudioContext | null {
  return audioCtx;
}

export function ensureAudioContextRunning() {
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
}

export function setMasterVolume(volume: number) {
  if (!audioCtx || !masterGain) return;
  // Smoothly transition volume to avoid clicks
  masterGain.gain.setTargetAtTime(volume, audioCtx.currentTime, 0.02);
}

// Global visualizer helper
export function getAnalyserData() {
  if (!masterAnalyser) {
    return {
      frequencyData: new Uint8Array(256),
      timeData: new Uint8Array(256)
    };
  }
  const freqData = new Uint8Array(masterAnalyser.frequencyBinCount);
  const timeData = new Uint8Array(masterAnalyser.frequencyBinCount);
  masterAnalyser.getByteFrequencyData(freqData);
  masterAnalyser.getByteTimeDomainData(timeData);
  return {
    frequencyData: freqData,
    timeData: timeData
  };
}

// SOUND SYNTHESIS ENGINES

/**
 * Triggers a synth note (Lead / Bass) with an ADSR envelope and a resonant low-pass filter
 */
export function triggerSynthNote(
  frequency: number,
  params: SynthParams,
  volume: number,
  pan: number,
  startTime: number,
  duration: number
) {
  if (!audioCtx || !masterGain) return;

  const now = startTime;

  // Create nodes
  const osc = audioCtx.createOscillator();
  const filter = audioCtx.createBiquadFilter();
  const gainNode = audioCtx.createGain();
  const panner = audioCtx.createStereoPanner ? audioCtx.createStereoPanner() : null;

  // Configure Oscillator
  osc.type = params.waveform;
  osc.frequency.setValueAtTime(frequency, now);

  // Configure Resonant Low-Pass Filter
  filter.type = 'lowpass';
  // Standard sweep: start high-ish, sweep down based on decay
  const baseCutoff = params.cutoff;
  filter.frequency.setValueAtTime(baseCutoff * 3, now);
  filter.frequency.exponentialRampToValueAtTime(baseCutoff, now + params.decay);
  filter.Q.setValueAtTime(params.resonance, now);

  const { attack, decay, sustain, release, technique80s } = params;
  const tAttack = now + attack;
  const tDecay = tAttack + decay;
  const tRelease = now + duration;
  
  // 80s Engine Modifications
  let fmModulator: OscillatorNode | null = null;
  let fmGain: GainNode | null = null;
  
  // Tape flutter LFO
  let flutterOsc: OscillatorNode | null = null;
  let flutterGain: GainNode | null = null;

  if (technique80s === 'FM Bell') {
    // Add an FM modulator sine wave that frequency modulates the main oscillator
    fmModulator = audioCtx.createOscillator();
    fmModulator.type = 'sine';
    fmModulator.frequency.setValueAtTime(frequency * 3.5, now); // Metallic ratio
    
    fmGain = audioCtx.createGain();
    // High modulation index that sweeps down quickly for a "chiff"/bell strike
    fmGain.gain.setValueAtTime(frequency * 4, now);
    fmGain.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
    
    fmModulator.connect(fmGain);
    fmGain.connect(osc.frequency);
    fmModulator.start(now);
  } else if (technique80s === 'Tape Flutter') {
    // Add an LFO to the pitch to create vintage warble
    flutterOsc = audioCtx.createOscillator();
    flutterOsc.type = 'sine';
    flutterOsc.frequency.setValueAtTime(4.2, now); // ~4Hz LFO
    
    flutterGain = audioCtx.createGain();
    flutterGain.gain.setValueAtTime(frequency * 0.015, now); // subtle pitch variation
    
    flutterOsc.connect(flutterGain);
    flutterGain.connect(osc.frequency);
    flutterOsc.start(now);
  } else if (technique80s === 'Chorus') {
    // Create a secondary detuned tone mixed into the primary filter
    try {
      const chorusOsc = audioCtx.createOscillator();
      chorusOsc.type = params.waveform;
      chorusOsc.frequency.setValueAtTime(frequency * 1.006, now); // Slight detune (+cents)
      chorusOsc.connect(filter);
      chorusOsc.start(now);
      chorusOsc.stop(now + duration + release * 4);
      
      const chorusOsc2 = audioCtx.createOscillator();
      chorusOsc2.type = params.waveform;
      chorusOsc2.frequency.setValueAtTime(frequency * 0.994, now); // Slight detune (-cents)
      chorusOsc2.connect(filter);
      chorusOsc2.start(now);
      chorusOsc2.stop(now + duration + release * 4);
    } catch(e) {}
  }
  
  // Gated Reverb emulation (quick delay reflections that abruptly cut off)
  let gatedVerbMix: GainNode | null = null;
  let delayNode: DelayNode | null = null;
  if (technique80s === 'Gated Reverb') {
    gatedVerbMix = audioCtx.createGain();
    delayNode = audioCtx.createDelay();
    delayNode.delayTime.setValueAtTime(0.05, now); // 50ms reflection
    
    gatedVerbMix.gain.setValueAtTime(volume * 0.6, now);
    // Gate cuts off abruptly at release
    gatedVerbMix.gain.setValueAtTime(volume * 0.6, tRelease);
    gatedVerbMix.gain.linearRampToValueAtTime(0.001, tRelease + 0.05);

    filter.connect(delayNode);
    delayNode.connect(gatedVerbMix);
  }

  gainNode.gain.setValueAtTime(0, now);
  // Attack: ramp up to full volume
  gainNode.gain.linearRampToValueAtTime(volume, tAttack);
  // Decay: ramp down to sustain level
  gainNode.gain.setTargetAtTime(volume * sustain, tAttack, decay);
  
  // Release: key off
  gainNode.gain.setValueAtTime(volume * sustain, tRelease);
  gainNode.gain.setTargetAtTime(0, tRelease, release);

  // Configure Panner
  if (panner) {
    panner.pan.setValueAtTime(pan, now);
    osc.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(panner);
    if (gatedVerbMix) {
      gatedVerbMix.connect(panner);
    }
    panner.connect(masterGain);
  } else {
    osc.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(masterGain);
    if (gatedVerbMix) {
      gatedVerbMix.connect(masterGain);
    }
  }

  // Start & stop nodes to free resources
  osc.start(now);
  // Total time allows for the release envelope to conclude
  const totalDuration = duration + release * 4;
  osc.stop(now + totalDuration);
  if (fmModulator) fmModulator.stop(now + totalDuration);
  if (flutterOsc) flutterOsc.stop(now + totalDuration);
}

/**
 * Synthesizes a punchy Kick drum (falling frequency sweep + decay envelope) with kit options
 */
export function triggerKick(volume: number, pan: number, startTime: number, kit: string = 'trap-808') {
  if (!audioCtx || !masterGain) return;

  const now = startTime;
  const osc = audioCtx.createOscillator();
  const bassGain = audioCtx.createGain();
  const filter = audioCtx.createBiquadFilter();

  osc.type = 'sine';

  if (kit === 'vintage-mpc') {
    // Punchy vinyl-warm acoustic kick
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.exponentialRampToValueAtTime(0.01, now + 0.11);

    bassGain.gain.setValueAtTime(volume * 0.95, now);
    bassGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

    try {
      const click = audioCtx.createOscillator();
      const clickGain = audioCtx.createGain();
      click.type = 'triangle';
      click.frequency.setValueAtTime(450, now);
      clickGain.gain.setValueAtTime(volume * 0.45, now);
      clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.015);
      click.connect(clickGain);
      clickGain.connect(masterGain);
      click.start(now);
      click.stop(now + 0.05);
    } catch (e) {}

  } else if (kit === 'neo-soul') {
    // Pillow-soft bass kick
    osc.frequency.setValueAtTime(95, now);
    osc.frequency.exponentialRampToValueAtTime(0.01, now + 0.16);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(180, now);

    bassGain.gain.setValueAtTime(volume * 0.88, now);
    bassGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

    osc.connect(filter);
    filter.connect(bassGain);
  } else if (kit === 'lofi-vinyl') {
    // Muted low-passed warmth kick
    osc.frequency.setValueAtTime(105, now);
    osc.frequency.exponentialRampToValueAtTime(0.01, now + 0.12);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(150, now);

    bassGain.gain.setValueAtTime(volume * 0.85, now);
    bassGain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

    osc.connect(filter);
    filter.connect(bassGain);
  } else {
    // 'trap-808' Boom Kick (Overdriven 808 sub sweep)
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.exponentialRampToValueAtTime(0.01, now + 0.18);

    bassGain.gain.setValueAtTime(volume * 1.0, now);
    bassGain.gain.setTargetAtTime(volume * 0.7, now + 0.02, 0.1);
    bassGain.gain.setValueAtTime(volume * 0.7, now + 0.45);
    bassGain.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
  }

  const panner = audioCtx.createStereoPanner ? audioCtx.createStereoPanner() : null;

  if (panner) {
    panner.pan.setValueAtTime(pan, now);
    if (kit !== 'neo-soul' && kit !== 'lofi-vinyl') {
      osc.connect(bassGain);
    }
    bassGain.connect(panner);
    panner.connect(masterGain);
  } else {
    if (kit !== 'neo-soul' && kit !== 'lofi-vinyl') {
      osc.connect(bassGain);
    }
    bassGain.connect(masterGain);
  }

  osc.start(now);
  const stopDelay = kit === 'trap-808' ? 0.65 : kit === 'neo-soul' ? 0.28 : 0.2;
  osc.stop(now + stopDelay);
}

/**
 * Synthesizes a Snare drum (noise overlayed with a mid-freq tone) with kit options
 */
export function triggerSnare(volume: number, pan: number, startTime: number, kit: string = 'trap-808') {
  if (!audioCtx || !masterGain || !noiseBuffer) return;

  const now = startTime;

  // Noise channel for "snap/sizzle"
  const noiseSource = audioCtx.createBufferSource();
  noiseSource.buffer = noiseBuffer;

  const noiseFilter = audioCtx.createBiquadFilter();
  noiseFilter.type = 'bandpass';

  const noiseGain = audioCtx.createGain();

  // Tonal hit for "body"
  const osc = audioCtx.createOscillator();
  const oscGain = audioCtx.createGain();

  if (kit === 'vintage-mpc') {
    // Dusty Vinyl Snare: lower, dirty snap
    noiseFilter.frequency.setValueAtTime(1200, now);
    noiseFilter.Q.setValueAtTime(1.5, now);
    noiseGain.gain.setValueAtTime(volume * 0.65, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(170, now);
    oscGain.gain.setValueAtTime(volume * 0.7, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

  } else if (kit === 'neo-soul') {
    // Smooth Neo-Soul Snare: soft, woody rim-shot crossstick
    noiseFilter.frequency.setValueAtTime(950, now);
    noiseFilter.Q.setValueAtTime(3.0, now);
    noiseGain.gain.setValueAtTime(volume * 0.35, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);

    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, now);
    oscGain.gain.setValueAtTime(volume * 0.55, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

  } else if (kit === 'lofi-vinyl') {
    // Lo-Fi paper snare, low-passed click
    noiseFilter.frequency.setValueAtTime(800, now);
    noiseFilter.Q.setValueAtTime(1.0, now);
    noiseGain.gain.setValueAtTime(volume * 0.45, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, now);
    oscGain.gain.setValueAtTime(volume * 0.3, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

  } else {
    // 'trap-808' crisp digital dry snare
    noiseFilter.frequency.setValueAtTime(2200, now);
    noiseFilter.Q.setValueAtTime(2.5, now);
    noiseGain.gain.setValueAtTime(volume * 0.75, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(210, now);
    oscGain.gain.setValueAtTime(volume * 0.45, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
  }

  const panner = audioCtx.createStereoPanner ? audioCtx.createStereoPanner() : null;

  if (panner) {
    panner.pan.setValueAtTime(pan, now);
    noiseSource.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(panner);

    osc.connect(oscGain);
    oscGain.connect(panner);
    panner.connect(masterGain);
  } else {
    noiseSource.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(masterGain);

    osc.connect(oscGain);
    oscGain.connect(masterGain);
  }

  noiseSource.start(now);
  noiseSource.stop(now + 0.25);
  osc.start(now);
  osc.stop(now + 0.18);
}

/**
 * Synthesizes a crisp Hi-Hat (high-pass filtered white noise) with kit options
 */
export function triggerHihat(volume: number, pan: number, startTime: number, kit: string = 'trap-808') {
  if (!audioCtx || !masterGain || !noiseBuffer) return;

  const now = startTime;
  const source = audioCtx.createBufferSource();
  source.buffer = noiseBuffer;

  const filter = audioCtx.createBiquadFilter();
  filter.type = 'highpass';

  const gainNode = audioCtx.createGain();

  if (kit === 'vintage-mpc') {
    // Dusty organic vinyl hi-hat: bit lower high-pass and bit longer decay
    filter.frequency.setValueAtTime(6200, now);
    gainNode.gain.setValueAtTime(volume * 0.35, now);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
  } else if (kit === 'neo-soul') {
    // Soft Brushed Hihat
    filter.frequency.setValueAtTime(8500, now);
    gainNode.gain.setValueAtTime(volume * 0.2, now);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
  } else if (kit === 'lofi-vinyl') {
    // Vintage dusty shaker
    filter.frequency.setValueAtTime(5000, now);
    gainNode.gain.setValueAtTime(volume * 0.28, now);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
  } else {
    // 'trap-808' tight digital crisp sizzly laser hat
    filter.frequency.setValueAtTime(8000, now);
    gainNode.gain.setValueAtTime(volume * 0.45, now);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.038);
  }

  const panner = audioCtx.createStereoPanner ? audioCtx.createStereoPanner() : null;

  if (panner) {
    panner.pan.setValueAtTime(pan, now);
    source.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(panner);
    panner.connect(masterGain);
  } else {
    source.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(masterGain);
  }

  source.start(now);
  source.stop(now + 0.15);
}

/**
 * Synthesizes a vintage Clap sound (multiple rapid noise bursts followed by echo)
 */
export function triggerClap(volume: number, pan: number, startTime: number, kit: string = 'trap-808') {
  if (!audioCtx || !masterGain || !noiseBuffer) return;

  const now = startTime;

  // Claps consist of 3 very fast clicks followed by a main hit
  const source = audioCtx.createBufferSource();
  source.buffer = noiseBuffer;

  const filter = audioCtx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(1200, now); // Focused mid-high rattle
  filter.Q.setValueAtTime(3, now);

  const gainNode = audioCtx.createGain();
  
  // Custom envelope mimicking a handclap:
  // 3 quick ticks (0.01s on, 0.01s off) then decay
  gainNode.gain.setValueAtTime(0.001, now);
  
  // Burst 1
  gainNode.gain.setValueAtTime(volume * 0.8, now + 0.002);
  gainNode.gain.setValueAtTime(0.05, now + 0.012);
  
  // Burst 2
  gainNode.gain.setValueAtTime(volume * 0.9, now + 0.015);
  gainNode.gain.setValueAtTime(0.05, now + 0.025);
  
  // Final decay hit
  gainNode.gain.setValueAtTime(volume, now + 0.03);
  gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.18);

  // If using MPC/Soul, alter the clap characteristics slightly in post
  if (kit === 'vintage-mpc') {
    filter.frequency.setValueAtTime(1000, now);
    filter.Q.setValueAtTime(2.0, now);
  } else if (kit === 'neo-soul') {
    filter.frequency.setValueAtTime(1500, now);
    filter.Q.setValueAtTime(4.0, now);
  } else if (kit === 'lofi-vinyl') {
    filter.frequency.setValueAtTime(1100, now);
    filter.Q.setValueAtTime(1.5, now);
  }

  const panner = audioCtx.createStereoPanner ? audioCtx.createStereoPanner() : null;

  if (panner) {
    panner.pan.setValueAtTime(pan, now);
    source.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(panner);
    panner.connect(masterGain);
  } else {
    source.connect(filter);
    filter.connect(gainNode);
    gainNode.connect(masterGain);
  }

  source.start(now);
  source.stop(now + 0.25);
}

/**
 * Synthesizes a warm, jazz-infused Rhodes chord progression by overlaying detuned notes
 */
export function triggerRhodesChord(
  chordIndex: number,
  volume: number,
  pan: number,
  startTime: number,
  duration: number
) {
  if (!audioCtx || !masterGain) return;
  const now = startTime;

  // Chords definition (Ebmaj9, Abmaj9)
  const chords = [
    [155.56, 196.00, 233.08, 293.66, 349.23], // Ebmaj9
    [207.65, 261.63, 311.13, 392.00, 466.16], // Abmaj9
  ];

  const freqs = chords[chordIndex % chords.length];

  freqs.forEach((freq, idx) => {
    try {
      const osc = audioCtx!.createOscillator();
      const subOsc = audioCtx!.createOscillator();
      const gainNode = audioCtx!.createGain();
      const filter = audioCtx!.createBiquadFilter();

      osc.type = 'triangle';
      subOsc.type = 'sine';

      osc.frequency.setValueAtTime(freq, now);
      subOsc.frequency.setValueAtTime(freq * 0.5, now);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(800 + idx * 100, now);

      gainNode.gain.setValueAtTime(0, now);
      gainNode.gain.linearRampToValueAtTime(volume * 0.22, now + 0.08);
      gainNode.gain.setValueAtTime(volume * 0.22, now + duration);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + duration + 0.4);

      osc.connect(filter);
      subOsc.connect(filter);
      filter.connect(gainNode);

      const panner = audioCtx!.createStereoPanner ? audioCtx!.createStereoPanner() : null;
      if (panner) {
        panner.pan.setValueAtTime(pan + (Math.random() * 0.2 - 0.1), now);
        gainNode.connect(panner);
        panner.connect(masterGain!);
      } else {
        gainNode.connect(masterGain!);
      }

      osc.start(now);
      subOsc.start(now);

      osc.stop(now + duration + 0.5);
      subOsc.stop(now + duration + 0.5);
    } catch (e) {}
  });
}

/**
 * Synthesizes a vocal talkbox chop "Hey" or "Ouh" using formant sweeps
 */
export function triggerVocalChop(
  type: 'hey' | 'ouh',
  volume: number,
  pan: number,
  startTime: number
) {
  if (!audioCtx || !masterGain) return;
  const now = startTime;

  try {
    const osc1 = audioCtx.createOscillator();
    const osc2 = audioCtx.createOscillator();
    const filter = audioCtx.createBiquadFilter();
    const gainNode = audioCtx.createGain();

    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(type === 'hey' ? 261.63 : 196.00, now);
    osc2.type = 'square';
    osc2.frequency.setValueAtTime(type === 'hey' ? 264.00 : 194.00, now);

    filter.type = 'bandpass';
    filter.Q.setValueAtTime(5, now);

    if (type === 'hey') {
      filter.frequency.setValueAtTime(320, now);
      filter.frequency.exponentialRampToValueAtTime(1400, now + 0.08);
      filter.frequency.setValueAtTime(1400, now + 0.12);
      filter.frequency.exponentialRampToValueAtTime(300, now + 0.2);

      gainNode.gain.setValueAtTime(0, now);
      gainNode.gain.linearRampToValueAtTime(volume * 0.45, now + 0.02);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    } else {
      filter.frequency.setValueAtTime(1200, now);
      filter.frequency.exponentialRampToValueAtTime(280, now + 0.15);

      gainNode.gain.setValueAtTime(0, now);
      gainNode.gain.linearRampToValueAtTime(volume * 0.4, now + 0.04);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    }

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gainNode);

    const panner = audioCtx.createStereoPanner ? audioCtx.createStereoPanner() : null;
    if (panner) {
      panner.pan.setValueAtTime(pan, now);
      gainNode.connect(panner);
      panner.connect(masterGain);
    } else {
      gainNode.connect(masterGain);
    }

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.35);
    osc2.stop(now + 0.35);
  } catch (e) {}
}

/**
 * Synthesizes a vintage record scratch
 */
export function triggerScratchFX(volume: number, pan: number, startTime: number) {
  if (!audioCtx || !masterGain || !noiseBuffer) return;
  const now = startTime;

  try {
    const source = audioCtx.createBufferSource();
    source.buffer = noiseBuffer;

    const bandpass = audioCtx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.Q.setValueAtTime(8, now);

    bandpass.frequency.setValueAtTime(800, now);
    bandpass.frequency.linearRampToValueAtTime(2400, now + 0.06);
    bandpass.frequency.exponentialRampToValueAtTime(600, now + 0.14);

    const gainNode = audioCtx.createGain();
    gainNode.gain.setValueAtTime(0, now);
    gainNode.gain.linearRampToValueAtTime(volume * 0.4, now + 0.02);
    gainNode.gain.setValueAtTime(volume * 0.4, now + 0.08);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

    source.connect(bandpass);
    bandpass.connect(gainNode);

    const panner = audioCtx.createStereoPanner ? audioCtx.createStereoPanner() : null;
    if (panner) {
      panner.pan.setValueAtTime(pan, now);
      gainNode.connect(panner);
      panner.connect(masterGain);
    } else {
      gainNode.connect(masterGain);
    }

    source.start(now);
    source.stop(now + 0.2);
  } catch (e) {}
}

/**
 * Synthesizes vinyl loop crackle hiss
 */
export function triggerVinylCrackle(volume: number, pan: number, startTime: number, duration: number) {
  if (!audioCtx || !masterGain || !noiseBuffer) return;
  const now = startTime;

  try {
    const noise = audioCtx.createBufferSource();
    noise.buffer = noiseBuffer;
    noise.loop = true;

    const filter = audioCtx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1000, now);
    filter.Q.setValueAtTime(0.3, now);

    const crackleGain = audioCtx.createGain();
    crackleGain.gain.setValueAtTime(volume * 0.12, now);
    crackleGain.gain.setValueAtTime(volume * 0.12, now + duration);
    crackleGain.gain.exponentialRampToValueAtTime(0.001, now + duration + 0.1);

    noise.connect(filter);
    filter.connect(crackleGain);

    const panner = audioCtx.createStereoPanner ? audioCtx.createStereoPanner() : null;
    if (panner) {
      panner.pan.setValueAtTime(pan, now);
      crackleGain.connect(panner);
      panner.connect(masterGain);
    } else {
      crackleGain.connect(masterGain);
    }

    noise.start(now);
    noise.stop(now + duration + 0.2);

    const clickCount = Math.floor(duration * 10);
    for (let i = 0; i < clickCount; i++) {
      const clickTime = now + (Math.random() * duration);
      if (clickTime >= now + duration) continue;

      const pulseOsc = audioCtx.createOscillator();
      const impulseGain = audioCtx.createGain();

      pulseOsc.type = 'triangle';
      pulseOsc.frequency.setValueAtTime((Math.random() * 8000) + 1000, clickTime);

      impulseGain.gain.setValueAtTime(volume * (Math.random() * 0.25 + 0.05), clickTime);
      impulseGain.gain.exponentialRampToValueAtTime(0.001, clickTime + 0.002);

      pulseOsc.connect(impulseGain);
      if (panner) {
        impulseGain.connect(panner);
      } else {
        impulseGain.connect(masterGain);
      }

      pulseOsc.start(clickTime);
      pulseOsc.stop(clickTime + 0.01);
    }
  } catch (e) {}
}

/**
 * Synthesizes a G-Funk synth brass / orchestral stab
 */
export function triggerBrassStab(volume: number, pan: number, startTime: number, duration: number) {
  if (!audioCtx || !masterGain) return;
  const now = startTime;

  const notes = [220.00, 293.66, 329.63, 440.00];

  notes.forEach((freq, i) => {
    try {
      const osc1 = audioCtx!.createOscillator();
      const osc2 = audioCtx!.createOscillator();
      const gainNode = audioCtx!.createGain();
      const filter = audioCtx!.createBiquadFilter();

      osc1.type = 'sawtooth';
      osc1.frequency.setValueAtTime(freq - 2.5, now);
      osc2.type = 'sawtooth';
      osc2.frequency.setValueAtTime(freq + 2.5, now);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(3000, now);
      filter.frequency.exponentialRampToValueAtTime(1000 + i * 200, now + 0.12);
      filter.Q.setValueAtTime(3, now);

      gainNode.gain.setValueAtTime(0, now);
      gainNode.gain.linearRampToValueAtTime(volume * 0.18, now + 0.02);
      gainNode.gain.setValueAtTime(volume * 0.18, now + duration);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + duration + 0.15);

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(gainNode);

      const panner = audioCtx!.createStereoPanner ? audioCtx!.createStereoPanner() : null;
      if (panner) {
        panner.pan.setValueAtTime(pan + (i % 2 === 0 ? 0.15 : -0.15), now);
        gainNode.connect(panner);
        panner.connect(masterGain!);
      } else {
        gainNode.connect(masterGain!);
      }

      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + duration + 0.3);
      osc2.stop(now + duration + 0.3);
    } catch (e) {}
  });
}

/**
 * Synthesizes high-pitched bell percussion hits
 */
export function triggerPercBell(volume: number, pan: number, startTime: number) {
  if (!audioCtx || !masterGain) return;
  const now = startTime;

  try {
    const osc = audioCtx.createOscillator();
    const filter = audioCtx.createBiquadFilter();
    const gainNode = audioCtx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(2800, now);

    filter.type = 'highpass';
    filter.frequency.setValueAtTime(1200, now);

    gainNode.gain.setValueAtTime(volume * 0.3, now);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

    osc.connect(filter);
    filter.connect(gainNode);

    const panner = audioCtx.createStereoPanner ? audioCtx.createStereoPanner() : null;
    if (panner) {
      panner.pan.setValueAtTime(pan, now);
      gainNode.connect(panner);
      panner.connect(masterGain);
    } else {
      gainNode.connect(masterGain);
    }

    osc.start(now);
    osc.stop(now + 0.15);
  } catch (e) {}
}

/**
 * Encodes an AudioBuffer into a CD-quality 16-bit PCM WAV Blob format
 */
export function bufferToWav(buffer: AudioBuffer): Blob {
  const numOfChan = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;
  const format = 1; // 1 = Raw PCM (16-bit)
  const bitDepth = 16;
  
  let result: Float32Array;
  if (numOfChan === 2) {
    result = interleave(buffer.getChannelData(0), buffer.getChannelData(1));
  } else {
    result = buffer.getChannelData(0);
  }
  
  const bufferLen = result.length;
  const byteRate = (sampleRate * numOfChan * bitDepth) / 8;
  const blockAlign = (numOfChan * bitDepth) / 8;
  const dataLen = bufferLen * (bitDepth / 8);
  const headerLen = 44;
  
  const arrayBuffer = new ArrayBuffer(headerLen + dataLen);
  const view = new DataView(arrayBuffer);
  
  /* RIFF identifier */
  writeString(view, 0, 'RIFF');
  /* file length */
  view.setUint32(4, 36 + dataLen, true);
  /* RIFF type */
  writeString(view, 8, 'WAVE');
  /* format chunk identifier */
  writeString(view, 12, 'fmt ');
  /* format chunk length */
  view.setUint32(16, 16, true);
  /* sample format (raw) */
  view.setUint16(20, format, true);
  /* channel count */
  view.setUint16(22, numOfChan, true);
  /* sample rate */
  view.setUint32(24, sampleRate, true);
  /* byte rate (sample rate * block align) */
  view.setUint32(28, byteRate, true);
  /* block align (channel count * bytes per sample) */
  view.setUint16(32, blockAlign, true);
  /* bits per sample */
  view.setUint16(34, bitDepth, true);
  /* data chunk identifier */
  writeString(view, 36, 'data');
  /* data chunk length */
  view.setUint32(40, dataLen, true);
  
  // Write interleaved PCM samples (range -1.0 to 1.0 converted to 16-bit signed integers)
  let offset = headerLen;
  for (let i = 0; i < bufferLen; i++, offset += 2) {
    const s = Math.max(-1, Math.min(1, result[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
  }
  
  return new Blob([arrayBuffer], { type: 'audio/wav' });
}

function interleave(inputL: Float32Array, inputR: Float32Array): Float32Array {
  const length = inputL.length + inputR.length;
  const result = new Float32Array(length);
  let index = 0;
  let inputIndex = 0;
  
  while (index < length) {
    result[index++] = inputL[inputIndex];
    result[index++] = inputR[inputIndex];
    inputIndex++;
  }
  return result;
}

function writeString(view: DataView, offset: number, string: string) {
  for (let i = 0; i < string.length; i++) {
    view.setUint8(offset + i, string.charCodeAt(i));
  }
}

/**
 * Renders the full 16-step grid timeline offline utilizing an OfflineAudioContext
 * to produce a downloadable, pristine master-bus stereo WAV recording.
 */
export async function bounceProjectToWav(
  tracks: any[],
  bpm: number,
  activePresetName: string,
  leadFrequencies: number[],
  bassFrequencies: number[]
): Promise<Blob> {
  const stepsCount = 16;
  const stepsPerSec = (bpm * 4) / 60;
  const stepDuration = 1 / stepsPerSec;
  // Let the final notes ring out an extra 1.5 seconds for elegant, realistic decay releases
  const totalDuration = (stepsCount * stepDuration) + 1.5;
  const sampleRate = 44100;
  
  const offlineCtx = new OfflineAudioContext(2, sampleRate * totalDuration, sampleRate);
  
  const offlineMasterGain = offlineCtx.createGain();
  offlineMasterGain.gain.setValueAtTime(0.7, 0);
  offlineMasterGain.connect(offlineCtx.destination);
  
  // Create offline white noise buffer to prevent sample distortion or silence in clicks
  const bufferSize = sampleRate * 2;
  const offlineNoiseBuffer = offlineCtx.createBuffer(1, bufferSize, sampleRate);
  const data = offlineNoiseBuffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  
  // Swap global references temporarily to utilize the exact same physical synthesis algorithms!
  const backupCtx = audioCtx;
  const backupGain = masterGain;
  const backupNoise = noiseBuffer;
  
  try {
    audioCtx = offlineCtx as any;
    masterGain = offlineMasterGain as any;
    noiseBuffer = offlineNoiseBuffer;
    
    const hasSoloedTrack = tracks.some((t) => t.soloed);
    
    // Iterate and schedule all steps onto our offline sequencer context
    for (let stepIndex = 0; stepIndex < stepsCount; stepIndex++) {
      const schedTime = stepIndex * stepDuration;
      
      tracks.forEach((track) => {
        if (track.muted) return;
        if (hasSoloedTrack && !track.soloed) return;
        
        const trackVol = track.volume;
        const trackPan = track.pan;
        
        // Match active kit profile
        let kit = 'trap-808';
        if (activePresetName === 'Boom Bap') {
          kit = 'vintage-mpc';
        } else if (activePresetName === 'Sunset R&B') {
          kit = 'neo-soul';
        } else if (activePresetName === 'Neon Synthwave' || activePresetName === 'Ambient Dreamscape') {
          kit = 'lofi-vinyl';
        }
        
        // Drum tracks
        if (track.type === 'drum') {
          if (track.grid[0]?.[stepIndex]) triggerHihat(trackVol, trackPan, schedTime, kit);
          if (track.grid[1]?.[stepIndex]) triggerClap(trackVol, trackPan, schedTime, kit);
          if (track.grid[2]?.[stepIndex]) triggerSnare(trackVol, trackPan, schedTime, kit);
          if (track.grid[3]?.[stepIndex]) triggerKick(trackVol, trackPan, schedTime, kit);
        }
        
        // Sampler tracks
        else if (track.type === 'sampler') {
          const stepSecs = stepDuration;
          if (track.grid[0]?.[stepIndex]) triggerVocalChop('hey', trackVol, trackPan, schedTime);
          if (track.grid[1]?.[stepIndex]) triggerVocalChop('ouh', trackVol, trackPan, schedTime);
          if (track.grid[2]?.[stepIndex]) triggerRhodesChord(0, trackVol, trackPan, schedTime, stepSecs * 4);
          if (track.grid[3]?.[stepIndex]) triggerRhodesChord(1, trackVol, trackPan, schedTime, stepSecs * 4);
          if (track.grid[4]?.[stepIndex]) triggerBrassStab(trackVol, trackPan, schedTime, stepSecs * 2);
          if (track.grid[5]?.[stepIndex]) triggerScratchFX(trackVol, trackPan, schedTime);
          if (track.grid[6]?.[stepIndex]) triggerPercBell(trackVol, trackPan, schedTime);
          if (track.grid[7]?.[stepIndex]) triggerVinylCrackle(trackVol, trackPan, schedTime, stepSecs * 8);
        }
        
        // Lead synth tracks
        else if (track.type === 'synth' && track.synthParams) {
          track.grid.forEach((row: boolean[], rowIndex: number) => {
            if (row[stepIndex]) {
              const freq = leadFrequencies[rowIndex] || 440;
              triggerSynthNote(freq, track.synthParams!, trackVol, trackPan, schedTime, stepDuration * 0.9);
            }
          });
        }
        
        // Bass synth tracks
        else if (track.type === 'bass' && track.synthParams) {
          track.grid.forEach((row: boolean[], rowIndex: number) => {
            if (row[stepIndex]) {
              const freq = bassFrequencies[rowIndex] || 110;
              triggerSynthNote(freq, track.synthParams!, trackVol, trackPan, schedTime, stepDuration * 0.9);
            }
          });
        }
      });
    }
    
    // Draw and render entire sequence in super-speed non-realtime
    const renderedBuffer = await offlineCtx.startRendering();
    
    // Package into flawless WAV format
    return bufferToWav(renderedBuffer);
  } finally {
    // Safely restore global real-time audio contexts
    audioCtx = backupCtx;
    masterGain = backupGain;
    noiseBuffer = backupNoise;
  }
}
