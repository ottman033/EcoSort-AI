# EcoSort AI – Testing & Quality Assurance Guide

## 1. Automated Test Suite (`pytest`)
Run the full backend test suite from `backend/`:
```powershell
$env:USE_SQLITE_FALLBACK="True"
.\.venv\Scripts\python.exe -m pytest
```

### Coverage Areas
- `tests/test_auth_and_recycling.py`: Registration, invalid login handling, profile updates, 12-category retrieval, geographic rule filtering, RBAC admin boundaries, recycling center search & verified-only vs demo filtering.
- `tests/test_vision_and_scans.py`: Invalid/corrupted upload rejection, `503` model-unavailable handling (no fake predictions), low-confidence uncertainty flow, manual category correction, feedback creation, and personal scan deletion.
- `tests/test_pickups_reports_marketplace.py`: Pickup request state-machine validation (`submitted -> under_review -> scheduled -> completed`), citizen permission boundaries, waste report privacy obfuscation, explainable priority factors, duplicate detection, admin assignment/resolution, marketplace creation/interest/withdrawal.
- `tests/test_agent_and_analytics.py`: LangGraph autonomous agent multi-step scenarios (plastic bottle rules, battery centers, progress analysis, eco challenge enrollment), Pandas analytics on empty & populated datasets, municipal operations permissions, scan-verified vs self-reported challenge validation, OpenAPI schema endpoint.
- `tests/test_extended_and_e2e.py`: Python UI schema endpoint, Pandas CSV municipal exports, interchangeable LLM adapters, dataset loader, OpenCV HSV similarity, and full end-to-end `IDENTIFY -> TAKE ACTION -> TRACK -> IMPROVE` scenario.
- `tests/test_security_and_calibration.py`: Security posture audit, restricted-account enforcement, feedback moderation, oversized upload rejection, and Scikit-learn embedding probe & ECE calibration metrics.

## 2. Linting, Build & Language Ratio Checks
```powershell
.\.venv\Scripts\ruff.exe check .
cd ../frontend && npm run build
cd .. && .\backend\.venv\Scripts\python.exe .\scripts\measure_python_ratio.py
```
