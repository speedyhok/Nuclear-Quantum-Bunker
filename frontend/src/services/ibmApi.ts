import type { ShotDeck } from '../types/game';
import { parseShotDeck } from '../utils/gameLogic';

const rawApiUrl = (import.meta.env.VITE_API_URL as string | undefined)
  ?.trim()
  .replace(/\/+$/, '');
const API_BASE = rawApiUrl
  ? /^https?:\/\//i.test(rawApiUrl)
    ? rawApiUrl
    : `https://${rawApiUrl}`
  : 'http://localhost:8000';

export interface SubmitIbmPayload {
  api_key: string;
  instance_crn?: string;
  num_patterns: number;
  shots_per_pattern: number;
}

export interface SubmitIbmResponse {
  job_id: string;
  backend: string | null;
  qubits_used: number[];
  status: string;
  num_patterns: number;
  shots_per_pattern: number;
}

export interface StatusIbmResponse {
  job_id?: string;
  ibm_job_id?: string | null;
  status:
    | 'AUTHENTICATING'
    | 'SELECTING_QPU'
    | 'TRANSPILING'
    | 'SUBMITTING'
    | 'QUEUED'
    | 'RUNNING'
    | 'DONE'
    | 'ERROR'
    | 'CANCELLED'
    | string;
  backend?: string | null;
  error?: string | null;
  data?: unknown;
}

async function parseErrorDetail(res: Response): Promise<string> {
  try {
    const body = (await res.json()) as { detail?: string };
    if (body?.detail) return body.detail;
  } catch {
    // ignore JSON parse failure
  }
  return `Server responded with status ${res.status}`;
}

export async function checkBackendHealth(): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE}/api/health`, { method: 'GET' });
    if (!res.ok) return false;
    const data = (await res.json()) as { status?: string };
    return data.status === 'ok';
  } catch {
    return false;
  }
}

export async function submitIbmJob(payload: SubmitIbmPayload): Promise<SubmitIbmResponse> {
  const res = await fetch(`${API_BASE}/api/ibm/submit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      api_key: payload.api_key,
      instance_crn: payload.instance_crn?.trim() || null,
      num_patterns: payload.num_patterns,
      shots_per_pattern: payload.shots_per_pattern,
    }),
  });

  if (!res.ok) {
    throw new Error(await parseErrorDetail(res));
  }

  return (await res.json()) as SubmitIbmResponse;
}

export async function pollIbmJobStatus(
  jobId: string
): Promise<{
  status: string;
  backend?: string | null;
  ibmJobId?: string | null;
  error?: string | null;
  deck?: ShotDeck;
}> {
  const res = await fetch(`${API_BASE}/api/ibm/status/${encodeURIComponent(jobId)}`);
  if (!res.ok) {
    throw new Error(await parseErrorDetail(res));
  }

  const raw = (await res.json()) as StatusIbmResponse;
  if (raw.status === 'DONE' && raw.data) {
    const deck = parseShotDeck(raw.data);
    return {
      status: 'DONE',
      backend: deck.metadata.backend,
      ibmJobId: deck.metadata.job_id,
      deck,
    };
  }

  return {
    status: raw.status,
    backend: raw.backend ?? null,
    ibmJobId: raw.ibm_job_id ?? null,
    error: raw.error ?? null,
  };
}

export async function cancelIbmJob(jobId: string): Promise<void> {
  await fetch(`${API_BASE}/api/ibm/cancel/${encodeURIComponent(jobId)}`, {
    method: 'POST',
  }).catch(() => undefined);
}
