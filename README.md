# EcoSort AI – Intelligent Environmental Management Platform

**GenHacks 2026 | Recommended Track: AI, Agentic Systems, Cybersecurity, and Dev Tools**

EcoSort AI is a full-stack, Python-first environmental intelligence and civic waste-action platform connecting AI computer vision waste identification to recycling guidance, pickup requests, local problem reporting, a manual recyclable-material marketplace, and real-record municipal operations dashboards.

---

## 1. Problem Statement
Citizens frequently face uncertainty about:
- Which waste stream an item belongs to and whether it is recyclable.
- How to clean or prepare items to prevent stream contamination.
- Where to safely dispose of batteries, electronics, or hazardous household waste.
- How to report overflowing public bins or illegal dumping and track resolution.

## 2. Proposed Solution & Core Operational Loop
EcoSort AI implements a practical civic workflow:

**IDENTIFY → TAKE ACTION → TRACK → IMPROVE**

1. **IDENTIFY**: Upload or capture a photo in the AI Waste Scanner (`PyTorch` + `Hugging Face CLIP` + `OpenCV`) or submit a waste problem report.
2. **TAKE ACTION**: Consult structured sorting guidance, ask the autonomous `LangGraph` Python agent, request a waste pickup, or publish/browse recyclable material offers.
3. **TRACK**: Follow auditable pickup and report status transitions with full history logs and citizen notifications.
4. **IMPROVE**: Environmental administrators review feedback, assign/resolve reports, inspect hotspots, and export operational metrics computed via `Pandas` & `NumPy`.

## 3. Innovation & Scope Integrity
- **Real Zero-Shot Computer Vision + Uncertainty Handling**: Uses `openai/clip-vit-base-patch32` mapped across 12 canonical waste categories (`Plastic`, `Paper`, `Cardboard`, `Glass`, `Metal`, `Organic waste`, `Electronic waste`, `Textile waste`, `Batteries`, `Hazardous household waste`, `Mixed waste`, `Unknown`), combined with OpenCV blur/brightness diagnostics and high/medium/low confidence tiers.
- **Autonomous LangGraph Agent with 7 Python Tools**: Deterministic tool routing (`classify_waste`, `retrieve_recycling_rules`, `find_recycling_centers`, `generate_recommendations`, `analyze_user_history`, `create_eco_challenge`, `save_scan_result`) with interchangeable optional LLM adapters.
- **Strict Provenance & No Fabricated Claims**: Separates `general_guidance`, `official_local`, and `demo` data; explicitly labels demonstration Moroccan locations/accounts; excludes out-of-scope modules (no collector portal, route optimization, business waste module, forecasting, automated offer matching, or fabricated CO2 impact calculations).

## 4. Main Features
- **Authentication & RBAC**: Citizen, Environmental Administrator, and Platform Administrator roles, token authentication, profile preferences, activity history, and moderation restrictions.
- **AI Waste Scanner**: Image validation (extension, MIME, size, Pillow decode), OpenCV quality checks, CLIP classification, confidence tiers, manual category correction, and scan deletion.
- **Smart Recycling Engine & Center Locator**: 12 waste categories, material preparation guides, geographically scoped rules, and Haversine center search.
- **Pickup Requests Workflow**: Draft/submitted/under_review/scheduled/in_progress/completed/cancelled/rejected state machine with immutable `RequestStatusHistory`.
- **Waste Problem Reporting & Hotspots**: Privacy-obfuscated coordinates (~1 km public grid), explainable priority scoring, CLIP + spatial duplicate detection, and area hotspot clustering.
- **Material Offers Marketplace**: Manual browsing, filtering, creation, withdrawal, and interest expressions (no automated matching).
- **Analytics, Eco Challenges & Municipal Ops**: Pandas/NumPy statistics, Recharts visualizations, scan-verified vs. self-reported challenges, dismissible data-derived insights, and CSV exports.

## 5. Technology Stack
- **Backend & AI (Python 3.13)**: Django 5, Django REST Framework, `drf-spectacular` (OpenAPI/Swagger), PostgreSQL (`psycopg`), PyTorch, Hugging Face `transformers`, `langgraph`, `opencv-python-headless`, `scikit-learn`, `pandas`, `numpy`, `pillow`, `pytest`, `ruff`.
- **Frontend (Presentation Only)**: React 18, Vite 6, Tailwind CSS 4, React Router, Axios, Lucide React, Recharts.

## 6. Architecture & Database Design
See detailed documentation and Mermaid diagrams in:
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
- [docs/DATABASE.md](docs/DATABASE.md)
- [docs/API.md](docs/API.md)
- [docs/AI_MODEL.md](docs/AI_MODEL.md)
- [docs/SECURITY.md](docs/SECURITY.md)
- [docs/TESTING.md](docs/TESTING.md)
- [docs/PYTHON_PERCENTAGE.md](docs/PYTHON_PERCENTAGE.md)
- [docs/DEVPOST_AND_DEMO.md](docs/DEVPOST_AND_DEMO.md)

## 7. Installation & Setup

### Environment Configuration
1. Copy `.env.example` to `.env` and update secrets (`DJANGO_SECRET_KEY`, PostgreSQL credentials).
2. Start PostgreSQL & Redis (optional Celery broker) with Docker:
```bash
docker compose up -d
```
*(For offline local testing without a PostgreSQL daemon, set `USE_SQLITE_FALLBACK=True`.)*

### Backend Setup & Startup
```powershell
cd backend
python -m venv --system-site-packages .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe manage.py migrate
.\.venv\Scripts\python.exe manage.py seed_ecosort_data
.\.venv\Scripts\python.exe manage.py runserver
```

### Frontend Setup & Startup
```powershell
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`. API docs (Swagger UI) are served at `http://localhost:8000/api/docs/`.

### Temporary Public Demo Deployment (Render)
For a short-lived demo, connect this GitHub repository to Render using the root `render.yaml` Blueprint. It creates a free Django API, React static site, and PostgreSQL database; the API applies migrations and seeds demo data when it starts. Render's free web service sleeps when idle, its filesystem is temporary, and its free PostgreSQL database expires after 30 days. Uploaded images and AI model files are not durable, and first-time CLIP inference may exceed free-instance memory. This setup is intended for demonstrations, not production.

The Blueprint passes Render's generated API and frontend hostnames between the services, so custom Render hostnames are supported automatically.

### Demonstration Accounts (Clearly Labeled Demo Data)
- **Citizen Demo**: `citizen_demo` / `EcoDemo2026!`
- **Environmental Admin Demo**: `env_admin_demo` / `EcoAdmin2026!`
- **Platform Admin Demo**: `admin_demo` / `EcoRoot2026!`

## 8. AI Model Setup
On the first real scan request (or when running `backend/scripts/e2e_verify.py`), `WasteVisionClassifier` downloads and caches `openai/clip-vit-base-patch32` (~600 MB, MIT license) from Hugging Face. If weights cannot be loaded, the API returns HTTP `503 Service Unavailable` rather than fabricating predictions.

## 9. Testing & Quality Checks
```powershell
cd backend
$env:USE_SQLITE_FALLBACK="True"
.\.venv\Scripts\python.exe -m pytest
.\.venv\Scripts\ruff.exe check .
.\.venv\Scripts\python.exe .\scripts\verify_security.py
cd ..\frontend
npm run build
cd ..
.\backend\.venv\Scripts\python.exe .\scripts\measure_python_ratio.py
```

## 10. Known Limitations & Future Improvements
- **Local PostgreSQL Service**: Local dev/tests default to PostgreSQL via `DATABASE_URL` or `POSTGRES_*` env vars, with `USE_SQLITE_FALLBACK=True` used in environments where no Postgres server is running.
- **Python vs. JS Ratio**: All business logic, AI, and analytics run in Python; however, because a full 20-page React SPA is mandatory, custom executable JSX/JS lines represent ~23% of custom SLOC unless further consolidated or backend modules expanded (measured transparently by `scripts/measure_python_ratio.py`).
- **Demo Directory Data**: Seeded Moroccan recycling centers and sample listings are explicitly marked `is_demo_data=True` until verified municipal datasets are connected.
- **Future Improvements**: Connect verified municipal open-data recycling directories, run fine-tuned WasteNet/TACO evaluation benchmarks, and enable Redis + Celery workers in production deployment.
