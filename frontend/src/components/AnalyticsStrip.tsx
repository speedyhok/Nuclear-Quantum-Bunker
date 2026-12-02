import React from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3 } from 'lucide-react';
import type { RoundHistoryPoint } from '../types/game';
import { CLASSICAL_CEILING_PCT } from '../utils/gameLogic';

interface AnalyticsStripProps {
  totalRounds: number;
  classicalWins: number;
  quantumWins: number;
  history: RoundHistoryPoint[];
}

export const AnalyticsStrip: React.FC<AnalyticsStripProps> = ({
  totalRounds,
  classicalWins,
  quantumWins,
  history,
}) => {
  const classicalPct = totalRounds > 0 ? (classicalWins / totalRounds) * 100 : 0;
  const quantumPct = totalRounds > 0 ? (quantumWins / totalRounds) * 100 : 0;

  return (
    <section className="tactical-panel rounded-2xl p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <BarChart3 className="w-4 h-4 text-amber-400" />
          <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-stone-200">
            Combat Telemetry • {totalRounds} Attacks
          </h3>
        </div>
        <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-rose-400">
          <span className="inline-block w-3 border-t-2 border-dashed border-rose-500" />
          53.1% Classical Ceiling
        </span>
      </div>

      {/* Side-by-side Win Rate Progress Bars */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <div className="rounded-xl border border-stone-800/80 bg-stone-950/45 p-3 space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-amber-300">CLASSICAL</span>
            <span className="font-mono font-bold text-amber-200">
              {classicalPct.toFixed(1)}% ({classicalWins}/{totalRounds})
            </span>
          </div>
          <div className="relative h-4 rounded-full bg-stone-900/70 border border-stone-800 overflow-hidden">
            <div
              style={{ width: `${Math.min(100, classicalPct)}%` }}
              className="h-full bg-gradient-to-r from-amber-600 to-amber-400 transition-all duration-300"
            />
            <div
              style={{ left: `${CLASSICAL_CEILING_PCT}%` }}
              title="Optimal Classical Ceiling: 53.125%"
              className="absolute inset-y-0 w-0 border-l-2 border-dashed border-rose-500 z-10"
            />
          </div>
        </div>

        <div className="rounded-xl border border-stone-800/80 bg-stone-950/45 p-3 space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-cyan-300">IBM QUANTUM</span>
            <span className="font-mono font-bold text-cyan-200">
              {quantumPct.toFixed(1)}% ({quantumWins}/{totalRounds})
            </span>
          </div>
          <div className="relative h-4 rounded-full bg-stone-900/70 border border-stone-800 overflow-hidden">
            <div
              style={{ width: `${Math.min(100, quantumPct)}%` }}
              className="h-full bg-gradient-to-r from-cyan-500 to-violet-500 transition-all duration-300"
            />
            <div
              style={{ left: `${CLASSICAL_CEILING_PCT}%` }}
              title="Optimal Classical Ceiling: 53.125%"
              className="absolute inset-y-0 w-0 border-l-2 border-dashed border-rose-500 z-10"
            />
          </div>
        </div>
      </div>

      {/* Live Recharts Line Chart */}
      <div className="rounded-xl border border-stone-800/70 bg-stone-950/40 p-2.5">
        <div className="h-44 w-full">
          {history.length === 0 ? (
            <div className="h-full flex items-center justify-center text-xs font-mono text-stone-500">
              Launch 1st Attack or 50 Attacks to chart live win rates.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={history} margin={{ top: 8, right: 16, left: -8, bottom: 2 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(168, 162, 158, 0.1)" />
                <XAxis
                  dataKey="round"
                  stroke="#78716C"
                  tick={{ fill: '#A8A29E', fontSize: 11 }}
                />
                <YAxis
                  domain={[0, 100]}
                  stroke="#78716C"
                  tick={{ fill: '#A8A29E', fontSize: 11 }}
                  tickFormatter={(v) => `${v}%`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#11140F',
                    borderColor: '#292524',
                    borderRadius: '0.65rem',
                    fontSize: '12px',
                  }}
                  formatter={(value: number, name: string) => [`${value.toFixed(1)}%`, name]}
                  labelFormatter={(label) => `Round ${label}`}
                />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <ReferenceLine
                  y={CLASSICAL_CEILING_PCT}
                  stroke="#EF4444"
                  strokeDasharray="6 4"
                  strokeWidth={2}
                />
                <Line
                  type="monotone"
                  dataKey="classicalRate"
                  name="Classical Win %"
                  stroke="#F59E0B"
                  strokeWidth={2.5}
                  dot={false}
                  isAnimationActive={false}
                />
                <Line
                  type="monotone"
                  dataKey="quantumRate"
                  name="IBM Quantum Win %"
                  stroke="#06B6D4"
                  strokeWidth={2.5}
                  dot={false}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </section>
  );
};
