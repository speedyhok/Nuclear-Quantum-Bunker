import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Activity,
  Cpu,
  GitBranch,
  Radio,
  ShieldCheck,
  Sparkles,
  Waves,
  X,
  Zap,
} from 'lucide-react';
import type { ShotDeck } from '../types/game';

interface PhysicsModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeDeck: ShotDeck | null;
}

export const PhysicsModal: React.FC<PhysicsModalProps> = ({
  isOpen,
  onClose,
  activeDeck,
}) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm">
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 260, damping: 28 }}
            className="w-full max-w-3xl h-full overflow-y-auto bg-[#0B0D0A] border-l border-stone-800 p-6 space-y-6 shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 border-b border-stone-800 pb-4">
              <div>
                <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-cyan-400">
                  Deep Dive • 10-Qubit GHZ Experiment
                </span>
                <h2 className="text-2xl font-extrabold text-white mt-0.5">
                  The Physics Behind
                </h2>
                <p className="text-xs text-stone-400 mt-1">
                  How 10 isolated qubits coordinate their flips without sending a single radio
                  signal—and why no classical computer can match it.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-stone-700 p-1.5 text-stone-400 hover:text-white hover:border-stone-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* 1. Classical vs Quantum Core Contrast */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="rounded-xl border border-amber-500/30 bg-amber-950/15 p-4 space-y-2">
                <h3 className="text-sm font-bold text-amber-300 flex items-center gap-2">
                  <Radio className="w-4 h-4 text-rose-400" />
                  Why Classical Hits a 53.1% Ceiling
                </h3>
                <p className="text-xs text-stone-300 leading-relaxed">
                  Without radios, an attacked bunker knows it tilted the missile{' '}
                  <strong className="text-white">+90°</strong>, but has zero clue whether{' '}
                  <strong>1 other</strong> bunker was hit (2 total → rocket is 180° DOWN) or{' '}
                  <strong>3 other</strong> bunkers were hit (4 total → rocket spun 360° back UP).
                  Because each bunker only acts on its own single Yes/No alarm, the absolute best
                  classical rulebook wins{' '}
                  <strong className="text-amber-300">272 out of 512 patterns (53.125%)</strong>.
                </p>
              </div>

              <div className="rounded-xl border border-cyan-500/30 bg-cyan-950/20 p-4 space-y-2">
                <h3 className="text-sm font-bold text-cyan-300 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-cyan-400" />
                  How Entanglement Breaks the Limit
                </h3>
                <p className="text-xs text-stone-300 leading-relaxed">
                  Instead of 10 separate guesses, the bunkers share 10 entangled qubits locked into
                  one shared quantum wave (<strong className="text-white">a GHZ state</strong>)
                  before radio silence begins. Every enemy hit secretly twists that shared wave by{' '}
                  <strong className="text-violet-300">+90°</strong>, and wave interference turns
                  that hidden twist into coordinated{' '}
                  <strong className="text-cyan-300">180° flips</strong>—winning{' '}
                  <strong className="text-emerald-300">100% ideally</strong> (~80–86% on real IBM
                  hardware).
                </p>
              </div>
            </div>

            {/* 2. Detailed 4-Step Walkthrough */}
            <div className="space-y-3">
              <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-stone-300">
                Step-by-Step: What Happens Inside the Quantum Chip
              </h3>

              {/* Step 1 */}
              <div className="rounded-xl border border-stone-800 bg-stone-950/75 p-4 space-y-2">
                <div className="flex items-center gap-2 text-sm font-bold text-cyan-300">
                  <GitBranch className="w-4 h-4 shrink-0" />
                  <span>Step 1: Entangle All 10 Bunkers Before Radio Silence (H + CNOT Tree)</span>
                </div>
                <p className="text-xs text-stone-300 leading-relaxed">
                  Before the mission starts, all 10 qubits are prepared together in the lab:
                </p>
                <ul className="list-disc pl-5 space-y-1 text-xs text-stone-300 leading-relaxed">
                  <li>
                    First, a Hadamard gate (<code>H</code>) puts the center qubit (<code>q4</code>)
                    into an equal 50/50 blend of <code>0</code> and <code>1</code> at the same
                    time.
                  </li>
                  <li>
                    Next, a branching tree of <code>CNOT</code> gates links <code>q4</code> outward
                    to every other bunker in just <strong>5 layers</strong> (center-out). Now all 10
                    qubits are locked into one joint state:{' '}
                    <strong className="text-white">
                      either all 10 are 0 together, or all 10 are 1 together
                    </strong>{' '}
                    (written <code>|0000000000⟩ + |1111111111⟩</code>).
                  </li>
                  <li>
                    Think of this entangled link like a <strong>shared compass needle</strong> whose
                    direction belongs to the whole team at once—then each bunker officer takes 1
                    qubit inside their sealed room before radios are cut.
                  </li>
                </ul>
              </div>

              {/* Step 2 */}
              <div className="rounded-xl border border-stone-800 bg-stone-950/75 p-4 space-y-2.5">
                <div className="flex items-center gap-2 text-sm font-bold text-violet-300">
                  <Zap className="w-4 h-4 shrink-0" />
                  <span>Step 2: Enemy Hits Twist the Shared Quantum Phase (S Gate = +90°)</span>
                </div>
                <p className="text-xs text-stone-300 leading-relaxed">
                  When the attack starts, any bunker whose red alarm flashes applies a local{' '}
                  <code>S</code> gate to <em>only its own qubit</em> (safe bunkers do nothing). An{' '}
                  <code>S</code> gate leaves <code>|0⟩</code> unchanged and rotates <code>|1⟩</code>{' '}
                  by <strong>+90°</strong> (multiplying the <code>|1111111111⟩</code> half by the
                  quarter-turn factor <code>i</code>). Because every qubit in{' '}
                  <code>|1111111111⟩</code> is <code>1</code> together, the twists add up
                  automatically across the whole group:
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] font-mono">
                  <div className="rounded-lg border border-emerald-500/30 bg-emerald-950/20 p-2">
                    <div className="text-emerald-300 font-bold">0 Hits (0°)</div>
                    <div className="text-stone-300 mt-0.5">No twist → + sign</div>
                    <div className="text-stone-400">Rocket: UP</div>
                  </div>
                  <div className="rounded-lg border border-rose-500/30 bg-rose-950/20 p-2">
                    <div className="text-rose-300 font-bold">2 Hits (180°)</div>
                    <div className="text-stone-300 mt-0.5">i × i = −1 → − sign</div>
                    <div className="text-stone-400">Rocket: DOWN</div>
                  </div>
                  <div className="rounded-lg border border-emerald-500/30 bg-emerald-950/20 p-2">
                    <div className="text-emerald-300 font-bold">4 Hits (360°)</div>
                    <div className="text-stone-300 mt-0.5">i⁴ = +1 → + sign</div>
                    <div className="text-stone-400">Rocket: UP</div>
                  </div>
                  <div className="rounded-lg border border-rose-500/30 bg-rose-950/20 p-2">
                    <div className="text-rose-300 font-bold">6 Hits (540°)</div>
                    <div className="text-stone-300 mt-0.5">i⁶ = −1 → − sign</div>
                    <div className="text-stone-400">Rocket: DOWN</div>
                  </div>
                </div>
                <p className="text-xs text-stone-300 leading-relaxed">
                  Notice the magic: <strong>not a single bit of information traveled between bunkers</strong>,
                  yet the shared state&apos;s sign (<code>+</code> vs. <code>−</code>) now knows
                  whether the rocket is pointing UP or UPSIDE DOWN!
                </p>
              </div>

              {/* Step 3 */}
              <div className="rounded-xl border border-stone-800 bg-stone-950/75 p-4 space-y-2">
                <div className="flex items-center gap-2 text-sm font-bold text-cyan-300">
                  <Waves className="w-4 h-4 shrink-0" />
                  <span>Step 3: Wave Interference Converts Phase Into Coordinated Flips (H Gate)</span>
                </div>
                <p className="text-xs text-stone-300 leading-relaxed">
                  Finally, every bunker applies one last Hadamard (<code>H</code>) gate to its own
                  qubit and measures it (<code>0</code> = HOLD, <code>1</code> = FLIP +180°). Just
                  like ripples in a pond or noise-canceling headphones, quantum wave amplitudes{' '}
                  <strong>add up for right answers and cancel out to zero for wrong answers</strong>:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <div className="rounded-lg border border-emerald-500/30 bg-emerald-950/20 p-2.5 text-stone-200">
                    <strong className="text-emerald-300">When the sign is + (0, 4, 8 hits):</strong>{' '}
                    Every odd-flip combination cancels out! Only outcomes with an{' '}
                    <strong>EVEN number of 1s</strong> (0, 2, 4, 6, 8, or 10 flips) can ever occur—keeping
                    the rocket safely <strong>UP</strong>.
                  </div>
                  <div className="rounded-lg border border-cyan-500/30 bg-cyan-950/20 p-2.5 text-stone-200">
                    <strong className="text-cyan-300">When the sign is − (2, 6, 10 hits):</strong>{' '}
                    Every even-flip combination cancels out! Only outcomes with an{' '}
                    <strong>ODD number of 1s</strong> (1, 3, 5, 7, or 9 flips) can occur—spinning
                    the upside-down rocket <strong>180° back UP</strong>.
                  </div>
                </div>
                <p className="text-xs text-stone-400 leading-relaxed">
                  Each single bunker still sees a completely random 50/50 coin flip (<code>0</code>{' '}
                  or <code>1</code>), so faster-than-light communication is never violated—yet their
                  combined flips stay correlated 100% of the time in an ideal circuit.
                </p>
              </div>

              {/* Step 4 */}
              <div className="rounded-xl border border-stone-800 bg-stone-950/75 p-4 space-y-1.5">
                <div className="flex items-center gap-2 text-sm font-bold text-amber-300">
                  <Activity className="w-4 h-4 shrink-0" />
                  <span>Step 4: Why Real IBM Hardware Wins ~80–85% Instead of 100%</span>
                </div>
                <p className="text-xs text-stone-300 leading-relaxed">
                  Real superconducting qubits on an IBM Quantum processor live at ~15 millikelvin,
                  but tiny microwave imperfections, two-qubit gate errors, and readout errors can
                  occasionally flip one qubit&apos;s <code>0</code>/<code>1</code> result. That is
                  why we use a <strong>low-depth center-out GHZ tree</strong> (5 CNOT layers instead
                  of 9)—cutting gate time in half preserves entanglement long enough to score ~80%+
                  and decisively beat the <strong>53.125%</strong> classical limit on real chips.
                </p>
              </div>
            </div>

            {/* 3. Clean SVG Diagram of the 10-Qubit Center-Out GHZ Circuit */}
            <div className="rounded-xl border border-stone-800 bg-stone-950/80 p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-stone-200">
                  Actual Circuit Executed on IBM QPU (10-Qubit Center-Out GHZ)
                </h3>
                <span className="text-[10px] font-mono text-cyan-400">
                  q4 → CNOT tree → S(hit) → H → Measure
                </span>
              </div>
              <div className="overflow-x-auto">
                <svg viewBox="0 0 640 245" className="w-full min-w-[520px] h-auto">
                  {Array.from({ length: 10 }, (_, q) => {
                    const y = 20 + q * 22;
                    const isHitSample = q === 1 || q === 6;
                    return (
                      <g key={q}>
                        <text
                          x="8"
                          y={y + 4}
                          className="fill-stone-400 text-[10px] font-mono"
                        >
                          q{q}
                        </text>
                        <line
                          x1="32"
                          y1={y}
                          x2="620"
                          y2={y}
                          stroke="#44403C"
                          strokeWidth="1.3"
                        />
                        <rect
                          x="485"
                          y={y - 8}
                          width="22"
                          height="16"
                          rx="3"
                          fill="#0891B2"
                          stroke="#22D3EE"
                          strokeWidth="1"
                        />
                        <text
                          x="496"
                          y={y + 3.5}
                          textAnchor="middle"
                          className="fill-white text-[9px] font-mono font-bold"
                        >
                          H
                        </text>
                        <rect
                          x="545"
                          y={y - 8}
                          width="24"
                          height="16"
                          rx="3"
                          fill="#1C1917"
                          stroke="#78716C"
                          strokeWidth="1"
                        />
                        <path
                          d={`M 551 ${y + 3} A 6 6 0 0 1 563 ${y + 3}`}
                          fill="none"
                          stroke="#E7E5E4"
                          strokeWidth="1.2"
                        />
                        <line
                          x1="557"
                          y1={y + 3}
                          x2="562"
                          y2={y - 4}
                          stroke="#22D3EE"
                          strokeWidth="1.2"
                        />
                        {isHitSample && (
                          <g>
                            <rect
                              x="375"
                              y={y - 8}
                              width="24"
                              height="16"
                              rx="3"
                              fill="#7C3AED"
                              stroke="#A78BFA"
                              strokeWidth="1"
                            />
                            <text
                              x="387"
                              y={y + 3.5}
                              textAnchor="middle"
                              className="fill-white text-[9px] font-mono font-bold"
                            >
                              S
                            </text>
                          </g>
                        )}
                      </g>
                    );
                  })}

                  {/* Initial H on q4 */}
                  <rect
                    x="55"
                    y={20 + 4 * 22 - 8}
                    width="22"
                    height="16"
                    rx="3"
                    fill="#0891B2"
                    stroke="#22D3EE"
                    strokeWidth="1"
                  />
                  <text
                    x="66"
                    y={20 + 4 * 22 + 3.5}
                    textAnchor="middle"
                    className="fill-white text-[9px] font-mono font-bold"
                  >
                    H
                  </text>

                  {/* Center-out CNOT Tree */}
                  {[
                    [4, 3, 102],
                    [4, 5, 134],
                    [3, 2, 166],
                    [5, 6, 198],
                    [2, 1, 230],
                    [6, 7, 262],
                    [1, 0, 294],
                    [7, 8, 294],
                    [8, 9, 326],
                  ].map(([c, t, x], idx) => {
                    const cy = 20 + c * 22;
                    const ty = 20 + t * 22;
                    return (
                      <g key={idx}>
                        <line x1={x} y1={cy} x2={x} y2={ty} stroke="#38BDF8" strokeWidth="1.6" />
                        <circle cx={x} cy={cy} r="3.5" fill="#38BDF8" />
                        <circle
                          cx={x}
                          cy={ty}
                          r="6.5"
                          fill="#0B0D0A"
                          stroke="#38BDF8"
                          strokeWidth="1.5"
                        />
                        <line x1={x - 4} y1={ty} x2={x + 4} y2={ty} stroke="#38BDF8" strokeWidth="1.3" />
                        <line x1={x} y1={ty - 4} x2={x} y2={ty + 4} stroke="#38BDF8" strokeWidth="1.3" />
                      </g>
                    );
                  })}

                  <line x1="354" y1="8" x2="354" y2="232" stroke="#57534E" strokeDasharray="4 4" />
                  <line x1="445" y1="8" x2="445" y2="232" stroke="#57534E" strokeDasharray="4 4" />

                  <text x="195" y="241" textAnchor="middle" className="fill-cyan-300 text-[9px] font-mono">
                    1. Center-Out GHZ Tree
                  </text>
                  <text x="398" y="241" textAnchor="middle" className="fill-violet-300 text-[9px] font-mono">
                    2. Enemy Hit S (+90°)
                  </text>
                  <text x="530" y="241" textAnchor="middle" className="fill-emerald-300 text-[9px] font-mono">
                    3. H + Measure
                  </text>
                </svg>
              </div>
            </div>

            {/* 4. IBM Quantum Proof Receipt */}
            <div className="rounded-xl border border-emerald-500/30 bg-stone-950/90 p-4 space-y-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-400" />
                <h3 className="text-sm font-bold text-white">IBM Quantum Proof Receipt</h3>
              </div>

              {activeDeck ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                  <div className="rounded-lg border border-stone-800 bg-stone-900/70 p-2.5">
                    <div className="text-[10px] font-mono text-stone-500">BACKEND NAME</div>
                    <div className="font-mono font-semibold text-cyan-300 mt-0.5 flex items-center gap-1">
                      <Cpu className="w-3.5 h-3.5" />
                      {activeDeck.metadata.backend}
                    </div>
                  </div>
                  <div className="rounded-lg border border-stone-800 bg-stone-900/70 p-2.5">
                    <div className="text-[10px] font-mono text-stone-500">JOB ID</div>
                    <div className="font-mono text-stone-200 mt-0.5 truncate" title={activeDeck.metadata.job_id}>
                      {activeDeck.metadata.job_id}
                    </div>
                  </div>
                  <div className="rounded-lg border border-stone-800 bg-stone-900/70 p-2.5">
                    <div className="text-[10px] font-mono text-stone-500">EXECUTION TIMESTAMP</div>
                    <div className="font-mono text-stone-200 mt-0.5 truncate">
                      {activeDeck.metadata.timestamp}
                    </div>
                  </div>
                  <div className="rounded-lg border border-stone-800 bg-stone-900/70 p-2.5">
                    <div className="text-[10px] font-mono text-stone-500">PHYSICAL QUBITS USED</div>
                    <div className="font-mono text-stone-200 mt-0.5">
                      [{activeDeck.metadata.qubits_used.join(', ')}]
                    </div>
                  </div>
                  <div className="rounded-lg border border-stone-800 bg-stone-900/70 p-2.5">
                    <div className="text-[10px] font-mono text-stone-500">TOTAL SHOTS LOADED</div>
                    <div className="font-mono font-bold text-white mt-0.5">
                      {activeDeck.totalShots.toLocaleString()} ({activeDeck.rounds.length} patterns)
                    </div>
                  </div>
                  <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-2.5">
                    <div className="text-[10px] font-mono text-emerald-300">HARDWARE WIN RATE</div>
                    <div className="font-mono font-bold text-emerald-200 mt-0.5">
                      {activeDeck.overallWinRate.toFixed(2)}%
                    </div>
                  </div>
                </div>
              ) : (
                <div className="rounded-lg border border-stone-800 bg-stone-900/60 p-3 text-xs text-stone-300">
                  Currently running in <strong>Demo (~84.4%)</strong> preview mode. Enter your
                  IBM Cloud API key under the <strong>IBM QUANTUM PROCESSOR</strong> panel to run a
                  real 10-qubit job and populate your live hardware receipt here.
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
