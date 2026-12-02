import React from 'react';
import { motion } from 'framer-motion';
import type { AnimationPhase } from '../types/game';
import { MissileSiloSvg } from './MissileSiloSvg';

interface BunkerRingArenaProps {
  mode: 'classical' | 'quantum';
  attackMask: string;
  responseMask?: string;
  phase: AnimationPhase;
  missileAngleDeg: number;
  normalizedAngle: 0 | 90 | 180 | 270;
  won?: boolean;
  playbook?: number[];
  entanglementOn?: boolean;
  noiseGlitch?: boolean;
  customSelectable?: boolean;
  onToggleBunker?: (index: number) => void;
  fastMode?: boolean;
  compassAngleDeg?: number;
}

const BUNKER_COORDS = Array.from({ length: 10 }, (_, idx) => {
  const angleRad = ((-90 + idx * 36) * Math.PI) / 180;
  return {
    idx,
    cx: 50 + 39 * Math.cos(angleRad),
    cy: 50 + 39 * Math.sin(angleRad),
  };
});

export const BunkerRingArena: React.FC<BunkerRingArenaProps> = ({
  mode,
  attackMask,
  responseMask = '0000000000',
  phase,
  missileAngleDeg,
  normalizedAngle,
  won,
  playbook,
  entanglementOn = true,
  customSelectable = false,
  onToggleBunker,
  fastMode = false,
  compassAngleDeg = 0,
}) => {
  const isQuantum = mode === 'quantum';
  const showHits = phase !== 'idle' || customSelectable;
  const showDecisions = phase === 'decide' || phase === 'flip' || phase === 'outcome';
  const playbookSet = new Set(playbook ?? []);

  return (
    <div className="relative w-full aspect-square max-w-[335px] mx-auto select-none">
      {/* SVG Layer: Clean Hairline Ring & Strike/Flip Beams */}
      <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full pointer-events-none">
        {isQuantum ? (
          <>
            <circle
              cx="50"
              cy="50"
              r="39"
              fill="none"
              stroke={entanglementOn ? 'rgba(34, 211, 238, 0.28)' : 'rgba(168, 162, 158, 0.16)'}
              strokeWidth={entanglementOn ? '0.85' : '0.6'}
              strokeDasharray={entanglementOn ? undefined : '2 2.5'}
            />
            {entanglementOn && (
              <motion.circle
                cx="50"
                cy="50"
                r="39"
                fill="none"
                stroke="url(#quantumRingGrad)"
                strokeWidth="1.25"
                strokeDasharray="8 16"
                animate={{ strokeDashoffset: [0, -48] }}
                transition={{ repeat: Infinity, duration: 4.5, ease: 'linear' }}
              />
            )}
            {entanglementOn && phase === 'decide' && (
              <motion.circle
                cx="50"
                cy="50"
                r="16"
                fill="none"
                stroke="#22D3EE"
                strokeWidth="1.1"
                initial={{ r: 15, opacity: 0.9 }}
                animate={{ r: 42, opacity: 0 }}
                transition={{ duration: fastMode ? 0.2 : 0.85, ease: 'easeOut' }}
              />
            )}
            <defs>
              <linearGradient id="quantumRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#22D3EE" />
                <stop offset="50%" stopColor="#8B5CF6" />
                <stop offset="100%" stopColor="#22D3EE" />
              </linearGradient>
            </defs>
          </>
        ) : (
          <circle
            cx="50"
            cy="50"
            r="39"
            fill="none"
            stroke="rgba(245, 158, 11, 0.15)"
            strokeWidth="0.6"
            strokeDasharray="2 3"
          />
        )}

        {/* Ultra-faint radial vectors; light up cleanly only on Strike or Flip */}
        {BUNKER_COORDS.map(({ idx, cx, cy }) => {
          const isHit = attackMask[idx] === '1';
          const isFlip = showDecisions && responseMask[idx] === '1';
          return (
            <g key={idx}>
              <line
                x1={cx}
                y1={cy}
                x2="50"
                y2="50"
                stroke={
                  isFlip
                    ? isQuantum
                      ? 'rgba(34, 211, 238, 0.5)'
                      : 'rgba(245, 158, 11, 0.5)'
                    : 'rgba(255, 255, 255, 0.05)'
                }
                strokeWidth={isFlip ? '0.65' : '0.3'}
              />
              {showHits && isHit && phase === 'strike' && (
                <motion.line
                  x1="50"
                  y1="50"
                  x2={cx}
                  y2={cy}
                  stroke="#EF4444"
                  strokeWidth="1"
                  strokeDasharray="60"
                  initial={{ strokeDashoffset: 60, opacity: 0.95 }}
                  animate={{ strokeDashoffset: 0, opacity: [0.95, 0.35] }}
                  transition={{ duration: fastMode ? 0.15 : 0.45 }}
                />
              )}
            </g>
          );
        })}
      </svg>

      {/* Center Missile Silo */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
        <MissileSiloSvg
          angleDeg={missileAngleDeg}
          normalizedAngle={normalizedAngle}
          phase={phase}
          won={won}
          accent={mode}
          showCompass={isQuantum}
          compassAngleDeg={compassAngleDeg}
          entanglementOn={entanglementOn}
          fastMode={fastMode}
        />
      </div>

      {/* 10 Sleek Circular Bunker Nodes */}
      {BUNKER_COORDS.map(({ idx, cx, cy }) => {
        const isHit = attackMask[idx] === '1';
        const isFlip = showDecisions && responseMask[idx] === '1';
        const inPlaybook = !isQuantum && playbookSet.has(idx);

        return (
          <div
            key={idx}
            style={{
              left: `${cx}%`,
              top: `${cy}%`,
              transform: 'translate(-50%, -50%)',
            }}
            className="absolute z-10 flex flex-col items-center"
          >
            <motion.button
              type="button"
              disabled={!customSelectable}
              onClick={() => customSelectable && onToggleBunker?.(idx)}
              whileHover={customSelectable ? { scale: 1.14 } : undefined}
              whileTap={customSelectable ? { scale: 0.94 } : undefined}
              animate={
                showHits && isHit && phase === 'strike'
                  ? { scale: [1, 1.16, 1] }
                  : { scale: 1 }
              }
              transition={{ duration: fastMode ? 0.15 : 0.35 }}
              title={`Bunker ${idx + 1}${inPlaybook ? ' (Flip on hit)' : ''}`}
              className={`relative w-8 h-8 rounded-full border backdrop-blur-sm flex items-center justify-center transition-all ${
                customSelectable ? 'cursor-pointer' : 'cursor-default'
              } ${
                showHits && isHit
                  ? 'border-rose-500 bg-rose-950/75 text-rose-100 shadow-[0_0_14px_rgba(239,68,68,0.5)]'
                  : inPlaybook
                    ? 'border-amber-400/70 bg-amber-950/40 text-amber-100 ring-1 ring-amber-400/30'
                    : isQuantum && entanglementOn
                      ? 'border-cyan-400/40 bg-stone-950/65 text-stone-200'
                      : 'border-stone-600/60 bg-stone-950/65 text-stone-300'
              }`}
            >
              <span className="text-[10px] font-mono font-semibold leading-none">
                {idx + 1}
              </span>
            </motion.button>

            {/* Only display crisp FLIP badge when bunker flips (keeps ring clean) */}
            {showDecisions && isFlip && (
              <motion.span
                initial={{ opacity: 0, scale: 0.75 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: fastMode ? 0.1 : 0.2 }}
                className={`mt-1 px-1.5 py-0.5 rounded-full text-[8px] font-mono font-bold border leading-none ${
                  isQuantum
                    ? 'border-cyan-400/70 bg-cyan-950/80 text-cyan-200'
                    : 'border-amber-400/70 bg-amber-950/80 text-amber-200'
                }`}
              >
                FLIP
              </motion.span>
            )}
          </div>
        );
      })}
    </div>
  );
};
