import React, { useMemo, useState } from 'react';
import { RotateCcw, Sliders } from 'lucide-react';

type ExplorerMode = 'quadratic' | 'trig';

export const MathVisualizerWidget: React.FC = () => {
  const [mode, setMode] = useState<ExplorerMode>('quadratic');
  const [a, setA] = useState<number>(1);
  const [b, setB] = useState<number>(-2);
  const [c, setC] = useState<number>(-3);

  const [amp, setAmp] = useState<number>(2);
  const [freq, setFreq] = useState<number>(1.5);
  const [phase, setPhase] = useState<number>(0);

  const width = 460;
  const height = 240;
  const xMin = -6;
  const xMax = 6;
  const yMin = -6;
  const yMax = 6;

  const toSvgX = (x: number) => ((x - xMin) / (xMax - xMin)) * width;
  const toSvgY = (y: number) => height - ((y - yMin) / (yMax - yMin)) * height;

  const pathD = useMemo(() => {
    const steps = 120;
    let d = '';
    for (let i = 0; i <= steps; i++) {
      const x = xMin + (i / steps) * (xMax - xMin);
      const y =
        mode === 'quadratic'
          ? a * x * x + b * x + c
          : amp * Math.sin(freq * x + phase);
      const sx = toSvgX(x);
      const sy = toSvgY(Math.max(yMin - 2, Math.min(yMax + 2, y)));
      d += i === 0 ? `M ${sx.toFixed(1)} ${sy.toFixed(1)}` : ` L ${sx.toFixed(1)} ${sy.toFixed(1)}`;
    }
    return d;
  }, [mode, a, b, c, amp, freq, phase]);

  const quadMetrics = useMemo(() => {
    if (Math.abs(a) < 0.05) {
      return {
        discriminant: 'Linear',
        vertex: 'None',
        rootsText: b !== 0 ? `x = ${(-c / b).toFixed(2)}` : 'No x-intercept',
      };
    }
    const D = b * b - 4 * a * c;
    const vx = -b / (2 * a);
    const vy = a * vx * vx + b * vx + c;
    let rootsText = 'Complex roots (D < 0)';
    if (D > 0.0001) {
      const r1 = (-b - Math.sqrt(D)) / (2 * a);
      const r2 = (-b + Math.sqrt(D)) / (2 * a);
      rootsText = `x = ${r1.toFixed(2)}, ${r2.toFixed(2)}`;
    } else if (Math.abs(D) <= 0.0001) {
      rootsText = `x = ${vx.toFixed(2)} (Equal)`;
    }
    return {
      discriminant: D.toFixed(2),
      vertex: `(${vx.toFixed(2)}, ${vy.toFixed(2)})`,
      rootsText,
    };
  }, [a, b, c]);

  const resetValues = () => {
    if (mode === 'quadratic') {
      setA(1);
      setB(-2);
      setC(-3);
    } else {
      setAmp(2);
      setFreq(1.5);
      setPhase(0);
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 flex flex-col justify-between gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold font-display text-slate-900 dark:text-slate-100">
            Interactive Function Plotter
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono tabular-nums">
            {mode === 'quadratic'
              ? `f(x) = ${a.toFixed(1)}x² ${b >= 0 ? '+' : '-'} ${Math.abs(b).toFixed(1)}x ${c >= 0 ? '+' : '-'} ${Math.abs(c).toFixed(1)}`
              : `f(x) = ${amp.toFixed(1)}·sin(${freq.toFixed(1)}x ${phase >= 0 ? '+' : '-'} ${Math.abs(phase).toFixed(1)})`}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
            <button
              type="button"
              onClick={() => setMode('quadratic')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                mode === 'quadratic'
                  ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Quadratic
            </button>
            <button
              type="button"
              onClick={() => setMode('trig')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                mode === 'trig'
                  ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Sine Wave
            </button>
          </div>
          <button
            type="button"
            onClick={resetValues}
            aria-label="Reset function parameters"
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-48 block" role="img" aria-label="Interactive coordinate plane graph">
          {[-4, -2, 0, 2, 4].map((g) => (
            <React.Fragment key={g}>
              <line
                x1={toSvgX(g)}
                y1={0}
                x2={toSvgX(g)}
                y2={height}
                stroke="currentColor"
                className={g === 0 ? 'text-slate-400 dark:text-slate-600' : 'text-slate-200 dark:text-slate-800/80'}
                strokeWidth={g === 0 ? 1.5 : 1}
              />
              <line
                x1={0}
                y1={toSvgY(g)}
                x2={width}
                y2={toSvgY(g)}
                stroke="currentColor"
                className={g === 0 ? 'text-slate-400 dark:text-slate-600' : 'text-slate-200 dark:text-slate-800/80'}
                strokeWidth={g === 0 ? 1.5 : 1}
              />
            </React.Fragment>
          ))}
          <path
            d={pathD}
            fill="none"
            stroke={mode === 'quadratic' ? '#2563EB' : '#F97316'}
            strokeWidth={3}
            strokeLinecap="round"
          />
        </svg>
      </div>

      {mode === 'quadratic' ? (
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              <span className="flex justify-between mb-1 tabular-nums">
                <span>Coeff a</span>
                <span className="font-mono text-slate-900 dark:text-white">{a.toFixed(1)}</span>
              </span>
              <input
                type="range"
                min={-3}
                max={3}
                step={0.5}
                value={a}
                onChange={(e) => setA(Number(e.target.value))}
                className="w-full accent-blue-600 cursor-pointer"
              />
            </label>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              <span className="flex justify-between mb-1 tabular-nums">
                <span>Coeff b</span>
                <span className="font-mono text-slate-900 dark:text-white">{b.toFixed(1)}</span>
              </span>
              <input
                type="range"
                min={-6}
                max={6}
                step={0.5}
                value={b}
                onChange={(e) => setB(Number(e.target.value))}
                className="w-full accent-blue-600 cursor-pointer"
              />
            </label>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              <span className="flex justify-between mb-1 tabular-nums">
                <span>Constant c</span>
                <span className="font-mono text-slate-900 dark:text-white">{c.toFixed(1)}</span>
              </span>
              <input
                type="range"
                min={-5}
                max={5}
                step={0.5}
                value={c}
                onChange={(e) => setC(Number(e.target.value))}
                className="w-full accent-blue-600 cursor-pointer"
              />
            </label>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-400 pt-1 border-t border-slate-100 dark:border-slate-800 tabular-nums">
            <span>D = {quadMetrics.discriminant}</span>
            <span aria-hidden="true">·</span>
            <span>Vertex: {quadMetrics.vertex}</span>
            <span aria-hidden="true">·</span>
            <span className="font-medium text-blue-600 dark:text-blue-400">{quadMetrics.rootsText}</span>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              <span className="flex justify-between mb-1 tabular-nums">
                <span>Amplitude</span>
                <span className="font-mono text-slate-900 dark:text-white">{amp.toFixed(1)}</span>
              </span>
              <input
                type="range"
                min={0.5}
                max={5}
                step={0.5}
                value={amp}
                onChange={(e) => setAmp(Number(e.target.value))}
                className="w-full accent-orange-500 cursor-pointer"
              />
            </label>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              <span className="flex justify-between mb-1 tabular-nums">
                <span>Frequency</span>
                <span className="font-mono text-slate-900 dark:text-white">{freq.toFixed(1)}</span>
              </span>
              <input
                type="range"
                min={0.5}
                max={4}
                step={0.5}
                value={freq}
                onChange={(e) => setFreq(Number(e.target.value))}
                className="w-full accent-orange-500 cursor-pointer"
              />
            </label>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              <span className="flex justify-between mb-1 tabular-nums">
                <span>Phase Shift</span>
                <span className="font-mono text-slate-900 dark:text-white">{phase.toFixed(1)} rad</span>
              </span>
              <input
                type="range"
                min={-3}
                max={3}
                step={0.5}
                value={phase}
                onChange={(e) => setPhase(Number(e.target.value))}
                className="w-full accent-orange-500 cursor-pointer"
              />
            </label>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 pt-1 border-t border-slate-100 dark:border-slate-800 tabular-nums">
            <Sliders className="w-3.5 h-3.5 text-orange-500 shrink-0" />
            <span>Period T = {(2 * Math.PI / freq).toFixed(2)} rad</span>
            <span aria-hidden="true">·</span>
            <span>Range: [{(-amp).toFixed(1)}, {amp.toFixed(1)}]</span>
          </div>
        </div>
      )}
    </div>
  );
};
