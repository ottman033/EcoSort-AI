# EcoSort AI – System Architecture

## 1. Overview

EcoSort AI is an AI-powered environmental action and waste-management platform structured around the operational loop:

**IDENTIFY → TAKE ACTION → TRACK → IMPROVE**

- **Frontend (`frontend/`)**: React 18 + Vite + Tailwind CSS + React Router + Axios + Lucide React + Recharts. Strictly responsible for UI rendering, camera/file capture, map/chart display, and REST consumption. Zero business logic or AI computation runs in JavaScript.
- **Backend (`backend/`)**: Python 3.13 + Django 5 + Django REST Framework + `drf-spectacular` (OpenAPI/Swagger) + PostgreSQL (with explicit local dev SQLite fallback toggle when Postgres daemon is absent).
- **AI & Data Engine (`backend/ai/`)**:
  - **Computer Vision (`ai/vision/`)**: PyTorch + Hugging Face Transformers (`openai/clip-vit-base-patch32` zero-shot object/material recognition + Python waste-category mapping + confidence-tier decisioning + perceptual/embedding similarity for duplicate waste-report detection).
  - **Autonomous Agent (`ai/agents/`)**: LangGraph-compatible modular Python orchestrator executing validated deterministic tools (`classify_waste`, `retrieve_recycling_rules`, `find_recycling_centers`, `generate_recommendations`, `analyze_user_history`, `create_eco_challenge`, `save_scan_result`).
  - **Analytics (`apps/environmental_analytics/`)**: Pandas + NumPy computation directly over stored PostgreSQL/Django ORM records. No fabricated environmental-impact or CO2 savings estimates.

## 2. High-Level Architecture Diagram

```mermaid
flowchart TB
    User["Citizen / Environmental Admin / Platform Admin"]
    React["React.js + Vite + Tailwind UI<br/>(Presentation Only)"]

    subgraph Django["Django REST Framework API Layer"]
        Auth["Accounts & RBAC<br/>(Token Auth + Permissions)"]
        Scans["Waste Classification API"]
        Pickups["Pickup Requests & Audit API"]
        Reports["Waste Problem Reports & Hotspots API"]
        Offers["Material Offers Marketplace API"]
        Recycling["Smart Recycling Rules & Centers API"]
        AgentAPI["AI Agent Chat API"]
        AnalyticsAPI["Analytics & Municipal Ops API"]
        Challenges["Eco Challenges & Feedback API"]
    end

    subgraph PythonAI["Python AI & Business Logic Core"]
        CV["PyTorch / HF CLIP Vision Service<br/>+ Material Mapping + Confidence Tiers"]
        Agent["Modular Python / LangGraph Agent<br/>+ 7 Deterministic Tools"]
        Engine["Pandas / NumPy Analytics<br/>+ Priority & Duplicate Scoring"]
    end

    DB[("PostgreSQL Database<br/>(Django ORM)")]
    Media[("Validated Media Storage")]

    User --> React
    React -->|"HTTP / JSON / Multipart"| Django
    Auth --> DB
    Scans --> CV --> DB
    Scans --> Media
    Pickups --> DB
    Reports --> CV
    Reports --> Engine --> DB
    Offers --> DB
    Recycling --> DB
    AgentAPI --> Agent
    Agent --> CV
    Agent --> DB
    AnalyticsAPI --> Engine --> DB
    Challenges --> DB
```

## 3. Explicit Scope Boundaries & Data Integrity

### Out-of-Scope Modules (Strictly Excluded)
Per specification PART 12A and PART 12L, EcoSort AI does **not** implement:
- Dedicated collector/cooperative portal or collector user roles.
- Collector task acceptance, capacity, or performance workflows.
- Route planning or route optimization.
- Business/institutional waste-management portals or waste logs.
- Waste accumulation or demand forecasting.
- Automated smart matching or compatibility scoring for material offers or pickups.
- Environmental-impact, CO2-saved, or landfill-diversion calculations.

### Data Provenance Policy
- All seeded Moroccan cities/neighborhoods, recycling centers, sample marketplace listings, and demo operator accounts are explicitly flagged with `is_demo_data = True` and labeled in API payloads and UI badges.
- General recycling guidance is strictly separated from `official_local` regulations and `demo` records.
- No fake AI predictions or hardcoded classification shortcuts are used; if the CV model is unavailable, the backend returns an explicit service-unavailable error.
