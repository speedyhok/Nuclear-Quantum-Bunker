import type { ShotDeck, ShotDeckRound, SideOutcome } from '../types/game';

export const CLASSICAL_CEILING_PCT = 53.125;
export const DEMO_QUANTUM_WIN_RATE = 0.844; // IBM Heron (ibm_fez) 10-qubit GHZ hardware accuracy

/**
 * Uniformly sample one of the 512 valid even-weight 10-bit attack masks.
 * Generates 9 independent random bits and sets the 10th bit to their XOR parity
 * so all 512 even-weight strings have identical 1/512 probability.
 */
export function generateEvenAttackMask(): string {
  const bits: number[] = [];
  let sum = 0;
  for (let i = 0; i < 9; i++) {
    const bit = Math.random() < 0.5 ? 0 : 1;
    bits.push(bit);
    sum += bit;
  }
  bits.push(sum % 2);
  return bits.join('');
}

export function countOnes(bitstring: string): number {
  let count = 0;
  for (let i = 0; i < bitstring.length; i++) {
    if (bitstring[i] === '1') count++;
  }
  return count;
}

export function computeFinalAngle(hits: number, flips: number): number {
  return (hits * 90 + flips * 180) % 360;
}

export function isWinningOutcome(hits: number, flips: number): boolean {
  return computeFinalAngle(hits, flips) === 0;
}

/**
 * Picks a random 5-bunker subset (out of 10) for the optimal classical playbook.
 */
export function pickClassicalPlaybook(): number[] {
  const indices = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = indices[i];
    indices[i] = indices[j];
    indices[j] = tmp;
  }
  return indices.slice(0, 5).sort((a, b) => a - b);
}

/**
 * Optimal local hidden-variable classical strategy (proven ceiling: 272/512 = 53.125%).
 * Pre-agreed 5 bunkers: "If hit, FLIP (1); else LEAVE (0)."
 * Remaining 5 bunkers: always LEAVE (0).
 */
export function solveClassical(attackMask: string, customPlaybook?: number[]): SideOutcome {
  const playbook = customPlaybook ?? pickClassicalPlaybook();
  const playbookSet = new Set(playbook);
  const responseBits: string[] = [];

  for (let i = 0; i < 10; i++) {
    if (playbookSet.has(i) && attackMask[i] === '1') {
      responseBits.push('1');
    } else {
      responseBits.push('0');
    }
  }

  const responseMask = responseBits.join('');
  const hits = countOnes(attackMask);
  const flips = countOnes(responseMask);
  const finalAngle = computeFinalAngle(hits, flips);

  return {
    responseMask,
    flips,
    finalAngle,
    won: finalAngle === 0,
    playbook,
  };
}

/**
 * Generates a uniformly random 10-bit string whose number of '1's has the target parity (0 or 1).
 */
function generateRandomBitstringWithParity(targetParity: 0 | 1): string {
  const bits: number[] = [];
  let sum = 0;
  for (let i = 0; i < 9; i++) {
    const bit = Math.random() < 0.5 ? 0 : 1;
    bits.push(bit);
    sum += bit;
  }
  const lastBit = (sum % 2 === targetParity) ? 0 : 1;
  bits.push(lastBit);
  return bits.join('');
}

/**
 * Verified Demo (~84.4%) Quantum solver modeling real IBM Heron 10-qubit GHZ statistics.
 * Every individual bunker still looks 50/50 random, just like real GHZ measurement.
 */
export function solveQuantumDemo(attackMask: string): SideOutcome {
  const hits = countOnes(attackMask);
  const winningParity = ((hits / 2) % 2) as 0 | 1;
  const isWinRound = Math.random() < DEMO_QUANTUM_WIN_RATE;

  let responseMask = generateRandomBitstringWithParity(winningParity);
  if (!isWinRound) {
    // Flip one random qubit's readout to simulate cryogenic decoherence / readout error
    const glitchIdx = Math.floor(Math.random() * 10);
    const chars = responseMask.split('');
    chars[glitchIdx] = chars[glitchIdx] === '1' ? '0' : '1';
    responseMask = chars.join('');
  }

  const flips = countOnes(responseMask);
  const finalAngle = computeFinalAngle(hits, flips);

  return {
    responseMask,
    flips,
    finalAngle,
    won: finalAngle === 0,
    noiseGlitch: !isWinRound,
  };
}

/**
 * Entanglement OFF (~50%): simulates removing CNOT entangling gates.
 * Each bunker flips an independent coin.
 */
export function solveQuantumUnentangled(attackMask: string): SideOutcome {
  const bits: string[] = [];
  for (let i = 0; i < 10; i++) {
    bits.push(Math.random() < 0.5 ? '1' : '0');
  }
  const responseMask = bits.join('');
  const hits = countOnes(attackMask);
  const flips = countOnes(responseMask);
  const finalAngle = computeFinalAngle(hits, flips);

  return {
    responseMask,
    flips,
    finalAngle,
    won: finalAngle === 0,
    noiseGlitch: false,
  };
}

/**
 * Evaluates a real 10-bit hardware shot against an attack mask.
 */
export function evaluateHardwareShot(attackMask: string, shotMask: string): SideOutcome {
  const hits = countOnes(attackMask);
  const flips = countOnes(shotMask);
  const finalAngle = computeFinalAngle(hits, flips);
  return {
    responseMask: shotMask,
    flips,
    finalAngle,
    won: finalAngle === 0,
    noiseGlitch: finalAngle !== 0,
  };
}

function isTenBitString(val: unknown): val is string {
  return typeof val === 'string' && /^[01]{10}$/.test(val);
}

/**
 * Validates and summarizes an IBM GHZ shot deck JSON document.
 */
export function parseShotDeck(raw: unknown): ShotDeck {
  if (!raw || typeof raw !== 'object') {
    throw new Error('JSON must be an object with metadata and rounds.');
  }

  const obj = raw as Record<string, unknown>;
  const metaRaw = obj.metadata as Record<string, unknown> | undefined;
  const roundsRaw = obj.rounds;

  if (!metaRaw || typeof metaRaw !== 'object') {
    throw new Error('Missing "metadata" object in JSON.');
  }
  if (!Array.isArray(roundsRaw) || roundsRaw.length === 0) {
    throw new Error('Missing or empty "rounds" array in JSON.');
  }

  const rounds: ShotDeckRound[] = [];
  let totalShots = 0;
  let totalWins = 0;

  for (const r of roundsRaw) {
    if (!r || typeof r !== 'object') continue;
    const roundObj = r as Record<string, unknown>;
    const attackMask = roundObj.attack_mask;
    const shots = roundObj.shots;

    if (!isTenBitString(attackMask)) {
      throw new Error(`Invalid attack_mask "${String(attackMask)}": expected 10 binary digits.`);
    }
    if (countOnes(attackMask) % 2 !== 0) {
      throw new Error(`Invalid attack_mask "${attackMask}": must have an even number of hits.`);
    }
    if (!Array.isArray(shots) || shots.length === 0) {
      throw new Error(`Round for ${attackMask} has no shots.`);
    }

    const validShots: string[] = [];
    const hits = countOnes(attackMask);
    for (const s of shots) {
      if (!isTenBitString(s)) {
        throw new Error(`Invalid shot bitstring "${String(s)}" in round ${attackMask}.`);
      }
      validShots.push(s);
      totalShots++;
      if (isWinningOutcome(hits, countOnes(s))) {
        totalWins++;
      }
    }

    rounds.push({
      attack_mask: attackMask,
      shots: validShots,
    });
  }

  const qubitsRaw = Array.isArray(metaRaw.qubits_used)
    ? metaRaw.qubits_used.map((n) => Number(n)).filter((n) => Number.isFinite(n))
    : [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

  return {
    metadata: {
      backend: typeof metaRaw.backend === 'string' ? metaRaw.backend : 'ibm_quantum_qpu',
      job_id: typeof metaRaw.job_id === 'string' ? metaRaw.job_id : 'unknown_job',
      timestamp: typeof metaRaw.timestamp === 'string' ? metaRaw.timestamp : new Date().toISOString(),
      num_qubits: typeof metaRaw.num_qubits === 'number' ? metaRaw.num_qubits : 10,
      qubits_used: qubitsRaw.length > 0 ? qubitsRaw : [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
    },
    rounds,
    totalShots,
    overallWinRate: totalShots > 0 ? (totalWins / totalShots) * 100 : 0,
  };
}
