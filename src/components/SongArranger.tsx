import React, { useState, useRef } from 'react';
import { PRESETS } from '../presets';
import { AutomationData, AutomationPoint } from '../types';
import { ChevronDown, ChevronRight, Activity } from 'lucide-react';

interface SongArrangerProps {
  arrangement: (number | null)[];
  setArrangement: (arr: (number | null)[]) => void;
  currentBar: number;
}

export default function SongArranger({ arrangement, setArrangement, currentBar }: SongArrangerProps) {
  const [selectedPaintBrush, setSelectedPaintBrush] = useState<number | null>(0); // 0, 1, 2, 3 corresponding to PRESETS

  const [automationLanes, setAutomationLanes] = useState<AutomationData[]>([
    { parameter: 'Filter Cutoff', points: [] },
    { parameter: 'Volume', points: [] },
    { parameter: 'Panning', points: [] }
  ]);
  const [expandedLanes, setExpandedLanes] = useState<Record<string, boolean>>({});

  const toggleLane = (param: string) => {
    setExpandedLanes(prev => ({ ...prev, [param]: !prev[param] }));
  };

  const updateAutomationPoints = (param: string, newPoints: AutomationPoint[]) => {
    setAutomationLanes(prev => 
      prev.map(lane => lane.parameter === param ? { ...lane, points: newPoints } : lane)
    );
  };

  const clearAutomationLane = (param: string) => {
    updateAutomationPoints(param, []);
  };


  const handlePaint = (index: number) => {
    const newArrangement = [...arrangement];
    newArrangement[index] = selectedPaintBrush;
    setArrangement(newArrangement);
  };

  const getPresetColor = (idx: number | null) => {
    if (idx === 0) return 'bg-cyan-500 hover:bg-cyan-400';
    if (idx === 1) return 'bg-rose-500 hover:bg-rose-400';
    if (idx === 2) return 'bg-yellow-500 hover:bg-yellow-400';
    if (idx === 3) return 'bg-purple-500 hover:bg-purple-400';
    return 'bg-[#1e1e24] hover:bg-[#2a2a30]';
  };

  const getPresetBorder = (idx: number | null) => {
    if (idx === 0) return 'border-cyan-700';
    if (idx === 1) return 'border-rose-700';
    if (idx === 2) return 'border-yellow-700';
    if (idx === 3) return 'border-purple-700';
    return 'border-[#2a2a30]';
  };

  return (
    <div className="bg-[#0b0c0e] rounded-lg border border-[#2a2a2a] p-4 flex flex-col h-full overflow-hidden">
      <div className="flex items-center justify-between mb-4 shrink-0 border-b border-[#2a2a2a] pb-2">
        <h2 className="text-xs font-mono font-bold text-slate-300 uppercase tracking-widest flex items-center">
          <span className="w-2 h-2 rounded-full bg-[#ff4e00] mr-2"></span>
          Song Arranger Timeline
        </h2>
      </div>

      <div className="flex gap-4 h-full">
        {/* Paint Palette Side */}
        <div className="w-48 border-r border-[#2a2a2a] pr-4 shrink-0 flex flex-col gap-2">
          <h3 className="text-[10px] font-mono text-slate-500 uppercase mb-1">Patterns Palette</h3>
          {PRESETS.map((preset, i) => (
            <button
              key={i}
              onClick={() => setSelectedPaintBrush(i)}
              className={`p-2 rounded border flex flex-col items-start transition-all ${
                selectedPaintBrush === i 
                  ? `${getPresetColor(i)} text-black border-transparent shadow shadow-black/20`
                  : `bg-[#151619] border-[#2a2a2a] text-slate-400 hover:bg-[#1f2025]`
              }`}
            >
              <span className="font-bold text-[11px] mb-0.5 pointer-events-none">Pattern {i + 1}</span>
              <span className="text-[9px] opacity-80 font-mono pointer-events-none truncate w-full text-left">
                {preset.name}
              </span>
            </button>
          ))}
          <button
            onClick={() => setSelectedPaintBrush(null)}
            className={`p-2 rounded border flex flex-col items-start transition-all mt-2 ${
              selectedPaintBrush === null 
                ? 'bg-slate-600 text-white border-transparent'
                : 'bg-[#151619] border-[#2a2a2a] text-slate-500 hover:bg-[#1f2025]'
            }`}
          >
            <span className="font-bold text-[11px] mb-0.5 pointer-events-none">Eraser</span>
            <span className="text-[9px] opacity-80 font-mono pointer-events-none truncate w-full text-left">
              Remove pattern
            </span>
          </button>
        </div>

        {/* Timeline Horizon */}
        <div className="flex-1 overflow-x-auto pb-4">
          <h3 className="text-[10px] font-mono text-slate-500 uppercase mb-2">Sequence Track (Bars: 1 - {arrangement.length})</h3>
          
          <div className="flex items-center gap-1 min-w-max pb-2">
            {arrangement.map((ptn, index) => (
              <div key={index} className="flex flex-col items-center gap-1">
                <span className={`text-[8px] font-mono font-bold ${currentBar === index ? 'text-[#00ff88]' : 'text-slate-600'}`}>
                  {index + 1}
                </span>
                <button
                  onClick={() => handlePaint(index)}
                  className={`w-12 h-24 rounded border transition-colors flex items-center justify-center relative overflow-hidden ${getPresetColor(ptn)} ${getPresetBorder(ptn)}`}
                >
                  {ptn !== null && (
                    <div className="absolute inset-x-0 bottom-0 top-0 flex items-center justify-center opacity-30 select-none pointer-events-none">
                      <span className="font-bold text-4xl text-black">
                        {ptn + 1}
                      </span>
                    </div>
                  )}
                  {currentBar === index && ptn === null && (
                    <div className="w-0.5 h-full bg-[#00ff88] animate-pulse"></div>
                  )}
                </button>
                {/* Playhead indicator bar */}
                <div className={`w-full h-1 mt-1 rounded-full ${currentBar === index ? 'bg-[#00ff88] shadow-[0_0_8px_#00ff88]' : 'bg-[#2a2a2a]'}`}></div>
              </div>
            ))}
          </div>

          {/* Automation Lanes */}
          <div className="mt-4 flex flex-col gap-2 border-t border-[#2a2a2a] pt-4 min-w-max">
            {automationLanes.map((lane) => {
              const isExpanded = expandedLanes[lane.parameter];
              const TOTAL_BAR_WIDTH = 52; // 48px (w-12) + 4px (gap-1)
              const laneWidth = arrangement.length * TOTAL_BAR_WIDTH;

              return (
                <div key={lane.parameter} className="border border-[#2a2a2a] rounded bg-[#121316] overflow-hidden">
                  {/* Lane Header */}
                  <div 
                    className="flex justify-between items-center p-2 bg-[#1a1c22] border-b border-[#2a2a2a] cursor-pointer hover:bg-[#22252c] sticky left-0 w-64 z-10"
                    onClick={() => toggleLane(lane.parameter)}
                  >
                    <div className="flex items-center gap-2">
                       {isExpanded ? <ChevronDown className="w-3.5 h-3.5 text-slate-400" /> : <ChevronRight className="w-3.5 h-3.5 text-slate-400" />}
                       <Activity className="w-3.5 h-3.5 text-[#ff4e00]" />
                       <span className="text-[10px] font-mono font-bold text-slate-300 uppercase">{lane.parameter}</span>
                    </div>
                    {isExpanded && (
                      <button 
                        onClick={(e) => { e.stopPropagation(); clearAutomationLane(lane.parameter); }}
                        className="text-[9px] font-mono font-bold px-2 py-0.5 rounded border border-[#2a2a2a] text-slate-500 hover:text-rose-400 hover:border-rose-900 transition-colors"
                      >
                        CLEAR
                      </button>
                    )}
                  </div>

                  {/* Lane Body */}
                  {isExpanded && (
                    <div className="h-[80px] relative overflow-hidden" 
                         onPointerDown={(e) => {
                            const rect = e.currentTarget.getBoundingClientRect();
                            const x = Math.max(0, Math.min(e.clientX - rect.left, rect.width));
                            const y = Math.max(0, Math.min(e.clientY - rect.top, rect.height));
                            const time = x / TOTAL_BAR_WIDTH;
                            const value = 1 - (y / rect.height);
                            
                            const newPoints = [...lane.points, { time, value }];
                            updateAutomationPoints(lane.parameter, newPoints.sort((a, b) => a.time - b.time));
                            e.currentTarget.setPointerCapture(e.pointerId);
                         }}
                         onPointerMove={(e) => {
                            if (e.buttons !== 1) return;
                            const rect = e.currentTarget.getBoundingClientRect();
                            const x = Math.max(0, Math.min(e.clientX - rect.left, rect.width));
                            const y = Math.max(0, Math.min(e.clientY - rect.top, rect.height));
                            const time = x / TOTAL_BAR_WIDTH;
                            const value = 1 - (y / rect.height);
                            
                            const threshold = 0.1;
                            const newPoints = [...lane.points];
                            const existingIndex = newPoints.findIndex(p => Math.abs(p.time - time) < threshold);
                            if (existingIndex !== -1) {
                              newPoints[existingIndex] = { time, value };
                            } else {
                              newPoints.push({ time, value });
                            }
                            updateAutomationPoints(lane.parameter, newPoints.sort((a, b) => a.time - b.time));
                         }}
                    >
                       <svg width={laneWidth} height={80} className="absolute inset-0 touch-none cursor-crosshair">
                         {/* Grid markers aligned with bars */}
                         {arrangement.map((_, i) => (
                           <line key={i} x1={i * TOTAL_BAR_WIDTH} y1={0} x2={i * TOTAL_BAR_WIDTH} y2={80} stroke="#2a2a2a" strokeDasharray="2,2" strokeWidth={1} />
                         ))}

                         {/* Playhead Line */}
                         <line 
                           x1={currentBar * TOTAL_BAR_WIDTH + TOTAL_BAR_WIDTH/2} 
                           y1={0} 
                           x2={currentBar * TOTAL_BAR_WIDTH + TOTAL_BAR_WIDTH/2} 
                           y2={80} 
                           stroke="#00ff88" 
                           strokeOpacity={0.5} 
                           strokeWidth={2} 
                         />

                         {/* Automation Curve */}
                         {lane.points.length > 0 && (
                           <polyline 
                             points={lane.points.map(p => `${p.time * TOTAL_BAR_WIDTH},${(1 - p.value) * 80}`).join(' ')} 
                             fill="none" 
                             stroke="#ff4e00" 
                             strokeWidth={2}
                           />
                         )}

                         {/* Points */}
                         {lane.points.map((p, i) => (
                           <circle 
                             key={i} 
                             cx={p.time * TOTAL_BAR_WIDTH} 
                             cy={(1 - p.value) * 80} 
                             r={2.5} 
                             fill="#ff4e00" 
                             className="pointer-events-none"
                           />
                         ))}
                       </svg>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
