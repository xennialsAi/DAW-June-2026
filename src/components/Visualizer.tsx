/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useRef, useEffect, useState } from 'react';
import { getAnalyserData } from '../audioEngine';
import { Activity, Radio } from 'lucide-react';

export default function Visualizer() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [mode, setMode] = useState<'freq' | 'time'>('freq');

  useEffect(() => {
    let animationFrameId: number;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Sizing handling
    const resizeCanvas = () => {
      const rect = canvas.parentElement?.getBoundingClientRect();
      canvas.width = (rect?.width || 500) * window.devicePixelRatio;
      canvas.height = (rect?.height || 180) * window.devicePixelRatio;
      ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    // Render loop
    const render = () => {
      const displayWidth = canvas.width / window.devicePixelRatio;
      const displayHeight = canvas.height / window.devicePixelRatio;

      // Fetch data
      const { frequencyData, timeData } = getAnalyserData();

      // Clear with dark tech background
      ctx.fillStyle = '#0b0c0e'; // Immersive black
      ctx.fillRect(0, 0, displayWidth, displayHeight);

      // Draw subtle grid lines mimicking hardware monitors
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)'; // subtle grid lines
      ctx.lineWidth = 1;
      
      // Horizontal grid
      const gridRows = 6;
      for (let i = 1; i < gridRows; i++) {
        const y = (displayHeight / gridRows) * i;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(displayWidth, y);
        ctx.stroke();
      }
      
      // Vertical grid
      const gridCols = 10;
      for (let i = 1; i < gridCols; i++) {
        const x = (displayWidth / gridCols) * i;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, displayHeight);
        ctx.stroke();
      }

      if (mode === 'freq') {
        // Draw frequency spectrum bars with neon gradient
        const barWidth = (displayWidth / frequencyData.length) * 1.8;
        let x = 0;

        for (let i = 0; i < frequencyData.length; i++) {
          const value = frequencyData[i];
          const percent = value / 255;
          const barHeight = percent * displayHeight * 0.95; // slight padding top

          // Soundwave amber/green/orange gradient
          const gradient = ctx.createLinearGradient(0, displayHeight, 0, displayHeight - barHeight);
          gradient.addColorStop(0, '#00ff88'); // neon-green
          gradient.addColorStop(0.6, '#00d4ff'); // neon-cyan
          gradient.addColorStop(1, '#ff4e00'); // orange-red peak

          ctx.fillStyle = gradient;
          ctx.fillRect(x, displayHeight - barHeight, barWidth - 1, barHeight);

          x += barWidth;
          if (x >= displayWidth) break;
        }
      } else {
        // Draw time-domain oscilloscope waveform
        ctx.beginPath();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#00d4ff'; // neon cyan (glowing waveform)
        ctx.shadowBlur = 4;
        ctx.shadowColor = '#00d4ff';

        const sliceWidth = displayWidth / timeData.length;
        let x = 0;

        for (let i = 0; i < timeData.length; i++) {
          const v = timeData[i] / 128.0;
          const y = (v * displayHeight) / 2;

          if (i === 0) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }

          x += sliceWidth;
        }

        ctx.lineTo(displayWidth, displayHeight / 2);
        ctx.stroke();
        ctx.shadowBlur = 0; // reset
      }

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', resizeCanvas);
    };
  }, [mode]);

  return (
    <div id="visualizer-container" className="flex flex-col flex-1 min-w-[320px] bg-[#0b0c0e] p-3 rounded-lg border border-[#2a2a2a] shadow-xl overflow-hidden">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center space-x-2">
          <Activity className="w-4 h-4 text-[#00ff88]" />
          <span className="text-xs font-mono font-medium text-slate-300">MASTER OUTPUT ANALYSER</span>
        </div>
        
        <div className="flex rounded-md bg-[#151619] border border-[#2a2a2a] p-0.5" id="view-mode-tabs">
          <button
            id="view-mode-freq"
            onClick={() => setMode('freq')}
            className={`px-3 py-1 text-[10px] font-mono rounded font-medium transition-colors cursor-pointer ${
              mode === 'freq' ? 'bg-[#00ff88] text-black shadow' : 'text-slate-500 hover:text-slate-300'
            }`}
          >
            SPECTRUM
          </button>
          <button
            id="view-mode-time"
            onClick={() => setMode('time')}
            className={`px-3 py-1 text-[10px] font-mono rounded font-medium transition-colors cursor-pointer ${
              mode === 'time' ? 'bg-[#00d4ff] text-black shadow' : 'text-slate-500 hover:text-slate-300'
            }`}
          >
            WAVEFORM
          </button>
        </div>
      </div>

      <div className="relative flex-1 bg-black rounded border border-[#2a2a2a] h-[100px] overflow-hidden">
        <canvas ref={canvasRef} className="w-full h-full block" />
        <div className="absolute bottom-1 right-2 pointer-events-none text-[8px] font-mono text-[#555] flex space-x-2">
          <span>{mode === 'freq' ? 'FFT: 512 bins' : 'OSR: Realtime'}</span>
          <span>44.1kHz</span>
        </div>
      </div>
    </div>
  );
}
