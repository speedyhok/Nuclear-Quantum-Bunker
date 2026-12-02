from __future__ import annotations

import inspect
import os
import secrets
import threading
import time
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from qiskit import QuantumCircuit
from qiskit.transpiler.preset_passmanagers import generate_preset_pass_manager
from qiskit_ibm_runtime import QiskitRuntimeService

try:
    from qiskit_ibm_runtime.executor_sampler import Sampler
except ImportError:
    from qiskit_ibm_runtime import SamplerV2 as Sampler

MAX_ACTIVE_JOBS = 100
JOB_TTL_SECONDS = 2 * 60 * 60  # 2 hours

# In-memory registry of active IBM Runtime jobs.
# Stores ONLY non-sensitive metadata and the IBM job handle (never API keys).
ACTIVE_JOBS: Dict[str, Dict[str, Any]] = {}
JOBS_LOCK = threading.Lock()

app = FastAPI(
    title="Quantum Computer in Warzone API",
    description="10-Qubit GHZ Parity Game backend powered by Qiskit & IBM Quantum Runtime.",
    version="1.0.0",
)

cors_origins_raw = os.getenv("CORS_ORIGINS", "*").strip()
allow_origins = ["*"] if cors_origins_raw == "*" else [o.strip() for o in cors_origins_raw.split(",") if o.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allow_origins,
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


class SubmitJobRequest(BaseModel):
    api_key: str = Field(..., min_length=1, description="IBM Cloud API key (used strictly in memory)")
    instance_crn: Optional[str] = Field(default=None, description="Optional IBM Quantum instance CRN")
    num_patterns: int = Field(default=40)
    shots_per_pattern: int = Field(default=128)


def generate_even_attack_mask() -> str:
    """Uniformly sample one of the 512 even-weight 10-bit strings (9 random bits + XOR parity)."""
    bits = [secrets.randbelow(2) for _ in range(9)]
    parity = sum(bits) % 2
    bits.append(parity)
    return "".join(str(b) for b in bits)


def generate_unique_attack_masks(count: int) -> List[str]:
    """Generate `count` unique uniformly sampled even-weight 10-bit attack masks."""
    seen = set()
    masks: List[str] = []
    while len(masks) < count:
        mask = generate_even_attack_mask()
        if mask not in seen:
            seen.add(mask)
            masks.append(mask)
    return masks


def build_bunker_circuit(attack_mask: str) -> QuantumCircuit:
    qc = QuantumCircuit(10)
    # Center-out GHZ tree (CNOT depth 5 instead of 9 -> higher fidelity on real hardware)
    qc.h(4)
    qc.cx(4, 3); qc.cx(4, 5)
    qc.cx(3, 2); qc.cx(5, 6)
    qc.cx(2, 1); qc.cx(6, 7)
    qc.cx(1, 0); qc.cx(7, 8)
    qc.cx(8, 9)
    qc.barrier()
    # Enemy hits -> 90-degree phase twist (S gate)
    for idx, bit in enumerate(attack_mask):
        if bit == "1":
            qc.s(idx)
    qc.barrier()
    # Local interference + measurement
    qc.h(range(10))
    qc.measure_all()
    return qc


def _prune_expired_jobs() -> None:
    now = time.time()
    with JOBS_LOCK:
        expired = [
            jid for jid, entry in ACTIVE_JOBS.items()
            if now - entry.get("created_at", now) > JOB_TTL_SECONDS
        ]
        for jid in expired:
            ACTIVE_JOBS.pop(jid, None)

        while len(ACTIVE_JOBS) >= MAX_ACTIVE_JOBS:
            oldest_jid = min(ACTIVE_JOBS.keys(), key=lambda k: ACTIVE_JOBS[k].get("created_at", 0))
            ACTIVE_JOBS.pop(oldest_jid, None)


def _extract_qubits_used(transpiled_circuit: QuantumCircuit) -> List[int]:
    try:
        layout = getattr(transpiled_circuit, "layout", None)
        if layout is not None:
            if hasattr(layout, "initial_index_layout"):
                indices = layout.initial_index_layout(filter_ancillas=True)
                if len(indices) >= 10:
                    return [int(q) for q in indices[:10]]
            if hasattr(layout, "final_index_layout"):
                indices = layout.final_index_layout(filter_ancillas=True)
                if len(indices) >= 10:
                    return [int(q) for q in indices[:10]]
    except Exception:
        pass
    return list(range(10))


def _normalize_job_status(raw_status: Any) -> str:
    name = raw_status.name if hasattr(raw_status, "name") else str(raw_status)
    normalized = name.split(".")[-1].strip().upper()
    if normalized in {"INITIALIZING", "VALIDATING", "PENDING"}:
        return "QUEUED"
    if normalized in {"CANCELLED", "CANCELED"}:
        return "CANCELLED"
    if normalized in {"ERROR", "FAILED"}:
        return "ERROR"
    if normalized in {"DONE", "COMPLETED"}:
        return "DONE"
    if normalized == "RUNNING":
        return "RUNNING"
    return normalized or "QUEUED"


def _classify_ibm_error(exc: Exception) -> HTTPException:
    msg = str(exc)
    lower = msg.lower()
    if any(tok in lower for tok in ("no matching instances", "no instances", "instance not found")):
        return HTTPException(
            status_code=404,
            detail=(
                "Your IBM Cloud API key authenticated, but no IBM Quantum instance was found on "
                "this account. Create a free Open Plan instance at quantum.cloud.ibm.com (or "
                "paste its Instance CRN) and try again."
            ),
        )
    if any(tok in lower for tok in ("401", "unauthorized", "invalid api key", "authentication", "iam", "token")):
        return HTTPException(
            status_code=401,
            detail="Authentication failed. Please check that your IBM Cloud API key (and optional Instance CRN) is valid.",
        )
    if any(tok in lower for tok in ("402", "429", "quota", "limit", "usage", "credits", "insufficient")):
        return HTTPException(
            status_code=429,
            detail="IBM Quantum quota or rate limit reached for this account/instance.",
        )
    if any(tok in lower for tok in ("no backends", "not found", "unavailable", "maintenance", "operational")):
        return HTTPException(
            status_code=503,
            detail="No operational 10+ qubit IBM Quantum hardware backends are currently available.",
        )
    return HTTPException(
        status_code=502,
        detail="Failed to submit job to IBM Quantum Runtime. Verify your instance access and try again.",
    )


def _run_submission_worker(
    tracking_id: str,
    api_key: str,
    instance_crn: Optional[str],
    num_patterns: int,
    shots_per_pattern: int,
) -> None:
    try:
        service_kwargs: Dict[str, Any] = {
            "channel": "ibm_quantum_platform",
            "token": api_key,
            "instance": instance_crn or None,
        }
        sig = inspect.signature(QiskitRuntimeService.__init__)
        if "plans_preference" in sig.parameters and not instance_crn:
            try:
                service = QiskitRuntimeService(**service_kwargs, plans_preference=["open", "premium"])
            except Exception as pref_exc:
                if "no matching instances" in str(pref_exc).lower():
                    service = QiskitRuntimeService(**service_kwargs)
                else:
                    raise
        else:
            service = QiskitRuntimeService(**service_kwargs)
    except Exception as exc:
        err = _classify_ibm_error(exc)
        with JOBS_LOCK:
            entry = ACTIVE_JOBS.get(tracking_id)
            if entry is not None:
                entry["status"] = "ERROR"
                entry["error"] = err.detail
        return
    finally:
        # Clear sensitive API key reference immediately after service init
        api_key = ""

    try:
        with JOBS_LOCK:
            entry = ACTIVE_JOBS.get(tracking_id)
            if entry is None or entry.get("cancelled"):
                return
            entry["status"] = "SELECTING_QPU"

        backend = service.least_busy(simulator=False, operational=True, min_num_qubits=10)
        if backend is None:
            raise HTTPException(
                status_code=503,
                detail="No operational 10+ qubit IBM Quantum processor is currently available.",
            )

        with JOBS_LOCK:
            entry = ACTIVE_JOBS.get(tracking_id)
            if entry is None or entry.get("cancelled"):
                return
            entry["backend"] = str(backend.name)
            entry["status"] = "TRANSPILING"

        attack_masks = generate_unique_attack_masks(num_patterns)
        raw_circuits = [build_bunker_circuit(mask) for mask in attack_masks]

        # Find a good 10-qubit layout once at optimization_level=2, then reuse across all patterns.
        pm_layout = generate_preset_pass_manager(backend=backend, optimization_level=2)
        first_transpiled = pm_layout.run(raw_circuits[0])
        qubits_used = _extract_qubits_used(first_transpiled)

        pm_batch = generate_preset_pass_manager(
            backend=backend,
            optimization_level=1,
            initial_layout=qubits_used,
        )
        transpiled_circuits = [first_transpiled] + (
            pm_batch.run(raw_circuits[1:]) if len(raw_circuits) > 1 else []
        )

        with JOBS_LOCK:
            entry = ACTIVE_JOBS.get(tracking_id)
            if entry is None or entry.get("cancelled"):
                return
            entry["status"] = "SUBMITTING"
            entry["qubits_used"] = qubits_used
            entry["attack_masks"] = attack_masks

        sampler = Sampler(mode=backend)
        job = sampler.run(transpiled_circuits, shots=shots_per_pattern)
        ibm_job_id = str(job.job_id())

        with JOBS_LOCK:
            entry = ACTIVE_JOBS.get(tracking_id)
            if entry is None or entry.get("cancelled"):
                try:
                    job.cancel()
                except Exception:
                    pass
                return
            entry["job"] = job
            entry["ibm_job_id"] = ibm_job_id
            entry["status"] = "QUEUED"
    except HTTPException as http_exc:
        with JOBS_LOCK:
            entry = ACTIVE_JOBS.get(tracking_id)
            if entry is not None:
                entry["status"] = "ERROR"
                entry["error"] = http_exc.detail
    except Exception as exc:
        err = _classify_ibm_error(exc)
        with JOBS_LOCK:
            entry = ACTIVE_JOBS.get(tracking_id)
            if entry is not None:
                entry["status"] = "ERROR"
                entry["error"] = err.detail


@app.get("/")
def root_info() -> Dict[str, str]:
    return {"service": "Quantum Computer in Warzone API", "health": "/api/health"}


@app.get("/api/health")
def health_check() -> Dict[str, str]:
    return {"status": "ok"}


@app.post("/api/ibm/submit")
def submit_ibm_job(payload: SubmitJobRequest) -> Dict[str, Any]:
    _prune_expired_jobs()

    api_key = payload.api_key.strip()
    if not api_key:
        raise HTTPException(status_code=401, detail="IBM Cloud API key is required.")

    instance_crn = payload.instance_crn.strip() if payload.instance_crn else None
    num_patterns = max(5, min(50, int(payload.num_patterns)))
    shots_per_pattern = max(16, min(256, int(payload.shots_per_pattern)))

    tracking_id = f"sub_{secrets.token_hex(8)}"
    with JOBS_LOCK:
        ACTIVE_JOBS[tracking_id] = {
            "job": None,
            "ibm_job_id": None,
            "backend": None,
            "qubits_used": list(range(10)),
            "attack_masks": [],
            "status": "AUTHENTICATING",
            "error": None,
            "cancelled": False,
            "created_at": time.time(),
        }

    worker = threading.Thread(
        target=_run_submission_worker,
        args=(tracking_id, api_key, instance_crn, num_patterns, shots_per_pattern),
        daemon=True,
    )
    worker.start()

    return {
        "job_id": tracking_id,
        "backend": None,
        "qubits_used": list(range(10)),
        "status": "AUTHENTICATING",
        "num_patterns": num_patterns,
        "shots_per_pattern": shots_per_pattern,
    }


@app.get("/api/ibm/status/{job_id}")
def get_ibm_job_status(job_id: str) -> Dict[str, Any]:
    _prune_expired_jobs()
    with JOBS_LOCK:
        entry = ACTIVE_JOBS.get(job_id)
        if entry is None:
            raise HTTPException(status_code=404, detail="Job not found or already completed/expired.")
        local_status = entry["status"]
        backend_name = entry["backend"]
        ibm_job_id = entry["ibm_job_id"]
        job = entry["job"]
        error_msg = entry["error"]

    if local_status in {"AUTHENTICATING", "SELECTING_QPU", "TRANSPILING", "SUBMITTING"}:
        return {
            "job_id": job_id,
            "ibm_job_id": ibm_job_id,
            "status": local_status,
            "backend": backend_name,
        }

    if local_status == "ERROR" or job is None:
        with JOBS_LOCK:
            ACTIVE_JOBS.pop(job_id, None)
        return {
            "job_id": job_id,
            "ibm_job_id": ibm_job_id,
            "status": "ERROR",
            "backend": backend_name,
            "error": error_msg or "Failed to submit job to IBM Quantum.",
        }

    try:
        status = _normalize_job_status(job.status())
    except Exception as exc:
        raise HTTPException(status_code=502, detail="Unable to query IBM job status.") from exc

    if status in {"QUEUED", "RUNNING"}:
        return {
            "job_id": job_id,
            "ibm_job_id": ibm_job_id,
            "status": status,
            "backend": backend_name,
        }

    if status in {"ERROR", "CANCELLED"}:
        with JOBS_LOCK:
            ACTIVE_JOBS.pop(job_id, None)
        if status == "ERROR":
            try:
                error_msg = str(job.error_message())
            except Exception:
                error_msg = "The IBM Quantum job failed during execution."
        return {
            "job_id": job_id,
            "ibm_job_id": ibm_job_id,
            "status": status,
            "backend": backend_name,
            "error": error_msg,
        }

    if status == "DONE":
        try:
            result = job.result()
            with JOBS_LOCK:
                entry_now = ACTIVE_JOBS.get(job_id)
                attack_masks: List[str] = entry_now["attack_masks"] if entry_now else []
                qubits_used = entry_now["qubits_used"] if entry_now else list(range(10))

            rounds_payload = []
            for idx, mask in enumerate(attack_masks):
                raw_bits = result[idx].data.meas.get_bitstrings()
                bunker_bits = [b[::-1] for b in raw_bits]
                rounds_payload.append({
                    "attack_mask": mask,
                    "shots": bunker_bits,
                })

            response = {
                "status": "DONE",
                "data": {
                    "metadata": {
                        "backend": backend_name,
                        "job_id": ibm_job_id or job_id,
                        "timestamp": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
                        "num_qubits": 10,
                        "qubits_used": qubits_used,
                    },
                    "rounds": rounds_payload,
                },
            }
            with JOBS_LOCK:
                ACTIVE_JOBS.pop(job_id, None)
            return response
        except Exception as exc:
            with JOBS_LOCK:
                ACTIVE_JOBS.pop(job_id, None)
            raise HTTPException(status_code=502, detail="Job completed, but failed to parse measurement results.") from exc

    return {
        "job_id": job_id,
        "ibm_job_id": ibm_job_id,
        "status": status,
        "backend": backend_name,
    }


@app.post("/api/ibm/cancel/{job_id}")
def cancel_ibm_job(job_id: str) -> Dict[str, str]:
    with JOBS_LOCK:
        entry = ACTIVE_JOBS.pop(job_id, None)
    if entry is not None:
        entry["cancelled"] = True
        if entry.get("job") is not None:
            try:
                entry["job"].cancel()
            except Exception:
                pass
    return {"status": "CANCELLED"}
