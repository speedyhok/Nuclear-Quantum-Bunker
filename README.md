# Quantum Computer in Warzone

An interactive full-stack web application demonstrating a real 10-qubit quantum advantage experiment (**the 10-Player GHZ Parity Game**) through choreographed animations, live telemetry, and IBM Quantum Runtime integration.

---

## Repository Structure

```text
.
├── backend/
│   ├── main.py                # FastAPI server + Qiskit IBM Runtime BYOK endpoints
│   ├── run_ibm_batch.py       # Standalone batch runner (local simulator or real IBM QPU)
│   └── requirements.txt
├── frontend/
│   ├── public/
│   │   └── ibm_ghz_shots.json # Sample 10-qubit GHZ shot deck generated via Qiskit
│   ├── src/
│   │   ├── components/        # Briefing, BunkerRingArena, MissileSiloSvg, ByokDrawer, AnalyticsStrip, PhysicsModal
│   │   ├── services/          # FastAPI client (ibmApi.ts)
│   │   ├── types/             # TypeScript domain models
│   │   └── utils/             # Exact uniform sampling, optimal 53.125% classical solver, GHZ modes
│   └── package.json
└── README.md
```

---

## Running Locally

### 1. Start the Backend (FastAPI + Qiskit)

```bash
cd backend
python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
# macOS / Linux:
# source .venv/bin/activate

pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

Verify backend health:
```bash
curl http://localhost:8000/api/health
# {"status":"ok"}
```

### 2. Start the Frontend (React + Vite)

In a separate terminal:

```bash
cd frontend
npm install
# Windows PowerShell:
$env:VITE_API_URL="http://localhost:8000"; npm run dev
# macOS / Linux:
# VITE_API_URL=http://localhost:8000 npm run dev
```

Then open **http://localhost:5173** in your browser.

---

## Standalone Qiskit Batch Script (`run_ibm_batch.py`)

To verify the ideal 100.00% quantum win rate locally using Qiskit's `StatevectorSampler` and generate `backend/ibm_ghz_shots.json`:

```bash
cd backend
python run_ibm_batch.py
```

To execute 40 patterns × 128 shots = 5,120 real shots on an operational 10+ qubit IBM Quantum processor, set `RUN_ON_REAL_IBM = True` at the top of `backend/run_ibm_batch.py` (with your IBM Quantum credentials configured or `IBM_QUANTUM_TOKEN` set) and run `python run_ibm_batch.py`.

---

## Security & Privacy (BYOK Mode)

When using **Live IBM Key (BYOK)** in the UI:
- Your IBM Cloud API key is sent to `/api/ibm/submit` strictly in memory for that single request lifecycle.
- API keys are **never** stored, cached to disk, or logged.
- Only non-sensitive job metadata and the IBM Runtime job handle are kept temporarily in memory until job completion, cancellation, or 2-hour expiration.
