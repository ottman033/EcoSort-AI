# EcoSort AI – Database Design

## 1. Entity Relationship Diagram

```mermaid
erDiagram
    User ||--|| UserProfile : has
    User ||--o{ WasteScan : creates
    User ||--o{ PickupRequest : submits
    User ||--o{ WasteProblemReport : reports
    User ||--o{ MaterialOffer : publishes
    User ||--o{ AgentInteraction : initiates
    User ||--o{ UserFeedback : submits
    User ||--o{ UserChallenge : joins
    User ||--o{ UserAchievement : earns

    WasteCategory ||--o{ WasteMaterial : groups
    WasteCategory ||--o{ RecyclingRule : governs
    WasteCategory ||--o{ ClassificationResult : classifies
    WasteCategory ||--o{ PickupRequest : categorizes
    WasteCategory ||--o{ MaterialOffer : categorizes
    WasteMaterial ||--o{ RecyclingRule : details

    WasteScan ||--o| ClassificationResult : produces
    WasteScan ||--o{ PickupRequest : spawns
    WasteScan ||--o{ UserFeedback : receives

    PickupRequest ||--o{ RequestStatusHistory : logs
    WasteProblemReport ||--o{ ReportStatusHistory : logs
    WasteProblemReport }o--o| WasteProblemReport : suspected_duplicate_of

    RecyclingCenter }o--o{ WasteCategory : accepts
    EcoChallenge ||--o{ UserChallenge : tracks
    MaterialOffer ||--o{ OfferInterest : receives
```

## 2. Core Models & Constraints

| Model | App | Key Fields & Constraints |
|---|---|---|
| `UserProfile` | `accounts` | `OneToOne(User)`, `role` (`citizen`, `env_admin`, `admin`), `city`, `neighborhood`, `avatar`, `preferences` (JSON), `is_restricted`, `is_demo_data` |
| `WasteCategory` | `recycling` | `slug` (unique), `name` (12 standard categories), `recyclable_default`, `hazard_level`, `icon_name` |
| `WasteMaterial` | `recycling` | `slug` (unique), `name`, `category` (FK), `description`, `preparation_steps`, `common_mistakes`, `special_disposal` |
| `RecyclingRule` | `recycling` | `category` (FK), `material` (FK nullable), `city`, `region`, `rule_source_type` (`general_guidance`, `official_local`, `demo`), `instructions`, `is_active` |
| `RecyclingCenter` | `recycling_locations` | `name`, `city`, `neighborhood`, `address`, `latitude`, `longitude`, `accepted_categories` (M2M), `opening_hours`, `contact_phone`, `contact_email`, `verification_status` (`verified`, `unverified`, `demo`), `is_demo_data` |
| `WasteScan` | `waste_classification` | `user` (FK), `image` (ImageField), `image_sha256` (indexed), `status`, `created_at` |
| `ClassificationResult` | `waste_classification` | `scan` (OneToOne), `detected_object`, `main_material`, `category` (FK), `confidence_score`, `confidence_tier` (`high`, `medium`, `low`), `recyclability_status`, `contamination_risk`, `recommendations` (JSON), `model_name`, `user_corrected_category` (FK nullable) |
| `PickupRequest` | `pickups` | `user` (FK), `source_scan` (FK nullable), `category` (FK), `request_type`, `quantity`, `unit`, `location_text`, `city`, `pickup_window`, `status` (state-machine validated), `assigned_admin` (FK nullable), `scheduled_for`, `is_demo_data` |
| `RequestStatusHistory` | `pickups` | `pickup_request` (FK), `from_status`, `to_status`, `changed_by` (FK), `note`, `created_at` |
| `WasteProblemReport` | `reports` | `reporter` (FK), `report_type`, `category` (FK nullable), `ai_suggested_type`, `user_confirmed_type`, `photo`, `after_photo`, `image_embedding` (JSON), `latitude`, `longitude`, `privacy_obfuscated_lat`, `privacy_obfuscated_lng`, `area_name`, `city`, `urgency`, `priority_score`, `priority_explanation` (JSON), `status`, `assigned_admin` (FK nullable), `suspected_duplicate_of` (self-FK nullable), `duplicate_reason`, `is_demo_data` |
| `ReportStatusHistory` | `reports` | `report` (FK), `from_status`, `to_status`, `changed_by` (FK), `note`, `created_at` |
| `MaterialOffer` | `marketplace` | `owner` (FK), `category` (FK), `title`, `quantity`, `unit`, `condition_notes`, `photo`, `city`, `area_name`, `availability_window`, `transfer_mode` (`pickup`, `drop_off`, `either`), `price_label`, `status`, `is_demo_data` |
| `OfferInterest` | `marketplace` | `offer` (FK), `interested_user` (FK), `message`, `contact_preference`, `created_at` (unique `(offer, interested_user)`) |
| `AgentInteraction` | `ai_agent` | `user` (FK), `session_id` (indexed), `user_message`, `agent_response`, `tools_called` (JSON), `tool_results` (JSON), `uncertainty_notes`, `created_at` |
| `UserFeedback` | `notifications` | `user` (FK), `target_type` (`scan`, `rule`, `center`, `pickup`, `report`, `offer`), `target_id`, `feedback_type`, `rating`, `comment`, `suggested_correction`, `moderation_status`, `reviewed_by` (FK nullable), `moderation_note` |
| `EcoChallenge` | `eco_challenges` | `slug` (unique), `title`, `description`, `frequency` (`daily`, `weekly`), `target_count`, `points`, `verification_mode` (`self_reported`, `scan_verified`), `is_active` |
| `UserChallenge` | `eco_challenges` | `user` (FK), `challenge` (FK), `progress_count`, `status`, `completed_at`, `verified_by_scans` (unique `(user, challenge)`) |
| `UserAchievement` | `eco_challenges` | `user` (FK), `code`, `title`, `description`, `awarded_at` (unique `(user, code)`) |
| `AdminInsightDismissal` | `environmental_analytics` | `admin_user` (FK), `insight_key`, `dismissed_at`, `reason` |

## 3. Explicitly Excluded Models
No `CollectorProfile`, `CooperativeProfile`, `CollectionAssignment`, `CollectionTask`, `BusinessOrganization`, `BusinessWasteLog`, `EnvironmentalMetric`, `ImpactRecord`, or `MatchRecommendation` models exist in this schema.
