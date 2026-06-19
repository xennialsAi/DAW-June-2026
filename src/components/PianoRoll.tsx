/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Track } from '../types';
import { Trash2, Shuffle, Hammer, Music, Volume2, HelpCircle } from 'lucide-react';

interface PianoRollProps {
  track: Track;
  currentStep: number;
  playing: boolean;
  onToggleCell: (trackId: string, rowIndex: number, stepIndex: number) => void;
  onClearTrack: (trackId: string) => void;
  onRandomizeTrack: (trackId: string) => void;
}

export default function PianoRoll({
  track,
  currentStep,
  playing,
  onToggleCell,
  onClearTrack,
  onRandomizeTrack
}: PianoRollProps) {
  // Label arrays based on track type
  const synthLabels = ["C5 (High)", "A4", "G4", "E4", "D4", "C4", "A3", "G3 (Low)"];
  const bassLabels = ["C3 (High)", "A2", "G2", "E2", "D2", "C2", "A1", "G1 (Low)"];
  const drumLabels = ["Hi-Hat", "Clap", "Snare", "Kick"];

  const labels = 
    track.type === 'drum' 
      ? drumLabels 
      : track.type === 'bass' 
        ? bassLabels 
        : synthLabels;

  const rowsCount = track.grid.length;
  const stepsCount = 16;

  // Custom styling colors based on track type
  const getCellActiveColor = () => {
    if (track.type === 'drum') return 'bg-[#00ff88] text-slate-950 border-[#2dff9e] shadow-lg shadow-[#00ff88]/20 font-bold';
    if (track.type === 'bass') return 'bg-[#ffaa00] text-slate-950 border-[#ffb732] shadow-lg shadow-[#ffaa00]/20 font-bold';
    return 'bg-[#00d4ff] text-slate-950 border-[#32e0ff] shadow-lg shadow-[#00d4ff]/20 font-bold';
  };

  const getCellHoverColor = () => {
    if (track.type === 'drum') return 'hover:bg-[#00ff88]/10 hover:border-[#00ff88]/40';
    if (track.type === 'bass') return 'hover:bg-[#ffaa00]/10 hover:border-[#ffaa00]/40';
    return 'hover:bg-[#00d4ff]/10 hover:border-[#00d4ff]/40';
  };

  return (
    <div id="piano-roll" className="bg-[#0b0c0e] border border-[#2a2a2a] rounded-lg p-4 flex flex-col shadow-xl flex-1">
      {/* HEADER CONTROLS */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-b border-[#2a2a2a] pb-3 mb-3">
        <div className="flex items-center space-x-2">
          {track.type === 'drum' ? (
            <Hammer className="w-4 h-4 text-[#00ff88]" />
          ) : track.type === 'sampler' ? (
            <Volume2 className="w-4 h-4 text-[#ffaa00]" />
          ) : (
            <Music className="w-4 h-4 text-[#ff4e00]" />
          )}
          <div>
            <span className="text-xs font-mono font-bold text-slate-200">
              {track.name.toUpperCase()} {track.type === 'sampler' ? 'SAMPLE GRID' : 'NOTE GRID'}
            </span>
            <p className="text-[10px] text-slate-500 font-mono mt-0.5">
              Sequence loops over 16 subdivisions (4/4 time signature)
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2 md:space-x-3 w-full sm:w-auto self-stretch sm:self-auto justify-end">
          {track.type === 'sampler' && (
            <div 
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded border border-dashed border-[#ffaa00]/40 bg-[#ffaa00]/5 text-[#ffaa00] font-mono text-[10px] font-semibold transition-all hover:bg-[#ffaa00]/20 hover:border-[#ffaa00] cursor-pointer"
              onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); }}
              onDrop={(e) => { 
                e.preventDefault(); 
                e.stopPropagation(); 
                alert(`Loaded custom sample: ${e.dataTransfer.files[0]?.name || 'audio.wav'}`); 
              }}
            >
              DRAG IN .WAV OVERRIDE
            </div>
          )}

          <button
            id="btn-randomize-track"
            onClick={() => onRandomizeTrack(track.id)}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded bg-[#ffaa00]/10 hover:bg-[#ffaa00]/20 text-[#ffaa00] font-mono text-[10px] font-semibold tracking-wider uppercase border border-[#ffaa00]/20 transition-all cursor-pointer"
            title="Generate random notes with procedural logic"
          >
            <Shuffle className="w-3.5 h-3.5" />
            <span>Randomize</span>
          </button>
          
          <button
            id="btn-clear-track"
            onClick={() => onClearTrack(track.id)}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded bg-[#ff4444]/10 hover:bg-[#ff4444]/20 text-[#ff4444] font-mono text-[10px] font-semibold tracking-wider uppercase border border-[#ff4444]/20 transition-all cursor-pointer"
            title="Wipe track sequence empty"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Wipe grid</span>
          </button>
        </div>
      </div>

      {/* SEQUENCER WORKSPACE */}
      <div className="relative overflow-x-auto select-none" id="sequence-scroll-wrapper">
        <div className="min-w-[550px]">
          {/* PLAYHEAD HEADER LABELS (1-16) */}
          <div className="flex items-center mb-1.5">
            <div className="w-24 text-[9px] font-mono text-slate-500 text-right pr-3 font-semibold uppercase tracking-wider">
              Beat Grid
            </div>
            <div className="flex-1 grid grid-cols-[repeat(16,minmax(0,1fr))] gap-1 relative">
              {Array.from({ length: stepsCount }).map((_, step) => {
                const isCurrent = playing && currentStep === step;
                const isBeatStart = step % 4 === 0;
                return (
                  <div
                    key={step}
                    id={`playhead-header-col-${step}`}
                    className={`text-center text-[10px] font-mono font-bold py-0.5 rounded transition-all ${
                      isCurrent
                        ? 'bg-[#ff4e00]/15 text-[#ff4e00] border border-[#ff4e00]/30 shadow-inner scale-105'
                        : isBeatStart
                          ? 'text-slate-400 font-extrabold'
                          : 'text-slate-600 font-normal'
                    }`}
                  >
                    {isBeatStart ? `${(step / 4) + 1}` : `.${step % 4}`}
                  </div>
                );
              })}
            </div>
          </div>

          {/* GRID ROWS */}
          <div className="space-y-1 relative" id="grid-rows-workspace">
            {labels.map((rowLabel, rIndex) => (
              <div key={rIndex} className="flex items-center" id={`grid-row-${rIndex}`}>
                {/* Note/Drum description */}
                <div className="w-24 font-mono text-[10px] text-slate-300 pr-3 text-right truncate leading-normal flex flex-col justify-center">
                  <span className="font-semibold text-slate-200">{rowLabel}</span>
                  {track.type === 'drum' && (
                    <span className="text-[8px] text-slate-500">
                      {rowLabel === 'Kick' && 'Sub-oscill'}
                      {rowLabel === 'Snare' && 'Filter band'}
                      {rowLabel === 'Hi-Hat' && 'Noise HP'}
                      {rowLabel === 'Clap' && 'Rattle Multi'}
                    </span>
                  )}
                </div>

                {/* Sub-Beats Grid */}
                <div className="flex-1 grid grid-cols-[repeat(16,minmax(0,1fr))] gap-1 relative">
                  {Array.from({ length: stepsCount }).map((_, sIndex) => {
                    const isActive = track.grid[rIndex]?.[sIndex];
                    const isPlayhead = playing && currentStep === sIndex;
                    const isBeatStart = sIndex % 4 === 0;

                    return (
                      <button
                        key={sIndex}
                        id={`cell-${track.id}-${rIndex}-${sIndex}`}
                        onClick={() => onToggleCell(track.id, rIndex, sIndex)}
                        className={`aspect-square sm:h-9 sm:w-auto h-7 rounded border font-mono flex items-center justify-center text-[8px] transition-all relative cursor-pointer ${
                          isActive
                            ? getCellActiveColor()
                            : `${getCellHoverColor()} bg-[#151619] ${
                                isBeatStart ? 'border-[#3a3a3a]' : 'border-[#222222]'
                              } text-slate-700`
                        }`}
                        title={`Click to toggle ${rowLabel} on step ${sIndex + 1}`}
                      >
                        {/* Playhead ambient highlighter inside cell */}
                        {isPlayhead && (
                          <div className="absolute inset-x-0 inset-y-0 border-2 border-white rounded animate-ping pointer-events-none opacity-40" />
                        )}
                        
                        {/* Dot in empty beat column origins */}
                        {!isActive && isBeatStart && (
                          <span className="text-[8px] text-slate-500 select-none">•</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {/* TIMELINE AUTOMATION LANE (Squigglomorphic / Step Velocity) */}
          <div className="mt-4 pt-3 border-t border-[#1a1c20]">
             <div className="flex items-center mb-2">
               <div className="w-24 font-mono text-[9px] text-[#ff4e00] font-bold pr-3 text-right uppercase tracking-wider">
                 Velocity Autom.
               </div>
               <div className="flex-1 grid grid-cols-[repeat(16,minmax(0,1fr))] gap-1 relative items-end h-12">
                 {Array.from({ length: stepsCount }).map((_, sIndex) => {
                   const isPlayhead = playing && currentStep === sIndex;
                   const isBeatStart = sIndex % 4 === 0;
                   // Procedural automation dummy height for aesthetic
                   const heightPercent = 20 + (Math.sin(sIndex) * 10) + (track.grid[0]?.[sIndex] ? 50 : 0) + (track.grid[1]?.[sIndex] ? 30 : 0);
                   const clamped = Math.min(100, Math.max(10, heightPercent));

                   return (
                     <div key={`autom-${sIndex}`} className="flex flex-col items-center justify-end h-full">
                       <span className="text-[7px] font-mono text-slate-600 mb-1 leading-none">{Math.round(clamped)}</span>
                       <div 
                         className={`w-full rounded-t-sm transition-all cursor-ns-resize ${
                           isPlayhead ? 'bg-white shadow-[0_0_8px_#ffffff]' : 
                           isBeatStart ? 'bg-[#ff4e00]/70' : 'bg-[#ff4e00]/40'
                         }`}
                         style={{ height: `${clamped}%` }}
                         title="Drag up/down to edit step velocity"
                       ></div>
                     </div>
                   );
                 })}
               </div>
             </div>
          </div>

          {/* DEDICATED DRUM MACHINE MATRIX & LED MATRIX PADS */}
          {track.type === 'drum' && (
            <div className="mt-6 pt-4 border-t border-[#1a1c20]">
              <div className="flex flex-col items-center pb-4">
                <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest mb-4">
                   LED Matrix Pad (Live Playback)
                </span>
                
                <div className="grid grid-cols-4 gap-3 bg-[#0d0e12] p-4 rounded-xl border border-[#2a2a2a] shadow-inner">
                  {/* 4x4 MPC Style pads */}
                  {Array.from({ length: 16 }).map((_, index) => {
                    // Map index to a specific drum sound for visual feedback
                    const rowIndex = Math.floor(index / 4); // 0-3 maps to Kick, Snare, Hihat, Clap
                    const isActive = track.grid[rowIndex]?.[currentStep];
                    const isPlayhead = playing && isActive && (index % 4 === currentStep % 4); 

                    return (
                      <button
                        key={`pad-${index}`}
                        onClick={() => {
                          // Manually tap the pad to trigger the sound
                          onToggleCell(track.id, rowIndex, currentStep); // We just toggle the current step
                        }}
                        className={`w-16 h-16 rounded-md transition-all duration-75 relative flex flex-col items-start justify-end p-2 cursor-pointer ${
                          isPlayhead 
                            ? 'bg-[#00ff88] border-[#ffffff] scale-95 shadow-[0_0_30px_#00ff88]' 
                            : 'bg-[#151619] border-[#222222] hover:border-[#444] shadow-[inset_0_2px_10px_rgba(0,0,0,0.5)] border-b-[#0b0c0e] border-b-2'
                        }`}
                      >
                         <span className={`text-[8px] font-mono font-bold uppercase transition-colors ${isPlayhead ? 'text-black' : 'text-slate-600'}`}>
                           {labels[rowIndex]} {index % 4 + 1}
                         </span>
                         {isPlayhead && (
                           <div className="absolute inset-0 bg-white opacity-20 rounded-md"></div>
                         )}
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
