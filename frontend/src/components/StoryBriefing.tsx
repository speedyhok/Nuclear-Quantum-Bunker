import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronUp,
  Crosshair,
  Flame,
  HelpCircle,
  Radio,
  RotateCw,
  ShieldAlert,
  Sparkles,
  Zap,
} from 'lucide-react';
import { MissileSiloSvg } from './MissileSiloSvg';

interface StoryBriefingProps {
  onEnterArena: () => void;
}

const STEP_BACKGROUNDS: Record<1 | 2 | 3, string> = {
  1: '/images/briefing-step1.jpg',
  2: '/images/briefing-step2.jpg',
  3: '/images/briefing-step3.jpg',
};

const RING_COORDS = Array.from({ length: 10 }, (_, idx) => {
  const rad = ((-90 + idx * 36) * Math.PI) / 180;
  return {
    idx,
    cx: 50 + 39 * Math.cos(rad),
    cy: 50 + 39 * Math.sin(rad),
  };
});

export const StoryBriefing: React.FC<StoryBriefingProps> = ({ onEnterArena }) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [selectedHits, setSelectedHits] = useState<number[]>([0, 5]);
  const [selectedFlips, setSelectedFlips] = useState<number[]>([]);
  const [stage2Mode, setStage2Mode] = useState<'hits' | 'flips'>('hits');
  const [showProof, setShowProof] = useState(false);

  const toggleBunker = (idx: number) => {
    if (stage2Mode === 'hits') {
      setSelectedHits((prev) =>
        prev.includes(idx) ? prev.filter((item) => item !== idx) : [...prev, idx]
      );
    } else {
      setSelectedFlips((prev) =>
        prev.includes(idx) ? prev.filter((item) => item !== idx) : [...prev, idx]
      );
    }
  };

  const applyPresetHits = (count: number) => {
    setSelectedHits(Array.from({ length: count }, (_, i) => i));
  };

  const applyPresetFlips = (count: number) => {
    setSelectedFlips(Array.from({ length: count }, (_, i) => i));
  };

  const hitCount = selectedHits.length;
  const flipCount = selectedFlips.length;
  const rawAngle = hitCount * 90 + flipCount * 180;
  const normalizedAngle = (rawAngle % 360) as 0 | 90 | 180 | 270;
  const isEven = hitCount % 2 === 0;
  const stage2Won = isEven && normalizedAngle === 0;

  const statusText = !isEven
    ? `${hitCount} hit${hitCount > 1 ? 's' : ''} — pick 1 more hit for an EVEN number`
    : stage2Won
      ? `${rawAngle}° (${normalizedAngle}° UP) → CLEAN LAUNCH!`
      : `${rawAngle}° (${normalizedAngle}° DOWN) → SILO CRASH!`;

  return (
    <div className="relative min-h-screen flex flex-col justify-between overflow-hidden">
      {/* Dynamic Stage Warzone Background Photo */}
      <div className="pointer-events-none fixed inset-0 z-0">
        <AnimatePresence mode="sync">
          <motion.img
            key={step}
            src={STEP_BACKGROUNDS[step]}
            alt={`Battlefield briefing stage ${step}`}
            initial={{ opacity: 0, scale: 1.04 }}
            animate={{ opacity: 0.85, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.65, ease: 'easeOut' }}
            className="absolute inset-0 h-full w-full object-cover object-center"
          />
        </AnimatePresence>
        <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-black/15 to-black/50" />
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(163,177,138,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(163,177,138,0.12) 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />
      </div>

      <div className="relative z-10 w-full max-w-6xl mx-auto px-4 py-6 sm:px-8 flex-1 flex flex-col justify-between">
        {/* Top Briefing Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg border border-amber-500/45 bg-amber-500/15 backdrop-blur-sm flex items-center justify-center">
              <Crosshair className="w-5 h-5 text-amber-400" />
            </div>
            <h1 className="text-lg sm:text-2xl font-extrabold text-white tracking-tight drop-shadow">
              Quantum Computer in Warzone
            </h1>
          </div>

          <button
            type="button"
            onClick={onEnterArena}
            className="inline-flex items-center gap-2 rounded-lg border border-stone-700 bg-stone-950/75 px-4 py-2 text-sm font-medium text-stone-200 hover:border-amber-400/60 hover:text-amber-200 transition-colors backdrop-blur-sm"
          >
            Skip to Battle Arena
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* Clean Step Tabs */}
        <div className="mt-5 flex items-center justify-center gap-2">
          {[
            { id: 1 as const, label: '1. The Rules' },
            { id: 2 as const, label: '2. Try Enemy Strikes' },
            { id: 3 as const, label: '3. Why Classical Fails' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setStep(item.id)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-mono transition-all border backdrop-blur-sm ${
                step === item.id
                  ? 'border-amber-400/80 bg-amber-500/20 text-amber-200 shadow-[0_0_16px_rgba(245,158,11,0.2)]'
                  : 'border-stone-800 bg-stone-950/65 text-stone-400 hover:text-stone-200'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Main Briefing Stage */}
        <motion.div
          key={step}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28 }}
          className="my-6 tactical-panel rounded-2xl p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
        >
          {/* Left Schematic */}
          <div className="lg:col-span-5 flex flex-col items-center">
            <div className="relative w-full aspect-square max-w-[310px]">
              <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full pointer-events-none">
                <circle
                  cx="50"
                  cy="50"
                  r="39"
                  fill="none"
                  stroke="rgba(168, 162, 158, 0.22)"
                  strokeWidth="0.7"
                  strokeDasharray="2 2.5"
                />

                {RING_COORDS.map(({ idx, cx, cy }) => {
                  const activeHit = step === 2 && selectedHits.includes(idx);
                  const activeFlip = step === 2 && selectedFlips.includes(idx);
                  return (
                    <g key={idx}>
                      <line
                        x1={cx}
                        y1={cy}
                        x2="50"
                        y2="50"
                        stroke={
                          activeFlip
                            ? 'rgba(245, 158, 11, 0.65)'
                            : activeHit
                              ? 'rgba(239, 68, 68, 0.7)'
                              : 'rgba(255, 255, 255, 0.08)'
                        }
                        strokeWidth={activeHit || activeFlip ? '1.1' : '0.35'}
                      />
                      {activeHit && (
                        <motion.line
                          x1="50"
                          y1="50"
                          x2={cx}
                          y2={cy}
                          stroke="#EF4444"
                          strokeWidth="1.4"
                          strokeDasharray="60"
                          initial={{ strokeDashoffset: 60, opacity: 1 }}
                          animate={{ strokeDashoffset: 0, opacity: [1, 0.45, 0.9] }}
                          transition={{ duration: 0.45 }}
                        />
                      )}
                    </g>
                  );
                })}
              </svg>

              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <MissileSiloSvg
                  angleDeg={step === 2 ? rawAngle : 0}
                  normalizedAngle={step === 2 ? normalizedAngle : 0}
                  phase={
                    step === 2
                      ? flipCount > 0
                        ? 'flip'
                        : hitCount > 0
                          ? 'strike'
                          : 'idle'
                      : 'idle'
                  }
                  accent="classical"
                />
              </div>

              {RING_COORDS.map(({ idx, cx, cy }) => {
                const isHit = step === 2 && selectedHits.includes(idx);
                const isFlip = step === 2 && selectedFlips.includes(idx);
                const isTrapExample = step === 3 && idx === 0;
                const clickable = step === 2;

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
                    <button
                      type="button"
                      disabled={!clickable}
                      onClick={() => clickable && toggleBunker(idx)}
                      className={`w-8 h-8 rounded-full border backdrop-blur-sm flex items-center justify-center transition-all ${
                        clickable ? 'cursor-pointer hover:scale-110' : 'cursor-default'
                      } ${
                        isHit || isTrapExample
                          ? 'border-rose-500 bg-rose-950/75 text-rose-100 shadow-[0_0_16px_rgba(239,68,68,0.55)]'
                          : isFlip
                            ? 'border-amber-400 bg-amber-950/70 text-amber-100 shadow-[0_0_12px_rgba(245,158,11,0.45)]'
                            : 'border-stone-600/70 bg-stone-950/65 text-stone-200'
                      }`}
                    >
                      <span className="text-[10px] font-mono font-semibold">{idx + 1}</span>
                    </button>
                    {isFlip && (
                      <span className="mt-1 px-1.5 py-0.5 rounded-full text-[8px] font-mono font-bold border border-amber-400/70 bg-amber-950/85 text-amber-200 leading-none">
                        FLIP
                      </span>
                    )}
                  </div>
                );
              })}

              {step === 1 && (
                <motion.div
                  animate={{ opacity: [0.65, 1, 0.65] }}
                  transition={{ repeat: Infinity, duration: 2 }}
                  className="absolute -bottom-2 left-1/2 -translate-x-1/2 inline-flex items-center gap-1.5 rounded-full border border-rose-500/40 bg-rose-950/90 px-3 py-0.5 text-[10px] font-mono font-bold text-rose-300 whitespace-nowrap"
                >
                  <Radio className="w-3 h-3" />
                  ALL RADIOS CUT — ZERO COMMUNICATION
                </motion.div>
              )}
            </div>

            {step === 2 && (
              <div className="mt-4 text-center space-y-1.5">
                <div className="text-[11px] font-mono text-stone-300">
                  Hits: <strong className="text-rose-300">{hitCount} × 90° ({hitCount * 90}°)</strong>
                  {' + '}
                  Flips: <strong className="text-amber-300">{flipCount} × 180° ({flipCount * 180}°)</strong>
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-mono font-bold ${
                    !isEven
                      ? 'border-amber-500/40 bg-amber-950/50 text-amber-300'
                      : stage2Won
                        ? 'border-emerald-400/60 bg-emerald-950/60 text-emerald-300'
                        : 'border-rose-500/60 bg-rose-950/60 text-rose-300'
                  }`}
                >
                  {!isEven ? (
                    <RotateCw className="w-3.5 h-3.5 shrink-0" />
                  ) : stage2Won ? (
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <Flame className="w-3.5 h-3.5 shrink-0" />
                  )}
                  {statusText}
                </span>
              </div>
            )}
          </div>

          {/* Right Clear Step-by-Step Instructions */}
          <div className="lg:col-span-7 space-y-4">
            {step === 1 && (
              <>
                <span className="inline-block rounded bg-amber-500/15 border border-amber-500/30 px-2.5 py-0.5 text-[11px] font-mono text-amber-300">
                  STEP 1 OF 3 • HOW THE MISSION WORKS
                </span>
                <h2 className="text-2xl sm:text-3xl font-bold text-white leading-tight">
                  10 sealed bunkers. 1 rocket. Zero radios.
                </h2>
                <p className="text-stone-200 text-sm sm:text-base leading-relaxed">
                  Ten underground bunkers guard one central interceptor rocket that starts pointing{' '}
                  <strong className="text-emerald-400">straight UP (0°)</strong>. Before a mission
                  starts, enemy jamming cuts every radio link—each officer is sealed inside their
                  bunker and <strong>cannot see the rocket or talk to the other 9 bunkers</strong>.
                </p>

                <div className="space-y-2.5 rounded-xl border border-stone-700/60 bg-stone-950/45 p-4 text-sm text-stone-200">
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-rose-500/20 text-xs font-mono font-bold text-rose-300">
                      1
                    </span>
                    <div>
                      <strong className="text-white">Enemy Attack:</strong> Hackers strike an{' '}
                      <strong className="text-rose-300">even number</strong> of bunkers (0, 2, 4, 6,
                      8, or 10). Only the bunkers that were hit see a flashing red alarm.
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-amber-500/20 text-xs font-mono font-bold text-amber-300">
                      2
                    </span>
                    <div>
                      <strong className="text-white">90° Quarter-Turns:</strong> Every bunker hit
                      tilts the central rocket clockwise by{' '}
                      <strong className="text-amber-300">+90°</strong>.
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-xs font-mono font-bold text-emerald-300">
                      3
                    </span>
                    <div>
                      <strong className="text-white">One-Button Choice:</strong> Each officer can
                      either press <strong className="text-amber-300">FLIP (+180°)</strong> to turn
                      the rocket upside down, or <strong className="text-stone-300">LEAVE IT (0°)</strong>.
                      If the rocket ends pointing <strong className="text-emerald-400">UP</strong>,
                      it launches safely! If it ends <strong className="text-rose-400">DOWN</strong>,
                      it crashes in the silo.
                    </div>
                  </div>
                </div>
              </>
            )}

            {step === 2 && (
              <>
                <span className="inline-block rounded bg-rose-500/15 border border-rose-500/30 px-2.5 py-0.5 text-[11px] font-mono text-rose-300">
                  STEP 2 OF 3 • STRIKE &amp; BUNKER RESPONSE
                </span>
                <h2 className="text-2xl sm:text-3xl font-bold text-white leading-tight">
                  See both the attack (+90°) and the bunker flip (+180°).
                </h2>
                <p className="text-stone-200 text-sm sm:text-base leading-relaxed">
                  First test how enemy strikes tilt the rocket, then switch to{' '}
                  <strong className="text-amber-300">Press Bunker FLIP</strong> to see how officer
                  buttons turn it back upright (or crash it!):
                </p>

                {/* Two Mode Buttons: Enemy Attack vs. Bunker Flip */}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setStage2Mode('hits')}
                    className={`rounded-lg border px-3 py-2 text-xs font-mono font-bold transition-colors flex items-center justify-center gap-1.5 ${
                      stage2Mode === 'hits'
                        ? 'border-rose-400 bg-rose-500/20 text-rose-200'
                        : 'border-stone-700 bg-stone-950/55 text-stone-400 hover:text-stone-200'
                    }`}
                  >
                    <ShieldAlert className="w-3.5 h-3.5" />
                    Enemy Attack
                  </button>
                  <button
                    type="button"
                    onClick={() => setStage2Mode('flips')}
                    className={`rounded-lg border px-3 py-2 text-xs font-mono font-bold transition-colors flex items-center justify-center gap-1.5 ${
                      stage2Mode === 'flips'
                        ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                        : 'border-stone-700 bg-stone-950/55 text-stone-400 hover:text-stone-200'
                    }`}
                  >
                    <Zap className="w-3.5 h-3.5" />
                    Bunker Flip
                  </button>
                </div>

                {/* Contextual Choices Below */}
                <div className="rounded-xl border border-stone-700/60 bg-stone-950/45 p-3.5 space-y-2">
                  {stage2Mode === 'hits' ? (
                    <>
                      <div className="text-[11px] font-mono text-rose-300">
                        Choose enemy strikes (+90° each), or click bunkers on the ring:
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {[0, 2, 4, 6].map((cnt) => (
                          <button
                            key={cnt}
                            type="button"
                            onClick={() => applyPresetHits(cnt)}
                            className={`px-3 py-1.5 rounded-lg border text-xs font-mono font-semibold transition-colors ${
                              hitCount === cnt
                                ? 'border-rose-400 bg-rose-500/25 text-rose-100'
                                : 'border-stone-700 bg-stone-900/70 text-stone-300 hover:border-stone-500'
                            }`}
                          >
                            {cnt} Hits ({cnt * 90}°)
                          </button>
                        ))}
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="text-[11px] font-mono text-amber-300">
                        Choose bunker flips (+180° each), or click bunkers on the ring:
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {[0, 1, 2, 3].map((cnt) => (
                          <button
                            key={cnt}
                            type="button"
                            onClick={() => applyPresetFlips(cnt)}
                            className={`px-3 py-1.5 rounded-lg border text-xs font-mono font-semibold transition-colors ${
                              flipCount === cnt
                                ? 'border-amber-400 bg-amber-500/25 text-amber-100'
                                : 'border-stone-700 bg-stone-900/70 text-stone-300 hover:border-stone-500'
                            }`}
                          >
                            {cnt} {cnt === 1 ? 'Flip' : 'Flips'} (+{cnt * 180}°)
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </div>

                <div className="rounded-xl border border-stone-700/60 bg-stone-950/45 p-3.5 space-y-1.5 text-xs text-stone-200">
                  <div>
                    <strong className="text-rose-300">2 or 6 hits</strong> turn the rocket{' '}
                    <strong>UPSIDE DOWN (180° / 540°)</strong> → pressing an{' '}
                    <strong>ODD</strong> number of flips (1, 3, 5...) spins it back{' '}
                    <strong className="text-emerald-300">UP</strong>!
                  </div>
                  <div>
                    <strong className="text-emerald-300">0, 4, or 8 hits</strong> leave it{' '}
                    <strong>UP (0° / 360°)</strong> → pressing an <strong>EVEN</strong> number of
                    flips (0, 2, 4...) keeps it safe; an odd flip crashes it!
                  </div>
                </div>
              </>
            )}

            {step === 3 && (
              <>
                <span className="inline-block rounded bg-cyan-500/15 border border-cyan-500/30 px-2.5 py-0.5 text-[11px] font-mono text-cyan-300">
                  STEP 3 OF 3 • THE IMPOSSIBLE DILEMMA
                </span>
                <h2 className="text-2xl sm:text-3xl font-bold text-white leading-tight">
                  Why any classical computer hits a 53.1% wall
                </h2>
                <p className="text-stone-200 text-sm sm:text-base leading-relaxed">
                  Suppose you are the officer inside <strong>Bunker 1</strong> and your red alarm
                  flashes. You know your hit tilted the rocket <strong>+90°</strong>. To save the
                  launch, you desperately need to know what happened outside:
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs sm:text-sm">
                  <div className="rounded-xl border border-rose-500/35 bg-rose-950/35 p-3">
                    <div className="font-bold text-rose-300 mb-1">If 1 other bunker got hit:</div>
                    <p className="text-stone-200">
                      Total = <strong>2 hits (180° DOWN)</strong>. The team needs a flip to rescue
                      the rocket!
                    </p>
                  </div>
                  <div className="rounded-xl border border-emerald-500/35 bg-emerald-950/35 p-3">
                    <div className="font-bold text-emerald-300 mb-1">If 3 other bunkers got hit:</div>
                    <p className="text-stone-200">
                      Total = <strong>4 hits (360° UP)</strong>. Flipping now ruins a safe rocket!
                    </p>
                  </div>
                </div>

                <p className="text-xs sm:text-sm text-stone-300 leading-relaxed">
                  With all radios dead, both scenarios look <strong>100% identical</strong> inside
                  your bunker. Any classical computer—even the fastest supercomputer on Earth—can at
                  best follow a fixed pre-agreed checklist, which caps out at{' '}
                  <strong className="text-amber-300">53.1%</strong>.
                </p>

                {/* Optional Expandable Classical Limit Explanation */}
                <div className="rounded-xl border border-stone-700/70 bg-stone-950/55 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setShowProof((v) => !v)}
                    className="w-full flex items-center justify-between gap-2 px-4 py-2.5 text-left text-xs sm:text-sm font-semibold text-amber-200 hover:bg-stone-900/60 transition-colors"
                  >
                    <span className="inline-flex items-center gap-2">
                      <HelpCircle className="w-4 h-4 text-amber-400 shrink-0" />
                      Why is it mathematically impossible for classical rules to beat 53.1%?
                    </span>
                    {showProof ? (
                      <ChevronUp className="w-4 h-4 shrink-0 text-stone-400" />
                    ) : (
                      <ChevronDown className="w-4 h-4 shrink-0 text-stone-400" />
                    )}
                  </button>

                  <AnimatePresence initial={false}>
                    {showProof && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.25 }}
                        className="overflow-hidden"
                      >
                        <div className="px-4 pb-4 pt-3 border-t border-stone-800/80 space-y-3.5 text-xs text-stone-200 leading-relaxed">
                          <div>
                            <h4 className="font-bold text-amber-300 mb-1">
                              1. What is a classical team allowed to do?
                            </h4>
                            <p className="text-stone-300">
                              Before radios are cut, the 10 bunker officers can meet and write down{' '}
                              <strong>any rulebook they want</strong>—including assigning different
                              roles to each bunker or flipping coins beforehand. However, once the
                              attack begins, <strong>radios are dead</strong>: each officer only
                              sees one signal (<em>&ldquo;Was MY bunker hit?&rdquo;</em>) and has
                              zero information about the other 9 bunkers.
                            </p>
                          </div>

                          <div>
                            <h4 className="font-bold text-amber-300 mb-1">
                              2. Why can&apos;t any local rulebook tell UP from DOWN?
                            </h4>
                            <p className="text-stone-300">
                              Every hit turns the rocket <strong>+90°</strong>. Suppose Bunkers 1
                              and 2 are hit (<strong>2 hits → 180° DOWN</strong>). Now compare that
                              with Bunkers 1, 2, 3, and 4 being hit (
                              <strong>4 hits → 360° BACK UP</strong>). Inside Bunker 1, Bunker 2, and
                              Bunkers 5–10, <em>nothing looks different at all</em>! Because each
                              officer&apos;s flip (+180°) only depends on their own single alarm, the
                              team can only add up independent local triggers—it can never reliably
                              tell an <strong>odd number of pairs</strong> (2, 6, 10 hits) apart from
                              an <strong>even number of pairs</strong> (0, 4, 8 hits).
                            </p>
                          </div>

                          <div>
                            <h4 className="font-bold text-amber-300 mb-1.5">
                              3. Exact proof of the 272 / 512 (53.125%) ceiling
                            </h4>
                            <p className="text-stone-300 mb-2">
                              There are <strong>512</strong> total even-hit attack patterns. Out of
                              every possible classical rulebook, the mathematically strongest one is
                              splitting the 10 bunkers in half: <strong>Bunkers 1–5</strong> press
                              FLIP if hit; <strong>Bunkers 6–10</strong> always stay still. Look at
                              every single one of the 512 attacks broken into those two halves:
                            </p>
                            <div className="overflow-x-auto rounded-lg border border-stone-800 bg-stone-950/75">
                              <table className="w-full text-left text-[11px] font-mono">
                                <thead className="border-b border-stone-800 text-stone-400">
                                  <tr>
                                    <th className="px-2.5 py-1.5">Hits in B1–B5 (Flip)</th>
                                    <th className="px-2.5 py-1.5">Hits in B6–B10 (Hold)</th>
                                    <th className="px-2.5 py-1.5">Total Hits → Angle</th>
                                    <th className="px-2.5 py-1.5">Result</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-stone-800/70 text-stone-200">
                                  <tr>
                                    <td className="px-2.5 py-1.5">0 or 4 hits (6 ways)</td>
                                    <td className="px-2.5 py-1.5">0 or 4 hits (6 ways)</td>
                                    <td className="px-2.5 py-1.5">0, 4, 8 → UP + Even Flips</td>
                                    <td className="px-2.5 py-1.5 text-emerald-400 font-bold">WIN (36)</td>
                                  </tr>
                                  <tr>
                                    <td className="px-2.5 py-1.5">2 hits (10 ways)</td>
                                    <td className="px-2.5 py-1.5">2 hits (10 ways)</td>
                                    <td className="px-2.5 py-1.5">4 → UP + 2 Flips (UP)</td>
                                    <td className="px-2.5 py-1.5 text-emerald-400 font-bold">WIN (100)</td>
                                  </tr>
                                  <tr>
                                    <td className="px-2.5 py-1.5">1 or 5 hits (6 ways)</td>
                                    <td className="px-2.5 py-1.5">1 or 5 hits (6 ways)</td>
                                    <td className="px-2.5 py-1.5">2, 6, 10 → DOWN + Odd Flips</td>
                                    <td className="px-2.5 py-1.5 text-emerald-400 font-bold">WIN (36)</td>
                                  </tr>
                                  <tr>
                                    <td className="px-2.5 py-1.5">3 hits (10 ways)</td>
                                    <td className="px-2.5 py-1.5">3 hits (10 ways)</td>
                                    <td className="px-2.5 py-1.5">6 → DOWN + 3 Flips (UP)</td>
                                    <td className="px-2.5 py-1.5 text-emerald-400 font-bold">WIN (100)</td>
                                  </tr>
                                  <tr className="bg-rose-950/25">
                                    <td className="px-2.5 py-1.5" colSpan={2}>
                                      Mismatched cases (e.g. B1–B5 get 0/4 while B6–B10 get 2)
                                    </td>
                                    <td className="px-2.5 py-1.5">Wrong flip parity</td>
                                    <td className="px-2.5 py-1.5 text-rose-400 font-bold">CRASH (240)</td>
                                  </tr>
                                </tbody>
                              </table>
                            </div>
                            <p className="text-stone-300 mt-2">
                              Total classical wins ={' '}
                              <strong className="text-amber-300">
                                36 + 100 + 36 + 100 = 272 out of 512 (53.125%)
                              </strong>
                              . Checking every other subset size (0 through 10) scores at most 272,
                              and mixing strategies randomly can only average 53.125% or less.
                              Without radios, 53.125% is a mathematical wall.
                            </p>
                          </div>

                          <div className="rounded-lg border border-cyan-500/30 bg-cyan-950/30 p-3 text-cyan-100">
                            <div className="font-bold text-cyan-300 flex items-center gap-1.5 mb-1">
                              <Sparkles className="w-3.5 h-3.5" />
                              4. How a 10-Qubit Quantum Computer breaks the wall
                            </div>
                            <p className="text-xs leading-relaxed">
                              Before radios are cut, each bunker takes 1 qubit of a shared 10-qubit
                              entangled <strong>GHZ state</strong>. Whenever a bunker is hit, it
                              rotates its own qubit by a 90° phase twist (<code>S</code> gate). All
                              the 90° twists multiply together into a single shared quantum
                              phase—flipping <code>+</code> to <code>−</code> on 2, 6, or 10 hits
                              and keeping <code>+</code> on 0, 4, or 8 hits. A final interference
                              wave (<code>H</code> gate) turns that global phase into correlated
                              180° flips—winning <strong>100% ideally</strong> (and ~84%+ on real
                              IBM superconducting chips) with zero radio communication.
                            </p>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </>
            )}

            {/* Navigation */}
            <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                disabled={step === 1}
                onClick={() => setStep((s) => (s > 1 ? ((s - 1) as 1 | 2 | 3) : s))}
                className="inline-flex items-center gap-1.5 rounded-lg border border-stone-700 px-3.5 py-2 text-sm text-stone-300 hover:bg-stone-800/80 disabled:opacity-35 disabled:pointer-events-none"
              >
                <ChevronLeft className="w-4 h-4" />
                Back
              </button>

              {step < 3 ? (
                <button
                  type="button"
                  onClick={() => setStep((s) => (s < 3 ? ((s + 1) as 1 | 2 | 3) : s))}
                  className="inline-flex items-center gap-2 rounded-lg bg-amber-500 hover:bg-amber-400 px-5 py-2.5 text-sm font-bold text-stone-950 shadow-[0_0_22px_rgba(245,158,11,0.3)] transition-all"
                >
                  Next Step
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onEnterArena}
                  className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-amber-400 via-cyan-400 to-violet-500 hover:brightness-110 px-6 py-2.5 text-sm font-bold text-stone-950 shadow-[0_0_26px_rgba(6,182,212,0.35)] transition-all"
                >
                  Enter Split-Screen Arena
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </motion.div>

        <div className="text-center text-[11px] font-mono text-stone-400">
          Quantum Computer in Warzone • 10-Bunker GHZ Experiment • Optimal Classical Limit: 53.1%
        </div>
      </div>
    </div>
  );
};
