import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Activity,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Cpu,
  Crosshair,
  Flame,
  Play,
  RotateCcw,
  Sparkles,
  Zap,
} from 'lucide-react';
import type {
  ActiveRoundState,
  AnimationPhase,
  ByokJobState,
  QuantumMode,
  RoundHistoryPoint,
  ShotDeck,
} from './types/game';
import {
  countOnes,
  evaluateHardwareShot,
  generateEvenAttackMask,
  solveClassical,
  solveQuantumDemo,
} from './utils/gameLogic';
import { cancelIbmJob, checkBackendHealth, pollIbmJobStatus, submitIbmJob } from './services/ibmApi';
import { StoryBriefing } from './components/StoryBriefing';
import { BunkerRingArena } from './components/BunkerRingArena';
import { ByokDrawer } from './components/ByokDrawer';
import { AnalyticsStrip } from './components/AnalyticsStrip';
import { PhysicsModal } from './components/PhysicsModal';

const PHASE_MS = 1000;
const FAST_BATCH_COUNT = 50;
const FAST_ROUND_MS = 78;

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

const DEMO_ATTACK_OPTIONS = [1, 10, 25, 50, 100];

export function App() {
  const [stage, setStage] = useState<'briefing' | 'arena'>('briefing');
  const [quantumMode, setQuantumMode] = useState<QuantumMode>('demo');
  const [demoAttackCount, setDemoAttackCount] = useState<number>(10);
  const [demoMenuOpen, setDemoMenuOpen] = useState(false);
  const demoDropdownRef = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<AnimationPhase>('idle');
  const [isBusy, setIsBusy] = useState(false);
  const [fastMode, setFastMode] = useState(false);

  const [totalRounds, setTotalRounds] = useState(0);
  const [classicalWins, setClassicalWins] = useState(0);
  const [quantumWins, setQuantumWins] = useState(0);
  const [history, setHistory] = useState<RoundHistoryPoint[]>([]);
  const [activeRound, setActiveRound] = useState<ActiveRoundState | null>(null);

  const [shotDeck, setShotDeck] = useState<ShotDeck | null>(null);
  const deckCursorRef = useRef<{ roundIdx: number; shotIdx: number }>({ roundIdx: 0, shotIdx: 0 });
  const patternShotCursorRef = useRef<Record<string, number>>({});
  const [shotsDealtCount, setShotsDealtCount] = useState(0);

  const [byokState, setByokState] = useState<ByokJobState>({
    step: 'idle',
    jobId: null,
    ibmJobId: null,
    backend: null,
    error: null,
    numPatterns: 40,
    shotsPerPattern: 128,
  });

  const [modalOpen, setModalOpen] = useState(false);
  const runTokenRef = useRef(0);
  const statsRef = useRef({ rounds: 0, cWins: 0, qWins: 0 });

  const hasLoadedDeck = shotDeck !== null && quantumMode === 'byok';

  const resetAllScores = useCallback(() => {
    runTokenRef.current += 1;
    setIsBusy(false);
    setFastMode(false);
    setPhase('idle');
    setActiveRound(null);
    statsRef.current = { rounds: 0, cWins: 0, qWins: 0 };
    setTotalRounds(0);
    setClassicalWins(0);
    setQuantumWins(0);
    setHistory([]);
    deckCursorRef.current = { roundIdx: 0, shotIdx: 0 };
    patternShotCursorRef.current = {};
    setShotsDealtCount(0);
  }, []);

  const dealNextShotFromDeck = useCallback(
    (deck: ShotDeck, forcedPatternIdx?: number): { attackMask: string; shotMask: string } => {
      if (forcedPatternIdx !== undefined && deck.rounds[forcedPatternIdx]) {
        const round = deck.rounds[forcedPatternIdx];
        const prevIdx = patternShotCursorRef.current[round.attack_mask] ?? 0;
        const shotMask = round.shots[prevIdx % round.shots.length];
        patternShotCursorRef.current[round.attack_mask] = prevIdx + 1;
        setShotsDealtCount((c) => c + 1);
        return { attackMask: round.attack_mask, shotMask };
      }

      const cursor = deckCursorRef.current;
      const round = deck.rounds[cursor.roundIdx % deck.rounds.length];
      const shotMask = round.shots[cursor.shotIdx % round.shots.length];

      let nextShotIdx = cursor.shotIdx + 1;
      let nextRoundIdx = cursor.roundIdx;
      if (nextShotIdx >= round.shots.length) {
        nextShotIdx = 0;
        nextRoundIdx = (cursor.roundIdx + 1) % deck.rounds.length;
      }
      deckCursorRef.current = { roundIdx: nextRoundIdx, shotIdx: nextShotIdx };
      setShotsDealtCount((c) => c + 1);
      return { attackMask: round.attack_mask, shotMask };
    },
    []
  );

  const buildRoundPair = useCallback(
    (forcedMode?: QuantumMode): ActiveRoundState => {
      const nextRoundNum = statsRef.current.rounds + 1;
      let attackMask = generateEvenAttackMask();
      let quantumOutcome;
      let sourceLabel = 'Demo Preview';
      const activeMode = forcedMode ?? quantumMode;

      if (activeMode === 'byok' && shotDeck) {
        const dealt = dealNextShotFromDeck(shotDeck);
        attackMask = dealt.attackMask;
        quantumOutcome = evaluateHardwareShot(attackMask, dealt.shotMask);
        sourceLabel = `LIVE HARDWARE DATA: ${shotDeck.metadata.backend}`;
      } else {
        quantumOutcome = solveQuantumDemo(attackMask);
        sourceLabel = 'Demo Preview (~84.4%)';
      }

      const classicalOutcome = solveClassical(attackMask);
      const hits = countOnes(attackMask);

      return {
        roundNumber: nextRoundNum,
        attackMask,
        hits,
        classical: classicalOutcome,
        quantum: quantumOutcome,
        sourceLabel,
      };
    },
    [shotDeck, quantumMode, dealNextShotFromDeck]
  );

  const recordRoundOutcome = useCallback((roundData: ActiveRoundState) => {
    statsRef.current.rounds += 1;
    if (roundData.classical.won) statsRef.current.cWins += 1;
    if (roundData.quantum.won) statsRef.current.qWins += 1;

    const r = statsRef.current.rounds;
    const cW = statsRef.current.cWins;
    const qW = statsRef.current.qWins;

    setTotalRounds(r);
    setClassicalWins(cW);
    setQuantumWins(qW);
    setHistory((prev) => [
      ...prev,
      {
        round: r,
        classicalRate: Number(((cW / r) * 100).toFixed(2)),
        quantumRate: Number(((qW / r) * 100).toFixed(2)),
        ceiling: 53.125,
      },
    ]);
  }, []);

  const runSingleAnimatedRound = useCallback(
    async (forcedMode?: QuantumMode) => {
      const token = ++runTokenRef.current;
      setIsBusy(true);
      setFastMode(false);

      const roundData = buildRoundPair(forcedMode);
      setActiveRound(roundData);

      setPhase('strike');
      await sleep(PHASE_MS);
      if (runTokenRef.current !== token) return;

      setPhase('decide');
      await sleep(PHASE_MS);
      if (runTokenRef.current !== token) return;

      setPhase('flip');
      await sleep(PHASE_MS);
      if (runTokenRef.current !== token) return;

      setPhase('outcome');
      recordRoundOutcome(roundData);
      await sleep(PHASE_MS);
      if (runTokenRef.current !== token) return;

      setIsBusy(false);
    },
    [buildRoundPair, recordRoundOutcome]
  );

  const runFastAttacks = useCallback(
    async (count = FAST_BATCH_COUNT, forcedMode?: QuantumMode) => {
      const token = ++runTokenRef.current;
      setIsBusy(true);
      setFastMode(true);

      for (let i = 0; i < count; i++) {
        if (runTokenRef.current !== token) return;
        const roundData = buildRoundPair(forcedMode);
        setActiveRound(roundData);
        setPhase('strike');
        await sleep(Math.round(FAST_ROUND_MS * 0.35));
        if (runTokenRef.current !== token) return;

        setPhase('outcome');
        recordRoundOutcome(roundData);
        await sleep(Math.round(FAST_ROUND_MS * 0.65));
      }

      if (runTokenRef.current === token) {
        setIsBusy(false);
        setFastMode(false);
      }
    },
    [buildRoundPair, recordRoundOutcome]
  );

  const runDemoWithCount = useCallback(
    (count: number) => {
      if (isBusy) return;
      setDemoAttackCount(count);
      setDemoMenuOpen(false);
      setQuantumMode('demo');
      if (count === 1) {
        void runSingleAnimatedRound('demo');
      } else {
        void runFastAttacks(count, 'demo');
      }
    },
    [isBusy, runSingleAnimatedRound, runFastAttacks]
  );

  useEffect(() => {
    // Wake Render free-tier backend silently while the user reads the briefing
    void checkBackendHealth();
  }, []);

  useEffect(() => {
    if (!demoMenuOpen) return;
    const onOutsideClick = (e: MouseEvent) => {
      if (demoDropdownRef.current && !demoDropdownRef.current.contains(e.target as Node)) {
        setDemoMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutsideClick);
    return () => document.removeEventListener('mousedown', onOutsideClick);
  }, [demoMenuOpen]);

  const handleByokSubmit = async (params: {
    apiKey: string;
    instanceCrn?: string;
    numPatterns: number;
    shotsPerPattern: number;
  }) => {
    setByokState({
      step: 'authenticating',
      jobId: null,
      ibmJobId: null,
      backend: null,
      error: null,
      numPatterns: params.numPatterns,
      shotsPerPattern: params.shotsPerPattern,
    });

    try {
      const res = await submitIbmJob({
        api_key: params.apiKey,
        instance_crn: params.instanceCrn,
        num_patterns: params.numPatterns,
        shots_per_pattern: params.shotsPerPattern,
      });

      setByokState({
        step: 'authenticating',
        jobId: res.job_id,
        ibmJobId: null,
        backend: res.backend ?? null,
        error: null,
        numPatterns: res.num_patterns,
        shotsPerPattern: res.shots_per_pattern,
      });
    } catch (err) {
      setByokState((prev) => ({
        ...prev,
        step: 'error',
        error: err instanceof Error ? err.message : 'Failed to connect to backend.',
      }));
    }
  };

  useEffect(() => {
    const jobId = byokState.jobId;
    const isPollingStep =
      byokState.step === 'authenticating' ||
      byokState.step === 'selecting_qpu' ||
      byokState.step === 'transpiling' ||
      byokState.step === 'submitting' ||
      byokState.step === 'queued' ||
      byokState.step === 'running';

    if (!jobId || !isPollingStep) {
      return;
    }

    let cancelled = false;
    let consecutiveErrors = 0;
    const interval = setInterval(async () => {
      try {
        const statusRes = await pollIbmJobStatus(jobId);
        if (cancelled) return;
        consecutiveErrors = 0;

        const upper = statusRes.status.toUpperCase();
        if (
          upper === 'AUTHENTICATING' ||
          upper === 'SELECTING_QPU' ||
          upper === 'TRANSPILING' ||
          upper === 'SUBMITTING' ||
          upper === 'QUEUED' ||
          upper === 'RUNNING'
        ) {
          setByokState((prev) => ({
            ...prev,
            step: upper.toLowerCase() as ByokJobState['step'],
            backend: statusRes.backend ?? prev.backend,
            ibmJobId: statusRes.ibmJobId ?? prev.ibmJobId,
          }));
        } else if (upper === 'DONE' && statusRes.deck) {
          clearInterval(interval);
          setShotDeck(statusRes.deck);
          setQuantumMode('byok');
          deckCursorRef.current = { roundIdx: 0, shotIdx: 0 };
          patternShotCursorRef.current = {};
          setShotsDealtCount(0);
          setByokState((prev) => ({
            ...prev,
            step: 'done',
            ibmJobId: statusRes.deck?.metadata.job_id ?? prev.ibmJobId,
            backend: statusRes.deck?.metadata.backend ?? prev.backend,
          }));

          const firstDealt = statusRes.deck.rounds[0];
          const attackMask = firstDealt.attack_mask;
          const shotMask = firstDealt.shots[0];
          deckCursorRef.current = {
            roundIdx: firstDealt.shots.length > 1 ? 0 : 1 % statusRes.deck.rounds.length,
            shotIdx: firstDealt.shots.length > 1 ? 1 : 0,
          };
          setShotsDealtCount(1);

          const token = ++runTokenRef.current;
          setIsBusy(true);
          setFastMode(false);
          const cOut = solveClassical(attackMask);
          const qOut = evaluateHardwareShot(attackMask, shotMask);
          const roundObj: ActiveRoundState = {
            roundNumber: statsRef.current.rounds + 1,
            attackMask,
            hits: countOnes(attackMask),
            classical: cOut,
            quantum: qOut,
            sourceLabel: `LIVE HARDWARE DATA: ${statusRes.deck.metadata.backend}`,
          };
          setActiveRound(roundObj);
          setPhase('strike');
          await sleep(PHASE_MS);
          if (runTokenRef.current !== token) return;
          setPhase('decide');
          await sleep(PHASE_MS);
          if (runTokenRef.current !== token) return;
          setPhase('flip');
          await sleep(PHASE_MS);
          if (runTokenRef.current !== token) return;
          setPhase('outcome');
          recordRoundOutcome(roundObj);
          await sleep(PHASE_MS);
          if (runTokenRef.current === token) setIsBusy(false);
        } else if (upper === 'ERROR' || upper === 'CANCELLED') {
          clearInterval(interval);
          setByokState((prev) => ({
            ...prev,
            step: upper === 'ERROR' ? 'error' : 'idle',
            error: statusRes.error ?? 'IBM Quantum job was cancelled or failed.',
          }));
        }
      } catch (err) {
        if (!cancelled) {
          consecutiveErrors += 1;
          if (consecutiveErrors >= 3) {
            setByokState((prev) => ({
              ...prev,
              step: 'error',
              error: err instanceof Error ? err.message : 'Lost connection while polling IBM status.',
            }));
          }
        }
      }
    }, 2500);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [byokState.jobId, byokState.step, recordRoundOutcome]);

  const handleCancelByok = async () => {
    if (byokState.jobId) {
      await cancelIbmJob(byokState.jobId);
    }
    setByokState((prev) => ({ ...prev, step: 'idle', jobId: null, ibmJobId: null, error: null }));
  };

  const handleLaunchSingle = () => {
    if (isBusy) return;
    void runSingleAnimatedRound();
  };

  const displayAngles = useMemo(() => {
    if (!activeRound || phase === 'idle') {
      return {
        attackMask: '0000000000',
        classicalDeg: 0,
        classicalNorm: 0 as 0 | 90 | 180 | 270,
        quantumDeg: 0,
        quantumNorm: 0 as 0 | 90 | 180 | 270,
        compassDeg: 0,
      };
    }

    const baseHitDeg = activeRound.hits * 90;
    const isFlippedPhase = phase === 'flip' || phase === 'outcome';
    const cDeg = isFlippedPhase ? baseHitDeg + activeRound.classical.flips * 180 : baseHitDeg;
    const qDeg = isFlippedPhase ? baseHitDeg + activeRound.quantum.flips * 180 : baseHitDeg;

    return {
      attackMask: activeRound.attackMask,
      classicalDeg: cDeg,
      classicalNorm: (((cDeg % 360) + 360) % 360) as 0 | 90 | 180 | 270,
      quantumDeg: qDeg,
      quantumNorm: (((qDeg % 360) + 360) % 360) as 0 | 90 | 180 | 270,
      compassDeg: baseHitDeg,
    };
  }, [activeRound, phase]);

  const quantumBadgeText = useMemo(() => {
    if (quantumMode === 'byok' && shotDeck) {
      return `LIVE HARDWARE DATA: ${shotDeck.metadata.backend}`;
    }
    return 'DEMO ~84%';
  }, [quantumMode, shotDeck]);

  if (stage === 'briefing') {
    return (
      <div className="min-h-screen warzone-backdrop text-stone-100">
        <StoryBriefing onEnterArena={() => setStage('arena')} />
      </div>
    );
  }

  return (
    <div className="relative min-h-screen warzone-backdrop text-stone-100 pb-10">
      {/* Visible Battlefield Backdrop */}
      <div className="pointer-events-none fixed inset-0 z-0">
        <img
          src="/images/arena-warzone-bg.jpg"
          alt=""
          className="h-full w-full object-cover opacity-85"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/35 via-black/15 to-black/45" />
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(163,177,138,0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(163,177,138,0.14) 1px, transparent 1px)',
            backgroundSize: '56px 56px',
          }}
        />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-3 sm:px-6 pt-4 space-y-4">
        {/* Clean Warzone Command Header */}
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-500/30 pb-3">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg border border-amber-500/45 bg-amber-500/15 backdrop-blur-sm flex items-center justify-center">
              <Crosshair className="w-5 h-5 text-amber-400" />
            </div>
            <h1 className="text-lg sm:text-2xl font-extrabold tracking-tight text-white drop-shadow">
              Quantum Computer in Warzone
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setStage('briefing')}
              className="rounded-lg border border-stone-600/70 bg-stone-950/60 hover:border-amber-400/60 hover:text-amber-200 px-3 py-2 text-xs font-medium text-stone-200 backdrop-blur-sm transition-colors"
            >
              Briefing
            </button>
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-2 rounded-lg border border-stone-600/70 bg-stone-950/60 hover:border-cyan-400/60 hover:text-cyan-200 px-3.5 py-2 text-xs font-semibold text-stone-100 backdrop-blur-sm transition-colors"
            >
              <BookOpen className="w-4 h-4 text-cyan-400" />
              The Physics Behind
            </button>
          </div>
        </header>

        {/* Streamlined Top Command Bar */}
        <div className="relative z-20 tactical-panel rounded-2xl p-3 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            {/* First Button: Demo (~84%) + Arrow-down attack count selector */}
            <div ref={demoDropdownRef} className="relative inline-flex">
              <button
                type="button"
                disabled={isBusy}
                onClick={() => runDemoWithCount(demoAttackCount)}
                className={`inline-flex items-center gap-1.5 rounded-l-lg border border-r-0 px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors disabled:opacity-45 ${
                  quantumMode === 'demo'
                    ? 'border-cyan-400 bg-cyan-500/25 text-cyan-100 shadow-[0_0_16px_rgba(6,182,212,0.2)]'
                    : 'border-stone-700 bg-stone-900/80 text-stone-200 hover:border-cyan-400/50 hover:text-cyan-200'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                Demo ({demoAttackCount} {demoAttackCount === 1 ? 'Attack' : 'Attacks'})
              </button>
              <button
                type="button"
                disabled={isBusy}
                aria-label="Choose how many Demo attacks to run"
                onClick={() => setDemoMenuOpen((o) => !o)}
                className={`inline-flex items-center justify-center rounded-r-lg border px-2 py-2 transition-colors disabled:opacity-45 ${
                  quantumMode === 'demo'
                    ? 'border-cyan-400 bg-cyan-500/20 text-cyan-100 hover:bg-cyan-500/35'
                    : 'border-stone-700 bg-stone-900/90 text-stone-300 hover:border-cyan-400/50 hover:text-cyan-200'
                }`}
              >
                <ChevronDown className="w-4 h-4" />
              </button>

              {demoMenuOpen && (
                <div className="absolute left-0 top-full mt-1.5 w-48 rounded-xl border border-stone-700 bg-[#0D100C]/95 backdrop-blur-md p-1.5 shadow-2xl z-30">
                  <div className="px-2.5 py-1 text-[10px] font-mono uppercase tracking-wider text-stone-400">
                    Demo Attacks
                  </div>
                  {DEMO_ATTACK_OPTIONS.map((cnt) => (
                    <button
                      key={cnt}
                      type="button"
                      onClick={() => runDemoWithCount(cnt)}
                      className={`w-full flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                        demoAttackCount === cnt
                          ? 'bg-cyan-500/20 text-cyan-200'
                          : 'text-stone-200 hover:bg-stone-800/80'
                      }`}
                    >
                      <span>{cnt} {cnt === 1 ? 'Attack (Animated)' : 'Attacks'}</span>
                      <span className="text-[10px] font-mono text-stone-400">~84%</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              disabled={isBusy}
              onClick={handleLaunchSingle}
              className="inline-flex items-center gap-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-45 disabled:pointer-events-none px-4 py-2 text-xs sm:text-sm font-bold text-stone-950 shadow-[0_0_20px_rgba(245,158,11,0.28)] transition-all"
            >
              <Play className="w-4 h-4 fill-current" />
              {totalRounds === 0 ? '1st Attack' : 'Next Attack'}
            </button>

            <button
              type="button"
              disabled={isBusy}
              onClick={() => void runFastAttacks(FAST_BATCH_COUNT)}
              className="inline-flex items-center gap-2 rounded-lg border border-cyan-500/45 bg-cyan-500/15 hover:bg-cyan-500/25 disabled:opacity-45 disabled:pointer-events-none px-3.5 py-2 text-xs sm:text-sm font-semibold text-cyan-200 transition-colors"
            >
              <Zap className="w-4 h-4 text-cyan-400" />
              50 Attacks (Fast Mode)
            </button>

            <button
              type="button"
              onClick={resetAllScores}
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-700 bg-stone-900/70 hover:border-stone-500 px-3 py-2 text-xs sm:text-sm font-medium text-stone-300 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Scores
            </button>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-md border border-stone-800 bg-stone-950/90 px-2.5 py-1 text-[11px] font-mono text-stone-300">
            <Activity className={`w-3.5 h-3.5 ${isBusy ? 'text-amber-400 animate-pulse' : 'text-stone-500'}`} />
            {phase === 'idle' && 'STANDBY'}
            {phase === 'strike' && '1/4 ENEMY STRIKE (+90°/HIT)'}
            {phase === 'decide' && '2/4 BUNKER DECISIONS'}
            {phase === 'flip' && '3/4 APPLYING 180° FLIPS'}
            {phase === 'outcome' && '4/4 IGNITION'}
          </span>
        </div>

        {/* Split-Screen Battle Arena */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* LEFT: CLASSICAL SUPERCOMPUTER */}
          <div className="tactical-panel rounded-2xl p-4 sm:p-5 border-t-2 border-t-amber-500/80 flex flex-col justify-between space-y-2">
            <div>
              <div className="min-h-[28px] flex flex-wrap items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2">
                  <Cpu className="w-4 h-4 text-amber-400" />
                  <h2 className="text-sm sm:text-base font-bold text-white tracking-tight">
                    CLASSICAL SUPERCOMPUTER
                  </h2>
                </div>
                <span className="rounded border border-rose-500/50 bg-rose-500/10 px-2 py-0.5 text-[10px] font-mono font-bold text-rose-300">
                  OPTIMAL CLASSICAL LIMIT: 53.1%
                </span>
              </div>

              {/* Compact Phase Banner */}
              <div className="h-7 mb-1 flex items-center justify-center">
                <AnimatePresence mode="wait">
                  {phase === 'decide' && (
                    <motion.span
                      key="c-decide"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="rounded border border-amber-500/40 bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-mono font-bold text-amber-200"
                    >
                      NO RADIO — RUNNING PRE-AGREED PLAYBOOK
                    </motion.span>
                  )}
                  {phase === 'outcome' && activeRound && (
                    <motion.span
                      key="c-outcome"
                      initial={{ opacity: 0, scale: 0.92 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0 }}
                      className={`inline-flex items-center gap-1.5 rounded border px-3 py-0.5 text-xs font-mono font-extrabold ${
                        activeRound.classical.won
                          ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300'
                          : 'border-rose-500 bg-rose-500/20 text-rose-300'
                      }`}
                    >
                      {activeRound.classical.won ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" /> CLEAN LAUNCH
                        </>
                      ) : (
                        <>
                          <Flame className="w-3.5 h-3.5" /> SILO CRASH
                        </>
                      )}
                    </motion.span>
                  )}
                </AnimatePresence>
              </div>

              <BunkerRingArena
                mode="classical"
                attackMask={displayAngles.attackMask}
                responseMask={activeRound?.classical.responseMask}
                phase={phase}
                missileAngleDeg={displayAngles.classicalDeg}
                normalizedAngle={displayAngles.classicalNorm}
                won={activeRound?.classical.won}
                playbook={activeRound?.classical.playbook}
                fastMode={fastMode}
              />
            </div>

            <div className="pt-2 border-t border-stone-800/80 flex items-center justify-between gap-2 text-[11px] font-mono">
              <div className="flex items-center gap-1.5 text-amber-200/85">
                <span className="inline-block w-2 h-2 rounded-full bg-amber-400" />
                {activeRound?.classical.playbook
                  ? `Playbook: ${activeRound.classical.playbook.map((i) => `B${i + 1}`).join(', ')}`
                  : '5-bunker local playbook'}
              </div>
              <div className="font-bold text-amber-300">
                WINS {classicalWins}/{totalRounds}
              </div>
            </div>
          </div>

          {/* RIGHT: IBM QUANTUM PROCESSOR */}
          <div className="tactical-panel rounded-2xl p-4 sm:p-5 border-t-2 border-t-cyan-400/80 flex flex-col justify-between space-y-2">
            <div>
              <div className="min-h-[28px] flex flex-wrap items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-cyan-400" />
                  <h2 className="text-sm sm:text-base font-bold text-white tracking-tight">
                    IBM QUANTUM PROCESSOR
                  </h2>
                </div>
                <span
                  className={`rounded border px-2 py-0.5 text-[10px] font-mono font-bold ${
                    hasLoadedDeck
                      ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
                      : 'border-cyan-400/50 bg-cyan-500/15 text-cyan-200'
                  }`}
                >
                  {quantumBadgeText}
                </span>
              </div>

              {/* Compact Phase Banner */}
              <div className="h-7 mb-1 flex items-center justify-center">
                <AnimatePresence mode="wait">
                  {phase === 'strike' && (
                    <motion.span
                      key="q-strike"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="rounded border border-violet-500/40 bg-violet-500/15 px-2.5 py-0.5 text-[10px] font-mono font-bold text-violet-200"
                    >
                      S-GATE (+90°) TICKING SHARED COMPASS
                    </motion.span>
                  )}
                  {phase === 'decide' && (
                    <motion.span
                      key="q-decide"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="rounded border border-cyan-500/40 bg-cyan-500/15 px-2.5 py-0.5 text-[10px] font-mono font-bold text-cyan-200"
                    >
                      WAVE INTERFERENCE (H GATE)
                    </motion.span>
                  )}
                  {phase === 'outcome' && activeRound && (
                    <motion.div
                      key="q-outcome"
                      initial={{ opacity: 0, scale: 0.92 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0 }}
                      className="flex flex-wrap items-center justify-center gap-1.5"
                    >
                      <span
                        className={`inline-flex items-center gap-1.5 rounded border px-3 py-0.5 text-xs font-mono font-extrabold ${
                          activeRound.quantum.won
                            ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300'
                            : 'border-rose-500 bg-rose-500/20 text-rose-300'
                        }`}
                      >
                        {activeRound.quantum.won ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" /> CLEAN LAUNCH
                          </>
                        ) : (
                          <>
                            <Flame className="w-3.5 h-3.5" /> SILO CRASH
                          </>
                        )}
                      </span>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <BunkerRingArena
                mode="quantum"
                attackMask={displayAngles.attackMask}
                responseMask={activeRound?.quantum.responseMask}
                phase={phase}
                missileAngleDeg={displayAngles.quantumDeg}
                normalizedAngle={displayAngles.quantumNorm}
                won={activeRound?.quantum.won}
                noiseGlitch={activeRound?.quantum.noiseGlitch}
                fastMode={fastMode}
                compassAngleDeg={displayAngles.compassDeg}
              />

              {/* Direct Live IBM Key Entry placed below the ring so both rockets stay horizontally aligned */}
              {shotDeck && quantumMode === 'demo' && (
                <div className="mt-3 flex items-center justify-between gap-2 rounded-lg border border-emerald-500/35 bg-emerald-950/35 px-3 py-1.5 text-[11px]">
                  <span className="text-emerald-200">
                    Loaded shots ready from <strong>{shotDeck.metadata.backend}</strong>.
                  </span>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => setQuantumMode('byok')}
                    className="rounded border border-emerald-400/60 bg-emerald-500/20 px-2 py-0.5 font-semibold text-emerald-100 hover:bg-emerald-500/30"
                  >
                    Use Live Hardware Shots
                  </button>
                </div>
              )}

              <ByokDrawer
                jobState={byokState}
                onSubmit={handleByokSubmit}
                onCancel={handleCancelByok}
                onSwitchBack={() =>
                  setByokState((prev) => ({ ...prev, step: 'idle', error: null }))
                }
              />
            </div>

            <div className="pt-2 border-t border-stone-800/80 flex items-center justify-between gap-2 text-[11px] font-mono">
              <div className="text-cyan-200/85">
                {hasLoadedDeck && shotDeck
                  ? `Deck: ${shotsDealtCount} / ${shotDeck.totalShots} shots`
                  : '10-qubit GHZ ring'}
              </div>
              <div className="font-bold text-cyan-300">
                WINS {quantumWins}/{totalRounds}
              </div>
            </div>
          </div>
        </div>

        <AnalyticsStrip
          totalRounds={totalRounds}
          classicalWins={classicalWins}
          quantumWins={quantumWins}
          history={history}
        />
      </div>

      <PhysicsModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        activeDeck={shotDeck}
      />
    </div>
  );
}

export default App;
