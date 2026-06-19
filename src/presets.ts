/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { SoundPreset } from './types';

// Tracks row indices helper:
// Synth grid of 8 rows:
// 0: C5
// 1: A4
// 2: G4
// 3: E4
// 4: D4
// 5: C4
// 6: A3
// 7: G3

// Drum grid of 4 rows:
// 0: Hi-Hat
// 1: Clap
// 2: Snare
// 3: Kick

export const PRESETS: SoundPreset[] = [
  {
    name: "Midnight Techno",
    description: "Four-on-the-floor high-energy industrial groove with rolling bassline and cascading synth hook.",
    bpm: 126,
    tracks: [
      {
        id: "track-lead",
        volume: 0.65,
        pan: 0.2,
        muted: false,
        synthParams: {
          waveform: 'sawtooth',
          attack: 0.02,
          decay: 0.15,
          sustain: 0.3,
          release: 0.2,
          cutoff: 1200,
          resonance: 4.5
        },
        // Lead melody pattern: nice rhythm
        grid: [
          [false, false, false, false, true,  false, false, false, false, false, false, false, true,  false, false, false], // C5
          [false, false, true,  false, false, false, false, false, false, false, true,  false, false, false, false, false], // A4
          [false, false, false, false, false, false, true,  false, false, false, false, false, false, false, true,  false], // G4
          [true,  false, false, false, false, false, false, false, true,  false, false, false, false, false, false, false], // E4
          [false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false], // D4
          [false, false, false, true,  false, false, false, false, false, true,  false, false, false, false, false, false], // C4
          [false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false], // A3
          [false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false], // G3
        ]
      },
      {
        id: "track-bass",
        volume: 0.8,
        pan: -0.2,
        muted: false,
        synthParams: {
          waveform: 'square',
          attack: 0.05,
          decay: 0.1,
          sustain: 0.5,
          release: 0.15,
          cutoff: 400,
          resonance: 6.0
        },
        // Driving, pulsing techno bassline (e.g. 1/8th notes or rolling syncopations)
        grid: [
          [false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false],
          [false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false],
          [false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false],
          [false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false],
          [false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false],
          [true,  false, true,  false, true,  false, true,  false, true,  false, true,  false, true,  false, true,  false],  // C2
          [false, true,  false, true,  false, true,  false, true,  false, true,  false, true,  false, true,  false, true],   // A1
          [false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false],
        ]
      },
      {
        id: "track-drum",
        volume: 0.85,
        pan: 0.0,
        muted: false,
        // Drum machine has 16 steps
        grid: [
          [false, false, true,  false, false, false, true,  false, false, false, true,  false, false, false, true,  true],  // Hi-hat (offbeats)
          [false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false], // Clap
          [false, false, false, false, true,  false, false, false, false, false, false, false, true,  false, false, false], // Snare (on beat 2 & 4 matching 5 and 13)
          [true,  false, false, false, true,  false, false, false, true,  false, false, false, true,  false, false, false], // Kick (on beat 1, 2, 3, 4 matching 1, 5, 9, 13)
        ]
      }
    ]
  },
  {
    name: "Neon Synthwave",
    description: "80s retro-futuristic vibes with a rolling gated triangle bass and snare claps.",
    bpm: 104,
    tracks: [
      {
        id: "track-lead",
        volume: 0.7,
        pan: 0.25,
        muted: false,
        synthParams: {
          waveform: 'sawtooth',
          attack: 0.1,
          decay: 0.3,
          sustain: 0.6,
          release: 0.4,
          cutoff: 1800,
          resonance: 2.0
        },
        // Dreamy arpeggiated outline
        grid: [
          [true,  false, false, false, false, false, false, false, true,  false, false, false, false, false, false, false], // C5
          [false, false, true,  false, false, false, false, false, false, false, true,  false, false, false, false, false], // A4
          [false, false, false, false, true,  false, false, false, false, false, false, false, true,  false, false, false], // G4
          [false, false, false, false, false, false, true,  false, false, false, false, false, false, false, true,  false], // E4
          [false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false], // D4
          [false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false], // C4
          [false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false], // A3
          [false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false], // G3
        ]
      },
      {
        id: "track-bass",
        volume: 0.85,
        pan: -0.25,
        muted: false,
        synthParams: {
          waveform: 'sawtooth',
          attack: 0.08,
          decay: 0.15,
          sustain: 0.4,
          release: 0.25,
          cutoff: 350,
          resonance: 1.5
        },
        grid: [
          [false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false],
          [false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false],
          [false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false],
          [false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false],
          [true,  true,  true,  true,  false, false, false, false, true,  true,  true,  true,  false, false, false, false], // D2
          [false, false, false, false, true,  true,  true,  true,  false, false, false, false, false, false, false, false], // C2
          [false, false, false, false, false, false, false, false, false, false, false, false, true,  true,  true,  true],  // A1
          [false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false],
        ]
      },
      {
        id: "track-drum",
        volume: 0.8,
        pan: 0.0,
        muted: false,
        grid: [
          [true,  false, true,  false, true,  false, true,  false, true,  false, true,  false, true,  false, true,  true],  // Hi-hat
          [false, false, false, false, true,  false, false, false, false, false, false, false, true,  false, false, false], // Clap (Backbeat clap)
          [false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false], // Snare
          [true,  false, false, false, false, false, false, true,  true,  false, false, false, false, false, false, true],  // Kick
        ]
      }
    ]
  },
  {
    name: "Ambient Dreamscape",
    description: "Slow, peaceful soundscape featuring low cutoff triangles, delayed volume sweeps, and deep sub bass.",
    bpm: 78,
    tracks: [
      {
        id: "track-lead",
        volume: 0.75,
        pan: 0.0,
        muted: false,
        synthParams: {
          waveform: 'sine',
          attack: 1.5, // Super long attack!
          decay: 0.8,
          sustain: 0.8,
          release: 1.8,
          cutoff: 900,
          resonance: 1.0
        },
        // Floating single notes
        grid: [
          [false, false, false, false, false, false, false, false, true,  false, false, false, false, false, false, false], // C5
          [false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false],
          [true,  false, false, false, false, false, false, false, false, false, false, false, false, false, false, false], // G4
          [false, false, false, false, false, false, false, false, false, false, false, false, true,  false, false, false], // E4
          [false, false, false, false, true,  false, false, false, false, false, false, false, false, false, false, false], // D4
          [false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false],
          [false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false],
          [false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false],
        ]
      },
      {
        id: "track-bass",
        volume: 0.85,
        pan: 0.0,
        muted: false,
        synthParams: {
          waveform: 'triangle',
          attack: 0.8,
          decay: 0.6,
          sustain: 0.7,
          release: 1.2,
          cutoff: 250,
          resonance: 1.0
        },
        grid: [
          [false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false],
          [false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false],
          [false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false],
          [false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false],
          [false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false],
          [false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false],
          [true,  false, false, false, false, false, false, false, false, false, false, false, false, false, false, false], // A1
          [false, false, false, false, true,  false, false, false, false, false, false, false, true,  false, false, false], // G1
        ]
      },
      {
        id: "track-drum",
        volume: 0.0, // Drum is muted
        pan: 0.0,
        muted: true,
        grid: [
          [false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false],
          [false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false],
          [false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false],
          [false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false],
        ]
      }
    ]
  },
  {
    name: "Boom Bap",
    description: "Classic dusty 90s hip-hop groove featuring acoustic vinyl drum hits, jazz chords, wandering bass, and scratching.",
    bpm: 92,
    tracks: [
      {
        id: "track-lead",
        volume: 0.55,
        pan: 0.2,
        muted: false,
        synthParams: {
          waveform: 'sine',
          attack: 0.2,
          decay: 0.4,
          sustain: 0.5,
          release: 0.3,
          cutoff: 800,
          resonance: 1.0
        },
        grid: [
          [false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false],
          [false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false],
          [false, false, false, false, true,  false, false, false, false, false, false, false, false, false, false, false],
          [false, false, false, false, false, false, false, false, false, false, false, false, true,  false, false, false],
          [false, true,  false, false, false, false, false, false, false, true,  false, false, false, false, false, false],
          [false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false],
          [false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false],
          [false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false],
        ]
      },
      {
        id: "track-bass",
        volume: 0.75,
        pan: -0.1,
        muted: false,
        synthParams: {
          waveform: 'triangle',
          attack: 0.05,
          decay: 0.2,
          sustain: 0.7,
          release: 0.15,
          cutoff: 280,
          resonance: 1.2
        },
        grid: [
          [false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false],
          [false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false],
          [false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false],
          [false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false],
          [false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false],
          [true,  false, false, false, false, false, true,  false, false, false, true,  false, false, false, false, false],
          [false, false, true,  false, false, false, false, false, true,  false, false, false, false, false, true,  false],
          [false, false, false, false, true,  false, false, false, false, false, false, false, true,  true,  false, false],
        ]
      },
      {
        id: "track-drum",
        volume: 0.85,
        pan: 0.0,
        muted: false,
        grid: [
          [true,  false, true,  false, true,  false, true,  true,  true,  false, true,  false, true,  false, true,  true], // Hi-Hat (swing)
          [false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false], // Clap
          [false, false, false, false, true,  false, false, false, false, false, false, false, true,  false, false, false], // Snare (heavy on 2 and 4)
          [true,  false, false, true,  false, false, true,  false, false, true,  false, false, false, false, true,  false], // Kick (groove)
        ]
      },
      {
        id: "track-sampler",
        volume: 0.75,
        pan: 0.1,
        muted: false,
        grid: [
          [false, false, false, false, false, false, false, true,  false, false, false, false, false, false, false, false], // Vocal Hey
          [false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false], // Vocal Ouh
          [true,  false, false, false, false, false, false, false, false, false, false, false, false, false, false, false], // Rhodes Chord A
          [false, false, false, false, false, false, false, false, true,  false, false, false, false, false, false, false], // Rhodes Chord B
          [false, false, false, false, false, false, false, false, false, false, false, false, false, false, true,  false], // Horn Stab
          [false, false, false, true,  false, false, false, false, false, false, false, true,  true,  false, false, false], // Scratch (wicka-wicka!)
          [false, false, false, false, false, true,  false, false, false, false, false, false, false, false, false, false], // Perc Bell
          [true,  false, false, false, false, false, false, false, false, false, false, false, false, false, false, false], // Vinyl Loop
        ]
      }
    ]
  },
  {
    name: "Trap 808",
    description: "Heavy 808 bass, ultra-fast hihat rolls, crisp click claps, spooky keys, and clean vocal 'Hey' chants.",
    bpm: 140,
    tracks: [
      {
        id: "track-lead",
        volume: 0.65,
        pan: 0.15,
        muted: false,
        synthParams: {
          waveform: 'sawtooth',
          attack: 0.01,
          decay: 0.12,
          sustain: 0.2,
          release: 0.15,
          cutoff: 1900,
          resonance: 4.0
        },
        grid: [
          [true,  false, false, true,  false, false, true,  false, false, true,  false, false, true,  false, false, false],
          [false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false],
          [false, true,  false, false, true,  false, false, true,  false, false, true,  false, false, true,  false, false],
          [false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, true],
          [false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false],
          [false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false],
          [false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false],
          [false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false],
        ]
      },
      {
        id: "track-bass",
        volume: 0.85,
        pan: 0.0,
        muted: false,
        synthParams: {
          waveform: 'sawtooth',
          attack: 0.02,
          decay: 0.5,
          sustain: 0.8,
          release: 0.35,
          cutoff: 180,
          resonance: 1.0
        },
        grid: [
          [false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false],
          [false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false],
          [false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false],
          [false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false],
          [false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false],
          [true,  true,  false, false, false, false, false, false, false, false, false, false, false, false, false, false],
          [false, false, false, false, false, false, true,  true,  false, false, false, false, false, false, false, false],
          [false, false, false, false, true,  true,  false, false, true,  true,  false, false, true,  true,  false, false],
        ]
      },
      {
        id: "track-drum",
        volume: 0.9,
        pan: 0.0,
        muted: false,
        grid: [
          [true,  true,  true,  true,  true,  true,  true,  true,  true,  true,  true,  true,  true,  true,  true,  true], // Hats
          [false, false, false, false, true,  false, false, false, false, false, false, false, true,  false, false, false], // Trap Clap on 5 & 13
          [false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false], // Snare
          [true,  false, false, false, false, false, true,  false, false, true,  false, false, false, false, false, false], // 808 Kick
        ]
      },
      {
        id: "track-sampler",
        volume: 0.7,
        pan: -0.1,
        muted: false,
        grid: [
          [false, false, true,  false, false, false, false, true,  false, false, true,  false, false, false, true,  false], // Vocal Hey
          [false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false],
          [true,  false, false, false, false, false, false, false, false, false, false, false, false, false, false, false],
          [false, false, false, false, false, false, false, false, true,  false, false, false, false, false, false, false],
          [false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false],
          [false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false],
          [false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false],
          [false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false],
        ]
      }
    ]
  },
  {
    name: "Sunset R&B",
    description: "Seductive late-night Neo-Soul vibe loaded with plush warm chords, sub bass, soft finger snaps, and organic vocals.",
    bpm: 80,
    tracks: [
      {
        id: "track-lead",
        volume: 0.5,
        pan: -0.15,
        muted: false,
        synthParams: {
          waveform: 'sine',
          attack: 0.3,
          decay: 0.5,
          sustain: 0.7,
          release: 0.4,
          cutoff: 950,
          resonance: 1.0
        },
        grid: [
          [false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false],
          [false, false, false, false, true,  false, false, false, false, false, false, false, true,  false, false, false],
          [false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false],
          [false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false],
          [true,  false, false, false, false, false, false, false, false, false, false, false, false, false, false, false],
          [false, false, false, false, false, false, false, false, true,  false, false, false, false, false, false, false],
          [false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false],
          [false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false],
        ]
      },
      {
        id: "track-bass",
        volume: 0.8,
        pan: 0.0,
        muted: false,
        synthParams: {
          waveform: 'sine',
          attack: 0.08,
          decay: 0.25,
          sustain: 0.6,
          release: 0.2,
          cutoff: 210,
          resonance: 1.0
        },
        grid: [
          [false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false],
          [false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false],
          [false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false],
          [false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false],
          [false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false],
          [true,  false, false, false, false, false, false, false, true,  false, false, false, false, false, false, false],
          [false, false, false, false, true,  false, false, false, false, false, false, false, true,  false, false, false],
          [false, false, true,  false, false, false, true,  false, false, false, true,  false, false, false, true,  false],
        ]
      },
      {
        id: "track-drum",
        volume: 0.75,
        pan: 0.0,
        muted: false,
        grid: [
          [false, false, true,  false, false, false, true,  false, false, false, true,  false, false, false, true,  false], // Hi-hat
          [false, false, false, false, true,  false, false, false, false, false, false, false, true,  false, false, false], // Snap on 5 & 13
          [false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false], // Snare quiet
          [true,  false, false, false, false, false, false, true,  true,  false, false, false, false, false, false, false], // Pillow Kick
        ]
      },
      {
        id: "track-sampler",
        volume: 0.85,
        pan: 0.0,
        muted: false,
        grid: [
          [false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false],
          [false, false, false, false, false, false, true,  false, false, false, false, false, false, false, true,  false], // Vocal Ouh
          [true,  false, false, false, false, false, false, false, false, false, false, false, false, false, false, false], // Rhodes Chord A
          [false, false, false, false, false, false, false, false, true,  false, false, false, false, false, false, false], // Rhodes Chord B
          [false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false],
          [false, false, false, false, false, false, false, false, false, false, false, false, false, false, false, false],
          [false, false, false, false, false, false, false, false, false, false, true,  false, false, false, false, false], // bell tinkle
          [true,  false, false, false, false, false, false, false, false, false, false, false, false, false, false, false], // Crackle loop
        ]
      }
    ]
  }
];
