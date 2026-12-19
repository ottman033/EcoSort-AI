# EcoSort AI – REST API Contract

Base URL: `/api/`
OpenAPI Schema: `/api/schema/`
Swagger UI: `/api/docs/`

## 1. Authentication & Accounts (`/api/auth/`)
- `POST /api/auth/register/` – Register citizen account, create `UserProfile`, issue auth token.
- `POST /api/auth/login/` – Authenticate user and return token + role + profile.
- `POST /api/auth/logout/` – Revoke current auth token.
- `POST /api/auth/password-reset/` – Request/confirm password reset workflow.
- `GET /api/auth/profile/` – Retrieve authenticated user profile, preferences, and activity summary.
- `PATCH /api/auth/profile/` – Update profile details, avatar, city, neighborhood, preferences.
- `GET /api/auth/activity/` – Retrieve user's scan, pickup, report, and challenge history.

## 2. Waste Classification (`/api/scans/`)
- `POST /api/scans/` – Upload validated image, run Python CV pipeline, classify into 12 categories, save `WasteScan` + `ClassificationResult`, attach matching recycling guidance.
- `GET /api/scans/` – List authenticated user's scan history (paginated, filterable by category).
- `GET /api/scans/{id}/` – Get detailed classification result, confidence tier, and recommendations.
- `DELETE /api/scans/{id}/` – Delete a personal scan record and stored image.
- `POST /api/scans/{id}/correct/` – User manually selects/corrects category on low/medium confidence or misclassified scan.
- `POST /api/scans/{id}/feedback/` – Submit feedback on classification accuracy.

## 3. Recycling Knowledge & Centers (`/api/recycling/`, `/api/centers/`)
- `GET /api/recycling/categories/` – List all 12 waste categories.
- `GET /api/recycling/materials/` – List materials with preparation and disposal notes (filterable by `category`).
- `GET /api/recycling/rules/` – Filter rules by `category`, `material`, `city`, `rule_source_type` (explicitly separating `general_guidance`, `official_local`, `demo`).
- `GET /api/centers/` – List recycling centers (with `verification_status` and `is_demo_data` flags).
- `GET /api/centers/{id}/` – Get single recycling center details.
- `GET /api/centers/search/` – Filter centers by `city`, `area`, `material`/`category`, or proximity coordinates.

## 4. Pickup Requests (`/api/pickups/`)
- `POST /api/pickups/` – Create a pickup request (optionally linked to a `WasteScan`).
- `GET /api/pickups/` – Citizens view own requests; admins view all filterable requests.
- `GET /api/pickups/{id}/` – Request details + full `RequestStatusHistory` audit timeline.
- `PATCH /api/pickups/{id}/` – Owner edits allowed fields when in `draft`/`submitted` or cancels; admin edits operational fields.
- `POST /api/pickups/{id}/status/` – Authorized administrator transitions status (`under_review`, `scheduled`, `in_progress`, `completed`, `rejected`) with validation & audit log.
- `POST /api/pickups/{id}/cancel/` – Owner or admin cancels request when permitted by state machine.

## 5. Waste Problem Reporting (`/api/reports/`)
- `POST /api/reports/` – Upload problem photo, run optional AI suggestion (user confirms/overrides), compute explainable priority & duplicate candidates, store privacy-aware coordinates.
- `GET /api/reports/` – Filter reports by `status`, `report_type`, `city`, `urgency`, `date_from`, `date_to`.
- `GET /api/reports/map/` – Privacy-aware geo markers and hotspot aggregation.
- `GET /api/reports/{id}/` – Report details, suspected duplicate links, priority explanation, status history.
- `PATCH /api/reports/{id}/` – Owner (limited) or admin updates.
- `POST /api/reports/{id}/assign/` – Admin assigns internal responsible administrator.
- `POST /api/reports/{id}/status/` – Admin transitions status (`reviewed`, `assigned`, `in_progress`, `resolved`, `rejected_duplicate`) with optional resolution photo/note.

## 6. Material Offers Marketplace (`/api/material-offers/`)
- `POST /api/material-offers/` – Publish recyclable material offer.
- `GET /api/material-offers/` – Browse & filter offers (`category`, `city`, `status`, `transfer_mode`, `min_quantity`). No automated matching or scoring.
- `GET /api/material-offers/{id}/` – Offer details.
- `PATCH /api/material-offers/{id}/` – Owner edits or withdraws (`withdrawn`) offer.
- `POST /api/material-offers/{id}/interest/` – Interested user submits manual contact/interest note.

## 7. Autonomous AI Agent (`/api/assistant/`)
- `POST /api/assistant/chat/` – Send message (and optional `scan_id` or `image`) to Python agent orchestrator; returns structured response, executed tools trace, and uncertainty flags.
- `GET /api/assistant/history/` – Retrieve user's agent conversation history.

## 8. Analytics & Municipal Operations (`/api/analytics/`, `/api/municipal/`)
- `GET /api/analytics/overview/` – Real DB counts (total scans, recyclable vs non-recyclable, active requests, reports, challenges).
- `GET /api/analytics/categories/` – Category & material distribution via Pandas.
- `GET /api/analytics/activity/` – Daily/weekly/monthly time series via Pandas.
- `GET /api/municipal/overview/` – Admin-only operational metrics (open/resolved/overdue reports, pickup completion rate, average resolution time from actual timestamps, period-over-period factual insights).
- `GET /api/municipal/hotspots/` – Admin hotspot clusters aggregated from actual report coordinates.
- `POST /api/municipal/insights/dismiss/` – Admin dismisses an operational insight.

## 9. Eco Challenges, Feedback & Admin (`/api/challenges/`, `/api/feedback/`, `/api/admin/`)
- `GET /api/challenges/` – Active challenges, user progress, points, leaderboard, badges.
- `POST /api/challenges/{id}/join/` – Join a challenge.
- `POST /api/challenges/{id}/progress/` – Log progress (distinguishing `self_reported` vs `scan_verified`).
- `POST /api/feedback/` / `GET /api/feedback/` – Submit & moderate feedback across scans, rules, centers, pickups, reports, offers.
- `GET/POST/PATCH/DELETE /api/admin/...` – Protected admin endpoints for users, categories, materials, rules, centers, challenges, and moderation.
