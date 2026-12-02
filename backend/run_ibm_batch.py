"""
Standalone batch runner for the 10-Player GHZ Parity Game ("The Upside-Down Missile").

Set RUN_ON_REAL_IBM = False to run locally with Qiskit's exact StatevectorSampler
(verifies 100.00% ideal quantum win rate and exports a valid ibm_ghz_shots.json).

Set RUN_ON_REAL_IBM = True (with saved IBM Quantum credentials or IBM_QUANTUM_TOKEN env var)
to submit 40 patterns x 128 shots = 5,120 real shots in 1 IBM Quantum job.
"""

from __future__ import annotations

import inspect
import json
import os
import secrets
from datetime import datetime, timezone
from pathlib import Path
from typing import List

from qiskit import QuantumCircuit
from qiskit.primitives import StatevectorSampler

RUN_ON_REAL_IBM = False
NUM_PATTERNS = 40
SHOTS_PER_PATTERN = 128
OUTPUT_PATH = Path(__file__).resolve().parent / "ibm_ghz_shots.json"


def generate_even_attack_mask() -> str:
    """Uniformly sample one of the 512 even-weight 10-bit strings (9 random bits + XOR parity)."""
    bits = [secrets.randbelow(2) for _ in range(9)]
    bits.append(sum(bits) % 2)
    return "".join(str(b) for b in bits)


def generate_unique_attack_masks(count: int) -> List[str]:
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


def is_winning_shot(attack_mask: str, response_bits: str) -> bool:
    hits = attack_mask.count("1")
    flips = response_bits.count("1")
    final_angle = (hits * 90 + flips * 180) % 360
    return final_angle == 0


def main() -> None:
    attack_masks = generate_unique_attack_masks(NUM_PATTERNS)
    circuits = [build_bunker_circuit(mask) for mask in attack_masks]

    if RUN_ON_REAL_IBM:
        from qiskit.transpiler.preset_passmanagers import generate_preset_pass_manager
        from qiskit_ibm_runtime import QiskitRuntimeService

        try:
            from qiskit_ibm_runtime.executor_sampler import Sampler
        except ImportError:
            from qiskit_ibm_runtime import SamplerV2 as Sampler

        token = os.getenv("IBM_QUANTUM_TOKEN") or os.getenv("QISKIT_IBM_TOKEN")
        instance = os.getenv("IBM_QUANTUM_INSTANCE")
        kwargs = {"channel": "ibm_quantum_platform"}
        if token:
            kwargs["token"] = token
        if instance:
            kwargs["instance"] = instance
        sig = inspect.signature(QiskitRuntimeService.__init__)
        if "plans_preference" in sig.parameters and not instance:
            kwargs["plans_preference"] = ["open", "premium"]

        service = QiskitRuntimeService(**kwargs)
        backend = service.least_busy(simulator=False, operational=True, min_num_qubits=10)
        print(f"Selected real IBM QPU: {backend.name}")

        pm = generate_preset_pass_manager(backend=backend, optimization_level=3)
        transpiled = pm.run(circuits)
        try:
            qubits_used = [int(q) for q in transpiled[0].layout.initial_index_layout(filter_ancillas=True)[:10]]
        except Exception:
            qubits_used = list(range(10))

        sampler = Sampler(mode=backend)
        job = sampler.run(transpiled, shots=SHOTS_PER_PATTERN)
        job_id = str(job.job_id())
        print(f"Submitted job {job_id} ({NUM_PATTERNS} patterns x {SHOTS_PER_PATTERN} shots). Waiting for completion...")
        result = job.result()
        backend_name = str(backend.name)
    else:
        print(f"Running local StatevectorSampler ({NUM_PATTERNS} patterns x {SHOTS_PER_PATTERN} shots)...")
        sampler = StatevectorSampler()
        job = sampler.run(circuits, shots=SHOTS_PER_PATTERN)
        result = job.result()
        backend_name = "statevector_simulator"
        job_id = f"sim_{secrets.token_hex(6)}"
        qubits_used = list(range(10))

    rounds_payload = []
    total_shots = 0
    total_wins = 0

    for idx, mask in enumerate(attack_masks):
        raw_bits = result[idx].data.meas.get_bitstrings()
        bunker_bits = [b[::-1] for b in raw_bits]
        rounds_payload.append({
            "attack_mask": mask,
            "shots": bunker_bits,
        })
        for shot in bunker_bits:
            total_shots += 1
            if is_winning_shot(mask, shot):
                total_wins += 1

    win_rate = (total_wins / total_shots) * 100 if total_shots else 0.0
    output_doc = {
        "metadata": {
            "backend": backend_name,
            "job_id": job_id,
            "timestamp": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
            "num_qubits": 10,
            "qubits_used": qubits_used,
        },
        "rounds": rounds_payload,
    }

    OUTPUT_PATH.write_text(json.dumps(output_doc, indent=2), encoding="utf-8")
    print(f"Backend: {backend_name}")
    print(f"Job ID: {job_id}")
    print(f"Total Shots: {total_shots} | Wins: {total_wins} | Win Rate: {win_rate:.2f}%")
    print(f"Exported shot deck to: {OUTPUT_PATH}")


if __name__ == "__main__":
    main()
