"""Seed EcoSort AI knowledge base and clearly labeled Moroccan demonstration records."""

from __future__ import annotations

from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand

from ai.vision.taxonomy import CANONICAL_CATEGORIES
from apps.accounts.models import UserProfile
from apps.eco_challenges.models import EcoChallenge
from apps.marketplace.models import MaterialOffer
from apps.pickups.models import PickupRequest, RequestStatusHistory
from apps.recycling.models import RecyclingRule, WasteCategory, WasteMaterial
from apps.recycling_locations.models import RecyclingCenter
from apps.reports.models import ReportStatusHistory, WasteProblemReport
from apps.reports.services import compute_explainable_priority, obfuscate_coordinates

User = get_user_model()


class Command(BaseCommand):
    help = "Seed canonical waste categories, materials, general rules, and clearly labeled demo records."

    def handle(self, *args, **options) -> None:
        categories = {}
        for cat_data in CANONICAL_CATEGORIES:
            cat, _ = WasteCategory.objects.update_or_create(
                slug=cat_data["slug"],
                defaults={
                    "name": cat_data["name"],
                    "description": cat_data["description"],
                    "recyclable_default": cat_data["recyclable_default"],
                    "hazard_level": cat_data["hazard_level"],
                    "sorting_bin_color": cat_data["sorting_bin_color"],
                    "icon_name": cat_data["icon_name"],
                },
            )
            categories[cat.slug] = cat

        materials_seed = [
            ("pet-plastic-bottles", "PET Plastic Bottles (#1)", "plastic", True,
             "Empty completely, rinse lightly, and flatten to save space.",
             "Place in clean dry plastic stream.",
             "Leaving liquid inside or mixing greasy food-soiled plastic.",
             "Prefer refillable bottles where safe drinking water is available.", ""),
            ("office-paper", "Office & Newsprint Paper", "paper", True,
             "Keep dry and remove plastic folders or heavy metal binders.",
             "Bundle clean dry paper in the paper collection bin.",
             "Putting wet, greasy, or thermal receipt paper in paper recycling.",
             "Print double-sided and reuse scrap sheets before recycling.", ""),
            ("corrugated-cardboard", "Corrugated Cardboard", "cardboard", True,
             "Flatten boxes and remove excess plastic packing tape.",
             "Keep dry and place flattened cartons in cardboard stream.",
             "Mixing oil-soaked pizza boxes with clean cardboard.",
             "Reuse sturdy shipping boxes for storage or moving.", ""),
            ("container-glass", "Glass Bottles & Jars", "glass", True,
             "Rinse food residue and remove metal lids or corks.",
             "Place intact container glass in glass collection.",
             "Mixing ceramics, mirrors, or light bulbs with container glass.",
             "Returnable glass bottles reduce single-use packaging.", ""),
            ("aluminum-steel-cans", "Aluminum & Steel Cans", "metal", True,
             "Drain and rinse food or beverage cans; tuck sharp lids inside.",
             "Place clean metal cans in dry recyclables.",
             "Putting pressurized aerosol cans in household metal bins.",
             "Aluminum can be recycled repeatedly with high material recovery.", ""),
            ("household-organics", "Food Scraps & Yard Waste", "organic", False,
             "Remove plastic produce stickers and non-compostable packaging.",
             "Use home composting or local organic collection where provided.",
             "Throwing plastic bags into compost piles.",
             "Meal planning reduces avoidable food waste.", "Not suited for dry recyclable bins."),
            ("consumer-electronics", "Consumer Electronics & Cables", "electronic", True,
             "Back up and wipe personal data before drop-off; keep batteries intact.",
             "Bring to dedicated e-waste drop-off or request an e-waste pickup.",
             "Discarding phones or circuit boards in regular household trash.",
             "Repair or donate working electronics to extend device lifespan.",
             "Requires specialized e-waste handling; do not dismantle lithium batteries."),
            ("reusable-textiles", "Clean Textiles & Clothing", "textile", True,
             "Wash and dry garments; pack shoes in pairs.",
             "Donate wearable textiles or use designated textile drop-off points.",
             "Dropping off wet or moldy textiles which spoil clean donations.",
             "Repair garments or pass wearable clothes through community reuse.", ""),
            ("household-batteries", "Household & Lithium Batteries", "batteries", True,
             "Tape terminals on lithium or damaged batteries to prevent short circuits.",
             "Store in a dry non-metal container until dropped off at a battery collection point.",
             "Putting batteries in household bins where compaction can cause fires.",
             "Choose rechargeable NiMH cells where suitable.",
             "High fire and heavy-metal contamination risk; never burn or crush."),
            ("household-chemicals", "Paints, Solvents & Aerosols", "hazardous", False,
             "Keep tightly sealed in original labeled containers.",
             "Never pour down drains or place in regular bins.",
             "Mixing leftover chemicals together or puncturing aerosol cans.",
             "Buy only the paint/cleaner volume needed for a project.",
             "Requires authorized hazardous waste drop-off or municipal referral."),
            ("mixed-residual-waste", "Composite & Multi-layer Packaging", "mixed", False,
             "Separate any clean recyclable outer cardboard sleeves if detachable.",
             "Dispose in residual waste bin when multi-layer materials cannot be separated.",
             "Wish-cycling foil chip bags into plastic bins.",
             "Choose mono-material packaging where practical.", ""),
            ("unclassified-item", "Unclassified Waste Item", "unknown", False,
             "Inspect material markings or resin codes on the item.",
             "Retake a well-lit photo or consult an administrator/recycling guide.",
             "Guessing hazardous items are safe for general bins.",
             "Keep uncertain chemical or electronic items separate until verified.", ""),
        ]
        for slug, name, cat_slug, rec, prep, sort, mistakes, env, special in materials_seed:
            WasteMaterial.objects.update_or_create(
                slug=slug,
                defaults={
                    "name": name,
                    "category": categories[cat_slug],
                    "description": f"Standard guidance for {name}.",
                    "recyclable": rec,
                    "preparation_instructions": prep,
                    "sorting_instructions": sort,
                    "common_mistakes": mistakes,
                    "environmental_recommendations": env,
                    "special_disposal_requirements": special,
                },
            )

        rules_seed = [
            ("general-plastic", "plastic", "", RecyclingRule.SourceType.GENERAL_GUIDANCE,
             "General Plastic Sorting Guidance",
             "Empty, rinse, and flatten rigid PET (#1) and HDPE (#2) bottles before recycling.",
             "EcoSort General Knowledge Base"),
            ("general-batteries", "batteries", "", RecyclingRule.SourceType.GENERAL_GUIDANCE,
             "Safe Battery Collection Guidance",
             "Never dispose of batteries in household trash. Tape terminals and bring to a dedicated battery drop-off.",
             "EcoSort General Knowledge Base"),
            ("general-ewaste", "electronic", "", RecyclingRule.SourceType.GENERAL_GUIDANCE,
             "Electronic Waste Safety Guidance",
             "Wipe personal data and submit an e-waste pickup inquiry or drop off at an electronics collection point.",
             "EcoSort General Knowledge Base"),
            ("demo-casa-plastic", "plastic", "Casablanca", RecyclingRule.SourceType.DEMO,
             "Casablanca Demo Sorting Guidance (Sample)",
             "Sample demonstration rule: separate clean bottles and cardboard from wet organic household waste.",
             "Demo Seed (Not an official municipal regulation)"),
        ]
        for title_key, cat_slug, city, src_type, title, instr, attr in rules_seed:
            RecyclingRule.objects.update_or_create(
                title=title,
                city=city,
                defaults={
                    "category": categories[cat_slug],
                    "rule_source_type": src_type,
                    "source_attribution": attr,
                    "instructions": instr,
                    "is_active": True,
                },
            )

        demo_centers = [
            {
                "name": "Casablanca EcoDrop Hub (Demo)",
                "city": "Casablanca",
                "neighborhood": "Maarif",
                "address": "Sample District Point, Maarif, Casablanca (Demo Data)",
                "latitude": 33.5822,
                "longitude": -7.6324,
                "cats": ["plastic", "paper", "cardboard", "glass", "metal", "electronic", "batteries"],
                "hours": "Demo schedule: Mon-Sat 09:00-17:00 (Unverified)",
                "note": "Demonstration entry for hackathon testing; not a verified municipal partner.",
            },
            {
                "name": "Rabat Agdal Sorting Point (Demo)",
                "city": "Rabat",
                "neighborhood": "Agdal",
                "address": "Sample Drop-off Location, Agdal, Rabat (Demo Data)",
                "latitude": 33.9981,
                "longitude": -6.8498,
                "cats": ["plastic", "paper", "cardboard", "textile", "batteries"],
                "hours": "Demo schedule: Mon-Fri 08:30-16:30 (Unverified)",
                "note": "Demonstration entry for hackathon testing; not a verified municipal partner.",
            },
            {
                "name": "Marrakech Gueliz E-Waste & Battery Point (Demo)",
                "city": "Marrakech",
                "neighborhood": "Gueliz",
                "address": "Sample Collection Point, Gueliz, Marrakech (Demo Data)",
                "latitude": 31.6340,
                "longitude": -8.0102,
                "cats": ["electronic", "batteries", "metal", "glass"],
                "hours": "Opening hours unavailable",
                "note": "Demonstration entry for hackathon testing; verify local municipal drop-off points.",
            },
            {
                "name": "Tangier Ville Recycling Point (Demo)",
                "city": "Tangier",
                "neighborhood": "Centre Ville",
                "address": "Sample Collection Point, Tangier (Demo Data)",
                "latitude": 35.7767,
                "longitude": -5.8039,
                "cats": ["plastic", "cardboard", "paper", "glass"],
                "hours": "Opening hours unavailable",
                "note": "Demonstration entry for hackathon testing.",
            },
        ]
        for c in demo_centers:
            center, _ = RecyclingCenter.objects.update_or_create(
                name=c["name"],
                city=c["city"],
                defaults={
                    "neighborhood": c["neighborhood"],
                    "address": c["address"],
                    "latitude": c["latitude"],
                    "longitude": c["longitude"],
                    "opening_hours": c["hours"],
                    "verification_status": RecyclingCenter.VerificationStatus.DEMO,
                    "source_note": c["note"],
                    "is_demo_data": True,
                    "is_active": True,
                },
            )
            center.accepted_categories.set([categories[s] for s in c["cats"]])

        challenges_seed = [
            ("scan-3-plastics", "Scan & Sort 3 Plastic Items",
             "Use the AI Scanner to classify 3 plastic items accurately after joining.",
             EcoChallenge.Frequency.WEEKLY, "plastic", 3, 75, EcoChallenge.VerificationMode.SCAN_VERIFIED),
            ("scan-2-ewaste-or-batteries", "Audit 2 Electronic or Battery Items",
             "Identify 2 electronic or battery items with the AI Scanner for safe disposal guidance.",
             EcoChallenge.Frequency.WEEKLY, "batteries", 2, 90, EcoChallenge.VerificationMode.SCAN_VERIFIED),
            ("plastic-free-shopping-day", "Use Reusable Shopping Bags Today",
             "Bring reusable cloth bags instead of single-use plastic bags (self-reported).",
             EcoChallenge.Frequency.DAILY, "plastic", 1, 25, EcoChallenge.VerificationMode.SELF_REPORTED),
            ("sort-household-week", "7-Day Household Waste Sorting",
             "Separate dry recyclables from organic waste for a week (self-reported daily check-in).",
             EcoChallenge.Frequency.WEEKLY, "mixed", 7, 120, EcoChallenge.VerificationMode.SELF_REPORTED),
        ]
        for slug, title, desc, freq, cat_slug, target, pts, mode in challenges_seed:
            EcoChallenge.objects.update_or_create(
                slug=slug,
                defaults={
                    "title": title,
                    "description": desc,
                    "frequency": freq,
                    "target_category": categories[cat_slug],
                    "target_count": target,
                    "points": pts,
                    "verification_mode": mode,
                    "is_active": True,
                },
            )

        # Clearly labeled demonstration users and operational records
        demo_users = [
            ("citizen_demo", "citizen_demo@ecosort.local", "EcoDemo2026!", UserProfile.Role.CITIZEN, "Casablanca", "Maarif"),
            ("env_admin_demo", "env_admin_demo@ecosort.local", "EcoAdmin2026!", UserProfile.Role.ENV_ADMIN, "Casablanca", "Anfa"),
            ("admin_demo", "admin_demo@ecosort.local", "EcoRoot2026!", UserProfile.Role.ADMIN, "Rabat", "Agdal"),
        ]
        user_objs = {}
        for uname, email, pwd, role, city, hood in demo_users:
            u, created = User.objects.get_or_create(username=uname, defaults={"email": email})
            if created:
                u.set_password(pwd)
                u.is_staff = role in {UserProfile.Role.ENV_ADMIN, UserProfile.Role.ADMIN}
                u.is_superuser = role == UserProfile.Role.ADMIN
                u.save()
            prof = u.profile
            prof.role = role
            prof.city = city
            prof.neighborhood = hood
            prof.is_demo_data = True
            prof.save()
            user_objs[uname] = u

        citizen = user_objs["citizen_demo"]
        env_admin = user_objs["env_admin_demo"]

        if not PickupRequest.objects.filter(is_demo_data=True).exists():
            p = PickupRequest.objects.create(
                user=citizen,
                category=categories["cardboard"],
                request_type=PickupRequest.RequestType.RECYCLABLE_PICKUP,
                quantity=12,
                unit=PickupRequest.Unit.KG,
                city="Casablanca",
                neighborhood="Maarif",
                pickup_address="Demo Street 10, Maarif, Casablanca (Demo Record)",
                instructions="Flattened clean moving boxes ready near building entrance.",
                preferred_window="Saturday morning",
                status=PickupRequest.Status.UNDER_REVIEW,
                assigned_admin=env_admin,
                admin_note="Demo request under review by environmental administrator.",
                is_demo_data=True,
            )
            RequestStatusHistory.objects.create(
                pickup_request=p, from_status="", to_status=PickupRequest.Status.SUBMITTED,
                changed_by=citizen, note="Demo pickup request submitted.",
            )
            RequestStatusHistory.objects.create(
                pickup_request=p, from_status=PickupRequest.Status.SUBMITTED,
                to_status=PickupRequest.Status.UNDER_REVIEW,
                changed_by=env_admin, note="Demo review started.",
            )

        if not WasteProblemReport.objects.filter(is_demo_data=True).exists():
            obf_lat, obf_lng = obfuscate_coordinates(33.5841, -7.6305)
            rep = WasteProblemReport.objects.create(
                reporter=citizen,
                report_type=WasteProblemReport.ReportType.OVERFLOWING_BIN,
                user_confirmed_type=True,
                title="Overflowing street recycling bin (Demo Report)",
                description="Demonstration waste problem report near a busy market corner.",
                city="Casablanca",
                area_name="Maarif",
                location_description="Maarif district (Demo coordinates)",
                location_consent=True,
                latitude=33.5841,
                longitude=-7.6305,
                privacy_obfuscated_lat=obf_lat,
                privacy_obfuscated_lng=obf_lng,
                urgency=WasteProblemReport.Urgency.HIGH,
                status=WasteProblemReport.Status.ASSIGNED,
                assigned_admin=env_admin,
                is_demo_data=True,
            )
            score, expl = compute_explainable_priority(rep)
            rep.priority_score = score
            rep.priority_explanation = expl
            rep.save()
            ReportStatusHistory.objects.create(
                report=rep, from_status="", to_status=WasteProblemReport.Status.SUBMITTED,
                changed_by=citizen, note="Demo report submitted.",
            )
            ReportStatusHistory.objects.create(
                report=rep, from_status=WasteProblemReport.Status.SUBMITTED,
                to_status=WasteProblemReport.Status.ASSIGNED,
                changed_by=env_admin, note="Assigned in demo workflow.",
            )

        if not MaterialOffer.objects.filter(is_demo_data=True).exists():
            MaterialOffer.objects.create(
                owner=citizen,
                category=categories["cardboard"],
                title="Clean Flattened Moving Boxes (Demo Listing)",
                quantity=15,
                unit="kg",
                condition_notes="Dry, clean corrugated boxes stored indoors.",
                city="Casablanca",
                area_name="Maarif",
                availability_window="Weekends 10:00-14:00",
                transfer_mode=MaterialOffer.TransferMode.PICKUP,
                is_free=True,
                price_note="Free for collection (Demo)",
                status=MaterialOffer.Status.AVAILABLE,
                is_demo_data=True,
            )
            MaterialOffer.objects.create(
                owner=citizen,
                category=categories["plastic"],
                title="Sorted Clean PET Bottles (Demo Listing)",
                quantity=8,
                unit="kg",
                condition_notes="Rinsed clear plastic bottles, caps removed.",
                city="Rabat",
                area_name="Agdal",
                availability_window="Evenings after 18:00",
                transfer_mode=MaterialOffer.TransferMode.EITHER,
                is_free=True,
                price_note="Free for collection (Demo)",
                status=MaterialOffer.Status.AVAILABLE,
                is_demo_data=True,
            )

        self.stdout.write(self.style.SUCCESS("EcoSort AI knowledge base and labeled demo data seeded successfully."))
