# EcoSort AI – GenHacks 2026 Submission & Demo Script

## 1. Devpost Project Description

### Inspiration & Problem
Incorrect household waste sorting contaminates recycling streams, while hazardous items like batteries and e-waste often end up in general trash. Citizens struggle to know what material an item is, how to prepare it, where local drop-off points exist, and how to report overflowing bins or illegal dumping in their neighborhood.

### What EcoSort AI Does
EcoSort AI connects **AI waste identification** to **real-world civic action** through the loop **IDENTIFY → TAKE ACTION → TRACK → IMPROVE**:
1. **AI Waste Scanner (PyTorch + Hugging Face CLIP + OpenCV)**: Classifies uploaded or camera-captured items across 12 waste categories, checks image sharpness/brightness, reports confidence tiers (`high` / `medium` / `low`), and links to structured preparation & sorting guidance.
2. **Autonomous AI Environmental Agent (LangGraph + 7 Python Tools)**: Executes validated Python tools (`classify_waste`, `retrieve_recycling_rules`, `find_recycling_centers`, `analyze_user_history`, `generate_recommendations`, `create_eco_challenge`, `save_scan_result`) and clearly separates official regulations, general guidance, and demonstration data.
3. **Pickup Requests & Waste Problem Reporting**: Citizens turn scans into auditable pickup requests or submit privacy-aware dumping/overflow reports with explainable priority scoring and duplicate suggestions.
4. **Simple Recyclable Material Marketplace & Municipal Operations Dashboard**: Enables manual circular-economy material offers (without automated matching claims) and gives authorized environmental administrators real-record operational dashboards and Pandas CSV exports.

### Track & Tech Stack
- **Recommended Track**: AI, Agentic Systems, Cybersecurity, and Dev Tools.
- **Stack**: Python 3.13, Django 5, Django REST Framework, PostgreSQL, PyTorch, Hugging Face Transformers (`openai/clip-vit-base-patch32`), LangGraph, OpenCV, Scikit-learn, Pandas, NumPy, React 18, Vite, Tailwind CSS, Recharts.

---

## 2. Three-Minute Demonstration Video Script

- **0:00–0:20 — Problem & EcoSort AI Vision**:
  Show the EcoSort AI landing page. Explain how citizens face confusion over sorting rules, battery/e-waste disposal, and neighborhood dumping, and introduce the IDENTIFY → TAKE ACTION → TRACK → IMPROVE workflow.
- **0:20–0:50 — AI Waste Scanner (Real Computer Vision)**:
  Log in as `citizen_demo`, open **AI Scanner**, upload a plastic bottle or battery photo, show the OpenCV/CLIP classification result, confidence tier, contamination warning, and sorting instructions. Demonstrate manual category correction and click **Request Pickup**.
- **0:50–1:30 — Autonomous AI Agent with Python Tools**:
  Open **AI Assistant**, ask *"Where can I recycle my old batteries in Casablanca?"* and *"Analyze my environmental progress and suggest a challenge"*. Highlight the `Tools executed` badges showing real LangGraph tool calls (`find_recycling_centers`, `analyze_user_history`, `create_eco_challenge`) and transparent demo-data labeling.
- **1:30–2:00 — Recycling Guidance, Centers, Pickups & Problem Reporting**:
  Show **Recycling Guide** (separating general guidance vs demo rules), **Centers Locator**, **Pickup Requests** audit trail, and **Problem Reports** with privacy-obfuscated hotspots and explainable priority scores.
- **2:00–2:30 — Analytics & Municipal Operations Dashboard**:
  Switch to `env_admin_demo`, open **Analytics** (Recharts Pie/Bar/Line driven by Pandas) and **Municipal Ops** (open/overdue reports, pickup completion rate, dismissible data-derived insights, CSV export), and update a pickup/report status.
- **2:30–3:00 — Technical Architecture & Python-First Innovation**:
  Summarize the Python-first architecture, strict RBAC & upload security, honest uncertainty handling, and real-record operational loop built for GenHacks 2026.
