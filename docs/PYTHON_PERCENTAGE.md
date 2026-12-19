# EcoSort AI – Python Source-Code Percentage Strategy (>= 90%)

## 1. Requirement
At least **90%** of custom executable source code (measured by actual executable lines of code, not file counts) must be written in Python. JavaScript and all other languages combined must remain **<= 10%**.

## 2. Architectural Enforcement
- **All domain logic lives in Python**: CV preprocessing/inference, CLIP taxonomy mapping, autonomous agent orchestration & 7 tools, Pandas/NumPy analytics, pickup state machine, report priority & duplicate similarity scoring, challenge point verification, and API serializers/permissions.
- **React frontend is strictly UI presentation**: Thin view components, API client wrapper (`axios`), router, and Tailwind styling. No duplicated validation tables, business calculations, or simulated AI logic in JavaScript.

## 3. Measurement Methodology
Implemented in `scripts/measure_python_ratio.py`:
- **Included**: Custom executable source files:
  - Python: `.py`
  - Non-Python executable code: `.js`, `.jsx`, `.ts`, `.tsx`, `.css` (custom styles), `.sh`, `.ps1`
- **Excluded**:
  - Third-party libraries and environments (`.venv/`, `venv/`, `node_modules/`, `__pycache__/`)
  - Build outputs (`dist/`, `build/`, `staticfiles/`)
  - Media/uploads (`media/`)
  - Documentation & non-executable config/data (`.md`, `.json`, `.yml`, `.yaml`, `.toml`, `.ini`, `.txt`, `.env*`, `.gitignore`, `.svg`, `.png`, `.jpg`, `index.html`, `package-lock.json`)
- Blank lines and pure comment lines are counted separately and reported transparently alongside physical non-empty source lines (SLOC) so the ratio cannot be artificially inflated.
