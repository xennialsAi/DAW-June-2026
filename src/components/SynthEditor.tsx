/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { SynthParams, Track } from '../types';
import { Sliders, HelpCircle, Activity } from 'lucide-react';

interface SynthEditorProps {
  track: Track;
  onChangeParams: (newParams: SynthParams) => void;
}

export default function SynthEditor({ track, onChangeParams }: SynthEditorProps) {
  const p = track.synthParams;

  const accentColorClass = track.type === 'bass' ? 'text-[#ffaa00]' : 'text-[#00d4ff]';
  const accentBorderClass = track.type === 'bass' ? 'border-[#ffaa00]' : 'border-[#00d4ff]';
  const accentBgLightClass = track.type === 'bass' ? 'bg-[#ffaa00]/10' : 'bg-[#00d4ff]/10';
  const accentAccentFaderClass = track.type === 'bass' ? 'accent-[#ffaa00]' : 'accent-[#00d4ff]';

  if (!p) {
    return (
      <div className="bg-[#151619] border border-[#2a2a2a] rounded-lg p-5 flex flex-col justify-center items-center h-full min-h-[220px]">
        <HelpCircle className="w-8 h-8 text-slate-500 mb-2" />
        <span className="text-xs font-mono font-medium text-slate-400">MATH SOUND DESIGN</span>
        <p className="text-[11px] text-slate-500 text-center max-w-xs mt-1 leading-relaxed">
          {track.name} uses physical modeling synthesis. Drum modules (Kick, Snare, Hi-Hat, Clap) are synthesized in real-time with automatic mathematical coefficients.
        </p>
      </div>
    );
  }

  const handleWaveformChange = (waveform: 'sine' | 'square' | 'sawtooth' | 'triangle') => {
    onChangeParams({ ...p, waveform });
  };

  const updateParam = (key: keyof SynthParams, val: number) => {
    onChangeParams({ ...p, [key]: val });
  };

  return (
    <div id="synth-editor" className="bg-[#0b0c0e] border border-[#2a2a2a] rounded-lg p-4 flex flex-col h-full min-h-[220px] shadow-xl">
      <div className="flex items-center justify-between mb-3 border-b border-[#2a2a2a] pb-2">
        <div className="flex items-center space-x-2">
          <Sliders className={`w-4 h-4 ${accentColorClass}`} />
          <span className="text-xs font-mono font-semibold text-slate-200 uppercase tracking-wider">
            {track.name} Synthesis Settings
          </span>
        </div>
        <div className={`text-[10px] uppercase font-mono px-2 py-0.5 rounded border ${accentBgLightClass} ${accentBorderClass} ${accentColorClass} font-bold`}>
          Analog Engine v1.0
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 flex-1">
        {/* WAVEFORM SELECTOR (Col Span 3) */}
        <div className="md:col-span-3 flex flex-col justify-between border-b md:border-b-0 md:border-r border-[#2a2a2a] pb-3 md:pb-0 pr-0 md:pr-4">
          <div>
            <span className="text-[10px] font-mono font-semibold text-slate-500 uppercase tracking-wider block mb-2">
              Wave Oscillator
            </span>
            <div className="grid grid-cols-2 gap-1.5" id="waveform-choices">
              {(['sine', 'triangle', 'sawtooth', 'square'] as const).map((wave) => {
                const isSelected = p.waveform === wave;
                return (
                  <button
                    key={wave}
                    id={`wave-select-${wave}`}
                    onClick={() => handleWaveformChange(wave)}
                    className={`flex flex-col items-center justify-center p-2 rounded border text-center transition-all cursor-pointer ${
                      isSelected
                        ? `${accentBgLightClass} ${accentBorderClass} ${accentColorClass} font-bold shadow-inner`
                        : 'bg-[#151619] border-[#2a2a2a] text-slate-500 hover:text-slate-300 hover:border-[#3a3a3a]'
                    }`}
                  >
                    <span className="text-[10px] font-mono capitalize">{wave}</span>
                    <span className="text-xs mt-1 select-none">
                      {wave === 'sine' && '∿'}
                      {wave === 'triangle' && '▲'}
                      {wave === 'sawtooth' && '🎛'}
                      {wave === 'square' && '⏂'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-3">
            <span className="text-[10px] font-mono font-semibold text-slate-500 uppercase tracking-wider block mb-2">
              80s Techniques
            </span>
            <select
              value={p.technique80s || 'None'}
              onChange={(e) => updateParam('technique80s', e.target.value as any)}
              className="w-full bg-[#151619] border border-[#2a2a2a] text-slate-300 text-[10px] font-mono p-1.5 rounded cursor-pointer outline-none focus:border-[#3a3a3a]"
            >
              <option value="None">Direct Analog</option>
              <option value="FM Bell">FM Synthesis Bell</option>
              <option value="Chorus">Juno Stereo Chorus</option>
              <option value="Tape Flutter">Tape Saturation Flutter</option>
              <option value="Gated Reverb">Digital Gated Rev</option>
            </select>
          </div>
        </div>

        {/* ENVELOPE CONTROLS (Col Span 5) */}
        <div className="md:col-span-5 border-b md:border-b-0 md:border-r border-[#2a2a2a] pb-3 md:pb-0 pr-0 md:pr-4 flex flex-col justify-between">
          <div>
            <span className="text-[10px] font-mono font-semibold text-slate-500 uppercase tracking-wider block mb-3">
              ADSR Amplitude Envelope
            </span>

            <div className="space-y-2.5">
              {/* Attack */}
              <div className="flex flex-col">
                <div className="flex justify-between text-[10px] font-mono text-slate-400 mb-0.5">
                  <span>Attack Time</span>
                  <span className={`${accentColorClass} font-medium`}>{p.attack.toFixed(2)}s</span>
                </div>
                <input
                  id="synth-attack-slider"
                  type="range"
                  min="0.01"
                  max="1.5"
                  step="0.01"
                  value={p.attack}
                  onChange={(e) => updateParam('attack', parseFloat(e.target.value))}
                  className={`w-full ${accentAccentFaderClass} bg-black rounded-lg appearance-none h-1 cursor-pointer`}
                />
              </div>

              {/* Decay */}
              <div className="flex flex-col">
                <div className="flex justify-between text-[10px] font-mono text-slate-400 mb-0.5">
                  <span>Decay Time</span>
                  <span className={`${accentColorClass} font-medium`}>{p.decay.toFixed(2)}s</span>
                </div>
                <input
                  id="synth-decay-slider"
                  type="range"
                  min="0.01"
                  max="1.5"
                  step="0.01"
                  value={p.decay}
                  onChange={(e) => updateParam('decay', parseFloat(e.target.value))}
                  className={`w-full ${accentAccentFaderClass} bg-black rounded-lg appearance-none h-1 cursor-pointer`}
                />
              </div>

              {/* Sustain */}
              <div className="flex flex-col">
                <div className="flex justify-between text-[10px] font-mono text-slate-400 mb-0.5">
                  <span>Sustain Level</span>
                  <span className={`${accentColorClass} font-medium`}>{(p.sustain * 100).toFixed(0)}%</span>
                </div>
                <input
                  id="synth-sustain-slider"
                  type="range"
                  min="0.0"
                  max="1.0"
                  step="0.05"
                  value={p.sustain}
                  onChange={(e) => updateParam('sustain', parseFloat(e.target.value))}
                  className={`w-full ${accentAccentFaderClass} bg-black rounded-lg appearance-none h-1 cursor-pointer`}
                />
              </div>

              {/* Release */}
              <div className="flex flex-col">
                <div className="flex justify-between text-[10px] font-mono text-slate-400 mb-0.5">
                  <span>Release Time</span>
                  <span className={`${accentColorClass} font-medium`}>{p.release.toFixed(2)}s</span>
                </div>
                <input
                  id="synth-release-slider"
                  type="range"
                  min="0.05"
                  max="2.5"
                  step="0.05"
                  value={p.release}
                  onChange={(e) => updateParam('release', parseFloat(e.target.value))}
                  className={`w-full ${accentAccentFaderClass} bg-black rounded-lg appearance-none h-1 cursor-pointer`}
                />
              </div>
            </div>
          </div>
        </div>

        {/* LOW PASS RE-FILTER (Col Span 4) */}
        <div className="md:col-span-4 flex flex-col justify-between">
          <div>
            <span className="text-[10px] font-mono font-semibold text-slate-500 uppercase tracking-wider block mb-3">
              Resonant Low-Pass Filter
            </span>

            <div className="space-y-4">
              {/* Cutoff frequency */}
              <div className="flex flex-col">
                <div className="flex justify-between text-[10px] font-mono text-slate-400 mb-0.5">
                  <span>Cutoff Freq</span>
                  <span className={`${accentColorClass} font-medium`}>{p.cutoff} Hz</span>
                </div>
                <input
                  id="synth-cutoff-slider"
                  type="range"
                  min="50"
                  max="4000"
                  step="25"
                  value={p.cutoff}
                  onChange={(e) => updateParam('cutoff', parseInt(e.target.value))}
                  className={`w-full ${accentAccentFaderClass} bg-black rounded-lg appearance-none h-1 cursor-pointer`}
                />
              </div>

              {/* Resonance Q */}
              <div className="flex flex-col">
                <div className="flex justify-between text-[10px] font-mono text-slate-400 mb-0.5">
                  <span>Resonance (Q)</span>
                  <span className={`${accentColorClass} font-medium`}>{p.resonance.toFixed(1)}</span>
                </div>
                <input
                  id="synth-resonance-slider"
                  type="range"
                  min="0"
                  max="15"
                  step="0.1"
                  value={p.resonance}
                  onChange={(e) => updateParam('resonance', parseFloat(e.target.value))}
                  className={`w-full ${accentAccentFaderClass} bg-black rounded-lg appearance-none h-1 cursor-pointer`}
                />
              </div>
            </div>
          </div>

          <div className="flex items-center space-x-2 bg-[#151619]/40 border border-[#2a2a2a] p-2 rounded mt-4">
            <Activity className="w-3.5 h-3.5 text-rose-500 animate-pulse" />
            <div className="text-[9px] font-mono text-slate-400 leading-tight">
              Bi-Quad resonance adds a glowing spike at cutoff for synthesized vintage character.
            </div>
          </div>
        </div>
      </div>

      {/* SQUIGGLOMORPHIC MODULATION MATRIX (Hardware patch cables motif) */}
      <div className="mt-4 border-t border-[#1a1a1a] pt-4">
        <span className="text-[10px] font-mono font-semibold text-slate-500 uppercase tracking-wider block mb-3">
          Hardware Modulation Matrix & Automation Run-lines
        </span>
        <div className="relative bg-[#0d0e12] p-4 rounded border border-[#2a2a2a] h-32 flex items-center justify-between overflow-hidden group">
          {/* Hardware Source Nodes */}
          <div className="flex flex-col gap-4 z-10 w-24">
            <div className="flex items-center justify-between bg-black/60 border border-[#222] rounded px-2 py-1 shadow-inner">
               <span className="text-[9px] font-mono text-[#00ff88]">LFO 1</span>
               <div className="w-2 h-2 rounded-full border border-slate-600 bg-[#111] shadow-[inset_0_0_2px_#000]"></div>
            </div>
            <div className="flex items-center justify-between bg-black/60 border border-[#222] rounded px-2 py-1 shadow-inner">
               <span className="text-[9px] font-mono text-[#00d4ff]">ENV 2</span>
               <div className="w-2 h-2 rounded-full border border-slate-600 bg-[#111] shadow-[inset_0_0_2px_#000]"></div>
            </div>
          </div>

          {/* Squigglomorphic Patch Cables (SVG) */}
          <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 100 100" preserveAspectRatio="none">
             <path 
               d="M 12 30 C 40 10, 60 90, 88 30" 
               fill="none" 
               stroke="#00ff88" 
               strokeWidth="1.5" 
               strokeLinecap="round"
               className="drop-shadow-[0_2px_4px_rgba(0,255,136,0.3)] opacity-60 group-hover:opacity-100 transition-opacity"
               strokeDasharray="4 2"
             >
               <animate attributeName="stroke-dashoffset" from="12" to="0" dur="2s" repeatCount="indefinite" />
             </path>
             <path 
               d="M 12 70 C 50 100, 30 10, 88 70" 
               fill="none" 
               stroke="#00d4ff" 
               strokeWidth="2" 
               strokeLinecap="round"
               className="drop-shadow-[0_2px_6px_rgba(0,212,255,0.4)] opacity-60 group-hover:opacity-100 transition-opacity"
             />
          </svg>

          {/* Target Nodes */}
          <div className="flex flex-col gap-4 z-10 w-24 text-right">
            <div className="flex items-center justify-between bg-black/60 border border-[#222] rounded px-2 py-1 shadow-inner">
               <div className="w-2 h-2 rounded-full border border-slate-600 bg-[#111] shadow-[inset_0_0_2px_#000]"></div>
               <span className="text-[9px] font-mono text-slate-300">CUTOFF</span>
            </div>
            <div className="flex items-center justify-between bg-black/60 border border-[#222] rounded px-2 py-1 shadow-inner">
               <div className="w-2 h-2 rounded-full border border-slate-600 bg-[#111] shadow-[inset_0_0_2px_#000]"></div>
               <span className="text-[9px] font-mono text-slate-300">PITCH</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
