# Quantum Computer in Warzone

An interactive full-stack web application demonstrating a real 10-qubit quantum advantage experiment (**the 10-Player GHZ Parity Game**) through choreographed animations, live telemetry, and IBM Quantum Runtime integration.

---

## Repository Structure

```text
.
├── backend/
│   ├── .python-version        # Pinned Python 3.12.7 for Render prebuilt Qiskit wheels
│   ├── main.py                # FastAPI server + Qiskit IBM Runtime BYOK endpoints
│   ├── run_ibm_batch.py       # Standalone batch runner (local simulator or real IBM QPU)
│   └── requirements.txt
├── frontend/
│   ├── public/images/         # Warzone battlefield stage artwork
│   ├── src/
│   │   ├── components/        # StoryBriefing, BunkerRingArena, MissileSiloSvg, ByokDrawer, AnalyticsStrip, PhysicsModal
│   │   ├── services/          # FastAPI client (ibmApi.ts)
│   │   ├── types/             # TypeScript domain models
│   │   └── utils/             # Exact uniform sampling, optimal 53.125% classical solver, GHZ demo
│   └── package.json
├── render.yaml                # Render Blueprint (Backend Web Service + Frontend Static Site)
└── README.md
```

---

## Deploying Live on Render

### Option A — Blueprint (`render.yaml`)
1. Push this repo to GitHub.
2. In Render, click **New + → Blueprint** and select your repository.
3. Render automatically reads `render.yaml` and deploys:
   - **`quantum-warzone-api`** (Python Web Service, root `backend`)
   - **`quantum-warzone-web`** (Static Site, root `frontend`, automatically wired to the backend via `VITE_API_URL`)

### Option B — Manual 2-Service Setup on Render
1. **Backend (Web Service):**
   - **Root Directory:** `backend`
   - **Runtime:** Python 3 (`PYTHON_VERSION=3.12.7`)
   - **Build Command:** `pip install -r requirements.txt`
   - **Start Command:** `uvicorn main:app --host 0.0.0.0 --port $PORT` *(keep single worker so in-memory `ACTIVE_JOBS` stays consistent across polls)*
   - **Health Check Path:** `/api/health`
   - **Env Vars:** `CORS_ORIGINS=*` (or your Render frontend URL, e.g. `https://quantum-warzone-web.onrender.com`)
2. **Frontend (Static Site):**
   - **Root Directory:** `frontend`
   - **Build Command:** `npm install && npm run build`
   - **Publish Directory:** `dist`
   - **Env Vars:** `VITE_API_URL=https://<your-backend-service>.onrender.com`
   - **Rewrite Rule:** `/*` → `/index.html`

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

### 2. Start the Frontend (React + Vite)

```bash
cd frontend
npm install
# Windows PowerShell:
$env:VITE_API_URL="http://localhost:8000"; npm run dev
# macOS / Linux:
# VITE_API_URL=http://localhost:8000 npm run dev
```

Open **http://localhost:5173** in your browser.

---

## Security & Privacy (BYOK Mode)

When using **Live IBM Key (BYOK)** in the UI:
- Your IBM Cloud API key is sent to `/api/ibm/submit` strictly in memory for that single submission thread and cleared immediately after `QiskitRuntimeService` initializes.
- API keys are **never** stored, cached to disk, or logged.
- Only non-sensitive job metadata and the IBM Runtime job handle are kept temporarily in memory until job completion, cancellation, or 2-hour expiration.
