export type QuantumMode = 'demo' | 'byok';

export type AnimationPhase = 'idle' | 'strike' | 'decide' | 'flip' | 'outcome';

export interface ShotDeckMetadata {
  backend: string;
  job_id: string;
  timestamp: string;
  num_qubits: number;
  qubits_used: number[];
}

export interface ShotDeckRound {
  attack_mask: string;
  shots: string[];
}

export interface ShotDeck {
  metadata: ShotDeckMetadata;
  rounds: ShotDeckRound[];
  totalShots: number;
  overallWinRate: number;
}

export interface SideOutcome {
  responseMask: string;
  flips: number;
  finalAngle: number;
  won: boolean;
  noiseGlitch?: boolean;
  playbook?: number[];
}

export interface ActiveRoundState {
  roundNumber: number;
  attackMask: string;
  hits: number;
  classical: SideOutcome;
  quantum: SideOutcome;
  sourceLabel: string;
}

export interface RoundHistoryPoint {
  round: number;
  classicalRate: number;
  quantumRate: number;
  ceiling: number;
}

export type ByokStep =
  | 'idle'
  | 'authenticating'
  | 'selecting_qpu'
  | 'transpiling'
  | 'submitting'
  | 'queued'
  | 'running'
  | 'done'
  | 'error';

export interface ByokJobState {
  step: ByokStep;
  jobId: string | null;
  ibmJobId: string | null;
  backend: string | null;
  error: string | null;
  numPatterns: number;
  shotsPerPattern: number;
}
