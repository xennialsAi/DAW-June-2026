/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type TrackType = 'synth' | 'bass' | 'drum' | 'sampler';

export interface SynthParams {
  waveform: 'sine' | 'square' | 'sawtooth' | 'triangle';
  technique80s?: 'FM Bell' | 'Chorus' | 'Gated Reverb' | 'Tape Flutter' | 'None';
  attack: number;    // seconds (0.01 to 2.0)
  decay: number;     // seconds (0.01 to 2.0)
  sustain: number;   // level (0.0 to 1.0)
  release: number;   // seconds (0.01 to 3.0)
  cutoff: number;    // Hz (50 to 5000)
  resonance: number; // Q factor (0 to 15)
}

export interface Track {
  id: string;
  name: string;
  type: TrackType;
  volume: number;    // 0 to 1
  pan: number;       // -1 to 1 (left to right)
  muted: boolean;
  soloed: boolean;
  color?: string; // e.g. '#ff0055'
  effects?: { // Effect send levels
    delay: number;
    reverb: number;
  };
  synthParams?: SynthParams;
  // Sequence representation:
  // For 'drum': 4 sub-tracks (Kick, Snare, Hi-hat, Clap) of 16 steps as booleans
  // For 'synth' and 'bass': 8 pitches (rows in scale) x 16 steps
  grid: boolean[][]; // [row_index][step_index] - For drums, row order: 0=Hihat, 1=Clap, 2=Snare, 3=Kick. For synths, rows are scale notes high to low
}

export interface AutomationPoint {
  time: number; // 0 to max arrangement length
  value: number; // 0.0 to 1.0 representing the normalized parameter value
}

export type AutomationParam = 'Filter Cutoff' | 'Volume' | 'Panning';

export interface AutomationData {
  parameter: AutomationParam;
  points: AutomationPoint[];
}

export interface PlaybackState {
  playing: boolean;
  bpm: number;
  currentStep: number;
  looping: boolean;
}

export interface SoundPreset {
  name: string;
  description: string;
  bpm: number;
  tracks: {
    id: string;
    volume: number;
    pan: number;
    muted: boolean;
    synthParams?: SynthParams;
    grid: boolean[][];
  }[];
}
