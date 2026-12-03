# Quantum Computer in Warzone

An interactive split-screen web application that pits the **optimal classical strategy (53.1% mathematical ceiling)** against a **real 10-qubit IBM Quantum processor (~84% on IBM Heron)** on the **10-Player GHZ Parity Game** (*"The Upside-Down Missile"*).

Instead of static physics charts, the app turns a strict quantum nonlocality proof into a choreographed battlefield simulation—playable immediately in demo mode, via uploaded IBM QPU shot logs, or live on actual IBM Quantum hardware using your own IBM Cloud API key.

---

## How the Experiment Works

Ten isolated underground bunkers control one central interceptor missile that starts pointing straight **UP (`0°`)**. Once a round starts, all communication between bunkers is cut off.

1. **Enemy Cyber-Attack (`+90°` per hit):** Enemy hackers strike an even number of bunkers (`0, 2, 4, 6, 8, or 10`). Each hit twists the missile by one quarter-turn (`+90°`)—leaving it pointing **UP** after `0, 4, or 8` hits, and **DOWN (`180°`)** after `2, 6, or 10` hits.
2. **Isolated Bunker Response (`+180°` flip):** Each officer only sees whether *their own* bunker was hit and chooses to **HOLD (`0°`)** or **FLIP (`180°`)**.
3. **Outcome:** If the final angle lands **UP (`0° mod 360`)**, the missile launches cleanly; if it lands **DOWN (`180°`)**, it crashes in the silo.

| Solver | Strategy | Win Rate | Why |
| :--- | :--- | :---: | :--- |
| **Classical Computer** | Best local pre-agreed playbook (no radio communication) | **53.125%** (`272/512`) | Hard mathematical ceiling—local linear rules cannot track global pair parity across 10 isolated nodes. |
| **Ideal Quantum Circuit** | 10-qubit GHZ entangled state + `S` gate (`90°` phase twist) + `H` interference | **100.0%** | Shared entanglement accumulates `90°` twists globally without any signal passing between bunkers. |
| **Real IBM Quantum QPU** | 10-qubit center-out GHZ circuit on IBM Heron hardware | **~84.4%** | Clears the 53.1% classical wall by over 30 percentage points; occasional misses reflect real cryogenic gate/readout noise. |

---

## Features

- **3-Step Interactive Briefing:** Lets first-time visitors manually trigger paired enemy attacks and see why isolated classical bunkers hit a wall.
- **Synchronized Split-Screen Arena:** Runs identical enemy attack masks against both the optimal classical solver and the quantum solver in single-round animated mode or 50-mission batch mode.
- **Four Quantum Execution Modes:**
  - **Verified Demo (`~84%`):** Instant 60 FPS playback modeled on real IBM Heron hardware statistics.
  - **Live IBM Key (BYOK):** Enter your IBM Cloud API key to transpile and run a live 10-qubit batch job on the least-busy IBM QPU with real-time queue telemetry.
  - **Upload Real JSON:** Replay and verify raw bitstrings exported from `run_ibm_batch.py`.
  - **Entanglement OFF (`~50%`):** Strips entangling `CNOT` gates to demonstrate that entanglement—not classical randomness—drives the advantage.
- **Physics & IBM Proof Receipt Drawer:** Displays the 10-qubit center-out GHZ circuit schematic, backend metadata, physical qubit chain, and Job ID.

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
│   │   └── utils/             # Uniform even-weight sampling, 53.125% classical solver, GHZ demo logic
│   └── package.json
├── render.yaml                # Render Blueprint (Backend Web Service + Frontend Static Site)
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

### 3. Optional: Generate a Standalone IBM QPU Shot Deck

To run a one-time batch job and export a reusable `ibm_ghz_shots.json` file for the **Upload Real JSON** mode:

```bash
cd backend
# Set RUN_ON_REAL_IBM = True inside run_ibm_batch.py (or keep False for local StatevectorSampler verification)
python run_ibm_batch.py
```

---


## Security & Privacy (BYOK Mode)

When using **Live IBM Key (BYOK)** in the UI:
- Your IBM Cloud API key is sent to `/api/ibm/submit` strictly in memory for that single submission request and cleared immediately after `QiskitRuntimeService` initializes.
- API keys are **never** stored, cached to disk, or logged.
- Only non-sensitive job metadata and the IBM Runtime job handle are kept temporarily in memory until job completion, cancellation, or 2-hour expiration.
