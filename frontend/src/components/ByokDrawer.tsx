import React, { useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  KeyRound,
  Loader2,
  Lock,
  Play,
  XCircle,
} from 'lucide-react';
import type { ByokJobState } from '../types/game';

interface ByokDrawerProps {
  jobState: ByokJobState;
  onSubmit: (params: {
    apiKey: string;
    instanceCrn?: string;
    numPatterns: number;
    shotsPerPattern: number;
  }) => void;
  onCancel: () => void;
  onSwitchBack: () => void;
}

const PRESET_BATCHES = [
  { label: '10 patterns × 32 shots = 320 rounds', patterns: 10, shots: 32 },
  { label: '25 attack patterns × 64 shots = 1,600 rounds', patterns: 25, shots: 64 },
  { label: '40 patterns × 128 shots = 5,120 rounds (Largest)', patterns: 40, shots: 128 },
];

export const ByokDrawer: React.FC<ByokDrawerProps> = ({
  jobState,
  onSubmit,
  onCancel,
  onSwitchBack,
}) => {
  const [apiKey, setApiKey] = useState('');
  const [instanceCrn, setInstanceCrn] = useState('');
  const [showCrn, setShowCrn] = useState(false);
  const [showBatch, setShowBatch] = useState(false);
  const [selectedBatchIdx, setSelectedBatchIdx] = useState(2);
  const [copiedId, setCopiedId] = useState(false);

  const isRunningJob =
    jobState.step === 'authenticating' ||
    jobState.step === 'selecting_qpu' ||
    jobState.step === 'transpiling' ||
    jobState.step === 'submitting' ||
    jobState.step === 'queued' ||
    jobState.step === 'running';

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!apiKey.trim() || isRunningJob) return;
    const preset = PRESET_BATCHES[selectedBatchIdx];
    onSubmit({
      apiKey: apiKey.trim(),
      instanceCrn: instanceCrn.trim() || undefined,
      numPatterns: preset.patterns,
      shotsPerPattern: preset.shots,
    });
  };

  const displayJobId = jobState.ibmJobId || null;

  const copyJobId = () => {
    if (!displayJobId) return;
    navigator.clipboard.writeText(displayJobId).then(() => {
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 1800);
    });
  };

  const activeStepNumber =
    jobState.step === 'authenticating' ||
    jobState.step === 'selecting_qpu' ||
    jobState.step === 'transpiling' ||
    jobState.step === 'submitting'
      ? 1
      : jobState.step === 'queued'
        ? 2
        : jobState.step === 'running'
          ? 3
          : jobState.step === 'done'
            ? 4
            : 0;

  const step1Label =
    jobState.step === 'authenticating'
      ? '1. Connecting to IBM Cloud...'
      : jobState.step === 'selecting_qpu'
        ? '1. Finding least-busy QPU...'
        : jobState.step === 'transpiling'
          ? `1. Transpiling for ${jobState.backend || 'QPU'}...`
          : jobState.step === 'submitting'
            ? `1. Uploading to ${jobState.backend || 'QPU'}...`
            : '1. Transpiled 10-Qubit GHZ Circuits';

  return (
    <div className="mt-3 rounded-xl border border-cyan-500/30 bg-stone-950/65 p-3.5 text-xs space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-semibold text-cyan-200">
          <KeyRound className="w-4 h-4 text-cyan-400" />
          <span>Run Live on Real IBM Quantum Hardware (BYOK)</span>
        </div>
        <a
          href="https://quantum.cloud.ibm.com"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 text-[11px] text-cyan-400 hover:underline"
        >
          Get API Key
          <ExternalLink className="w-3 h-3" />
        </a>
      </div>

      {!isRunningJob && jobState.step !== 'done' && (
        <form onSubmit={handleFormSubmit} className="space-y-2.5">
          <div>
            <label className="block text-[11px] font-medium text-slate-300 mb-1">
              IBM Cloud API Key{' '}
              <span className="text-slate-500 font-normal">
                (Copy from quantum.cloud.ibm.com → API Keys)
              </span>
            </label>
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="Paste your IBM Cloud API key..."
              autoComplete="off"
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-mono text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
            />
          </div>

          <div>
            <button
              type="button"
              onClick={() => setShowCrn((v) => !v)}
              className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-slate-200"
            >
              {showCrn ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              Instance CRN (Optional — auto-selects your Open Plan instance if left blank)
            </button>
            {showCrn && (
              <input
                type="text"
                value={instanceCrn}
                onChange={(e) => setInstanceCrn(e.target.value)}
                placeholder="crn:v1:bluemix:public:quantum-computing:..."
                className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-mono text-slate-100 placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
              />
            )}
          </div>

          <div>
            <button
              type="button"
              onClick={() => setShowBatch((v) => !v)}
              className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-slate-200"
            >
              {showBatch ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              Batch Size (Optional — defaults to largest: {PRESET_BATCHES[selectedBatchIdx].patterns}×{PRESET_BATCHES[selectedBatchIdx].shots})
            </button>
            {showBatch && (
              <select
                value={selectedBatchIdx}
                onChange={(e) => setSelectedBatchIdx(Number(e.target.value))}
                className="mt-1.5 w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-100 focus:border-cyan-400 focus:outline-none"
              >
                {PRESET_BATCHES.map((b, idx) => (
                  <option key={b.label} value={idx}>
                    {b.label}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="flex items-start gap-2 rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1.5 text-[11px] text-emerald-200">
            <Lock className="w-3.5 h-3.5 shrink-0 mt-0.5 text-emerald-400" />
            <span>
              Used strictly in memory to submit your IBM job. Never stored, logged, or saved to disk.
            </span>
          </div>

          {jobState.step === 'error' && jobState.error && (
            <div className="rounded-lg border border-rose-500/40 bg-rose-950/60 px-2.5 py-2 text-[11px] text-rose-200 flex items-start gap-2">
              <XCircle className="w-4 h-4 shrink-0 text-rose-400 mt-0.5" />
              <span>{jobState.error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={!apiKey.trim()}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-cyan-500 to-violet-500 hover:brightness-110 disabled:opacity-40 disabled:pointer-events-none px-4 py-2 text-xs font-bold text-slate-950 transition-all"
          >
            <Play className="w-3.5 h-3.5" />
            Connect &amp; Run Live Batch on IBM QPU
          </button>
        </form>
      )}

      {(isRunningJob || jobState.step === 'done') && (
        <div className="space-y-2.5">
          {/* Job ID + Cancel */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-900/70 px-2.5 py-1.5">
            <div className="flex items-center gap-2 font-mono text-[11px]">
              <span className="text-slate-400">JOB ID:</span>
              <span className="text-cyan-300">{displayJobId ?? 'Preparing...'}</span>
              {displayJobId && (
                <button
                  type="button"
                  onClick={copyJobId}
                  className="text-slate-400 hover:text-white"
                  title="Copy Job ID"
                >
                  <Copy className="w-3 h-3" />
                </button>
              )}
              {copiedId && <span className="text-emerald-400 text-[10px]">Copied</span>}
            </div>

            {isRunningJob ? (
              <button
                type="button"
                onClick={onCancel}
                className="text-[11px] text-rose-300 hover:text-rose-200 underline"
              >
                Cancel / Switch Back
              </button>
            ) : (
              <button
                type="button"
                onClick={onSwitchBack}
                className="text-[11px] text-cyan-300 hover:text-cyan-200 underline"
              >
                Run Another Job
              </button>
            )}
          </div>

          {/* 4-Step Live Queue Telemetry Stepper */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
            {[
              { num: 1, label: step1Label },
              { num: 2, label: `2. Queued on ${jobState.backend || 'IBM QPU'}` },
              { num: 3, label: '3. Executing on Superconducting QPU' },
              { num: 4, label: '4. Real Shots Received!' },
            ].map((s) => {
              const completed = activeStepNumber > s.num || jobState.step === 'done';
              const active = activeStepNumber === s.num && jobState.step !== 'done';
              return (
                <div
                  key={s.num}
                  className={`rounded-lg border px-2 py-1.5 text-[10px] leading-tight flex items-start gap-1.5 ${
                    completed
                      ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200'
                      : active
                        ? 'border-cyan-400/60 bg-cyan-500/15 text-cyan-200'
                        : 'border-slate-800 bg-slate-900/50 text-slate-500'
                  }`}
                >
                  {completed ? (
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-400 mt-0.5" />
                  ) : active ? (
                    <Loader2 className="w-3.5 h-3.5 shrink-0 text-cyan-400 animate-spin mt-0.5" />
                  ) : (
                    <span className="w-3.5 h-3.5 shrink-0 rounded-full border border-slate-700 mt-0.5" />
                  )}
                  <span>{s.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
