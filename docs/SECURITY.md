# EcoSort AI – Security & Privacy Architecture

## 1. Authentication & Authorization
- **Token & Session Authentication**: Django `TokenAuthentication` and `SessionAuthentication` protect all private endpoints (`DEFAULT_PERMISSION_CLASSES = [IsAuthenticated]`).
- **Password Validation**: Enforces minimum length (8), similarity, common-password, and numeric-only validators with PBKDF2/Argon2-compatible Django hashing.
- **Role-Based Access Control (RBAC)**:
  - `citizen`: Personal scans, pickups, reports, marketplace offers, challenges, feedback.
  - `env_admin` / `admin`: Operational review, pickup scheduling, report assignment/resolution, feedback moderation, rule/center management, municipal ops dashboard.
  - Role escalation is restricted to Platform Administrators (`IsPlatformAdmin`).
- **Account Restriction**: `IsNotRestricted` blocks write actions from moderated/suspended accounts while preserving read access.

## 2. Image Upload & Input Security
- File validation (`apps/common/__init__.py`) enforces:
  - Maximum upload size (`MAX_IMAGE_UPLOAD_MB = 10` MB via env var).
  - Strict extension allow-list (`.jpg`, `.jpeg`, `.png`, `.webp`).
  - MIME-type verification.
  - Actual binary image decode and `Image.verify()` via Pillow to reject disguised payloads or corrupted files.
- SQL injection is mitigated via Django ORM parameterized queries; XSS and clickjacking via Django middleware (`XFrameOptionsMiddleware`) and React escaping; rate limiting via DRF `AnonRateThrottle` (60/min) and `UserRateThrottle` (240/min).

## 3. Privacy & Data Provenance
- Citizens can delete any personal `WasteScan` record (`DELETE /api/scans/{id}/`), which also deletes the stored media file.
- `WasteProblemReport` public endpoints and map markers expose only `privacy_obfuscated_lat` / `privacy_obfuscated_lng` (~1.1 km precision) and hide street-level residential descriptions from unprivileged users.
- Secrets are loaded from environment variables (`.env` is gitignored; `.env.example` provides safe templates).
