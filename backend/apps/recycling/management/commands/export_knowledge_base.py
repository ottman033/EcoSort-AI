"""Management command to export EcoSort recycling knowledge base as JSON."""

from __future__ import annotations

import json
from pathlib import Path

from django.core.management.base import BaseCommand

from apps.recycling.models import RecyclingRule, WasteCategory, WasteMaterial
from apps.recycling_locations.models import RecyclingCenter


class Command(BaseCommand):
    help = "Export canonical waste categories, materials, rules, and centers to JSON."

    def add_arguments(self, parser) -> None:
        parser.add_argument("--output", type=str, default="ecosort_knowledge_export.json")

    def handle(self, *args, **options) -> None:
        payload = {
            "categories": list(WasteCategory.objects.values("slug", "name", "recyclable_default", "hazard_level")),
            "materials": list(WasteMaterial.objects.values("slug", "name", "category__slug", "recyclable")),
            "rules": list(RecyclingRule.objects.values("title", "city", "rule_source_type", "instructions")),
            "centers": list(RecyclingCenter.objects.values("name", "city", "verification_status", "is_demo_data")),
        }
        out = Path(options["output"])
        out.write_text(json.dumps(payload, indent=2), encoding="utf-8")
        self.stdout.write(self.style.SUCCESS(f"Exported knowledge base to {out}"))
