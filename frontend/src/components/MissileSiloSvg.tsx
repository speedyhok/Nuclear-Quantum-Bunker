import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { AnimationPhase } from '../types/game';

interface MissileSiloSvgProps {
  angleDeg: number;
  normalizedAngle: 0 | 90 | 180 | 270;
  phase: AnimationPhase;
  won?: boolean;
  accent: 'classical' | 'quantum';
  showCompass?: boolean;
  compassAngleDeg?: number;
  entanglementOn?: boolean;
  fastMode?: boolean;
}

export const MissileSiloSvg: React.FC<MissileSiloSvgProps> = ({
  angleDeg,
  normalizedAngle,
  phase,
  won,
  accent,
  showCompass = false,
  compassAngleDeg = 0,
  entanglementOn = true,
  fastMode = false,
}) => {
  const isOutcome = phase === 'outcome';
  const isCleanLaunch = isOutcome && won === true;
  const isCrash = isOutcome && won === false;

  const isUp = normalizedAngle === 0;
  const isDown = normalizedAngle === 180;

  const strokeAccent = isCleanLaunch
    ? '#10B981'
    : isCrash
      ? '#EF4444'
      : accent === 'classical'
        ? '#F59E0B'
        : '#22D3EE';

  const fillAccent = isCleanLaunch
    ? 'rgba(16, 185, 129, 0.2)'
    : isCrash
      ? 'rgba(239, 68, 68, 0.22)'
      : accent === 'classical'
        ? 'rgba(245, 158, 11, 0.16)'
        : 'rgba(34, 211, 238, 0.16)';

  const compassNormalized = ((compassAngleDeg % 360) + 360) % 360;
  const compassSign = compassNormalized === 0 ? '+' : compassNormalized === 180 ? '−' : '·';

  return (
    <div className="relative flex flex-col items-center justify-center">
      <motion.div
        animate={
          isCrash
            ? {
                x: [0, -6, 6, -4, 4, -2, 2, 0],
                y: [0, 2, -2, 1, -1, 0],
              }
            : { x: 0, y: 0 }
        }
        transition={{ duration: fastMode ? 0.18 : 0.4 }}
        className="relative w-32 h-32 flex items-center justify-center"
      >
        <svg viewBox="0 0 160 160" className="w-full h-full overflow-visible">
          <defs>
            <radialGradient id={`silo-halo-${accent}`} cx="50%" cy="50%" r="50%">
              <stop
                offset="0%"
                stopColor={
                  isCleanLaunch
                    ? 'rgba(16, 185, 129, 0.24)'
                    : isCrash
                      ? 'rgba(239, 68, 68, 0.28)'
                      : accent === 'classical'
                        ? 'rgba(245, 158, 11, 0.12)'
                        : 'rgba(34, 211, 238, 0.15)'
                }
              />
              <stop offset="100%" stopColor="rgba(8, 10, 8, 0)" />
            </radialGradient>
          </defs>

          {/* Subtle Halo & Precision Hairline Silo Reticle */}
          <circle cx="80" cy="80" r="72" fill={`url(#silo-halo-${accent})`} />
          <circle
            cx="80"
            cy="80"
            r="56"
            fill="rgba(8, 10, 8, 0.55)"
            stroke={
              accent === 'classical'
                ? 'rgba(245, 158, 11, 0.3)'
                : entanglementOn
                  ? 'rgba(34, 211, 238, 0.38)'
                  : 'rgba(168, 162, 158, 0.22)'
            }
            strokeWidth="1"
          />
          <circle
            cx="80"
            cy="80"
            r="41"
            fill="none"
            stroke="rgba(255, 255, 255, 0.08)"
            strokeWidth="0.75"
          />

          {/* Minimal Cardinal Ticks (Top UP / Bottom DOWN) */}
          <line x1="80" y1="20" x2="80" y2="27" stroke="#10B981" strokeWidth="1.5" opacity="0.75" />
          <line x1="80" y1="133" x2="80" y2="140" stroke="#EF4444" strokeWidth="1.5" opacity="0.65" />

          {/* Clean Expanding Shockwave Ring on Silo Crash */}
          <AnimatePresence>
            {isCrash && (
              <motion.circle
                cx="80"
                cy="80"
                r="24"
                fill="rgba(239, 68, 68, 0.14)"
                stroke="#EF4444"
                strokeWidth="1.5"
                initial={{ r: 22, opacity: 0.95 }}
                animate={{ r: 64, opacity: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: fastMode ? 0.16 : 0.55, ease: 'easeOut' }}
              />
            )}
          </AnimatePresence>

          {/* Sleek Stealth Interceptor Vector Silhouette */}
          <motion.g
            initial={false}
            animate={{
              rotate: angleDeg,
              y: isCleanLaunch ? -46 : 0,
              opacity: isCleanLaunch ? [1, 1, 0.15] : 1,
            }}
            transition={{
              rotate: {
                type: 'spring',
                stiffness: fastMode ? 320 : 150,
                damping: fastMode ? 24 : 17,
              },
              y: { duration: fastMode ? 0.18 : 0.62, ease: 'easeIn' },
              opacity: { duration: fastMode ? 0.18 : 0.62 },
            }}
            style={{ originX: '80px', originY: '80px' }}
          >
            {/* Slender afterburner jet on clean launch */}
            {isCleanLaunch && (
              <motion.path
                d="M 77.5 114 L 80 144 L 82.5 114 Z"
                fill="#10B981"
                animate={{ scaleY: [0.85, 1.3, 0.95], opacity: [0.75, 1, 0.85] }}
                transition={{ repeat: Infinity, duration: 0.16 }}
                style={{ originX: '80px', originY: '114px' }}
              />
            )}

            {/* Sleek Delta Interceptor Body */}
            <path
              d="M 80 30 L 84.5 52 L 84.5 92 L 97 109 L 84.5 105 L 83 113 L 77 113 L 75.5 105 L 63 109 L 75.5 92 L 75.5 52 Z"
              fill={fillAccent}
              stroke={strokeAccent}
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            {/* Fine Center Spine */}
            <line
              x1="80"
              y1="34"
              x2="80"
              y2="111"
              stroke={strokeAccent}
              strokeWidth="0.9"
              opacity="0.7"
            />
            {/* Nose Tip Highlight */}
            <circle cx="80" cy="34" r="1.4" fill={strokeAccent} />
          </motion.g>
        </svg>

        {/* Minimalist Shared Quantum Compass Reticle */}
        {showCompass && (
          <div
            title="Shared Quantum Compass (GHZ Phase)"
            className={`absolute -right-7 top-0 flex flex-col items-center transition-opacity ${
              entanglementOn ? 'opacity-100' : 'opacity-35'
            }`}
          >
            <svg viewBox="0 0 32 32" className="w-7 h-7">
              <circle
                cx="16"
                cy="16"
                r="13"
                fill="rgba(8, 10, 8, 0.72)"
                stroke={entanglementOn ? 'rgba(34, 211, 238, 0.6)' : 'rgba(120, 113, 108, 0.4)'}
                strokeWidth="1"
              />
              <motion.g
                animate={{ rotate: entanglementOn ? compassAngleDeg : 0 }}
                transition={{ type: 'spring', stiffness: 180, damping: 16 }}
                style={{ originX: '16px', originY: '16px' }}
              >
                <polygon
                  points="16,5 18.5,16 13.5,16"
                  fill={entanglementOn ? '#22D3EE' : '#78716C'}
                />
                <polygon points="16,27 18.5,16 13.5,16" fill="#8B5CF6" opacity="0.6" />
                <circle cx="16" cy="16" r="1.5" fill="#F5F5F4" />
              </motion.g>
            </svg>
            <span className="text-[9px] font-mono font-semibold text-cyan-300 leading-none mt-0.5">
              {entanglementOn ? compassSign : '—'}
            </span>
          </div>
        )}
      </motion.div>

      {/* Clean Minimal Angle Readout */}
      <div
        className={`mt-1 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-mono font-semibold backdrop-blur-sm ${
          isUp
            ? 'border-emerald-500/40 bg-emerald-950/45 text-emerald-300'
            : isDown
              ? 'border-rose-500/40 bg-rose-950/45 text-rose-300'
              : 'border-amber-500/40 bg-amber-950/45 text-amber-300'
        }`}
      >
        <span
          className={`h-1.5 w-1.5 rounded-full ${
            isUp ? 'bg-emerald-400' : isDown ? 'bg-rose-400' : 'bg-amber-400'
          }`}
        />
        {isUp ? '0° UP' : isDown ? '180° DOWN' : `${normalizedAngle}°`}
      </div>
    </div>
  );
};
