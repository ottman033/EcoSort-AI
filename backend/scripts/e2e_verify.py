"""End-to-end verification script running real CLIP inference on a sample image via Django APIClient."""

from __future__ import annotations

import json
import os
import sys
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BASE_DIR))
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
os.environ.setdefault("USE_SQLITE_FALLBACK", "True")

import django  # noqa: E402

django.setup()

from django.contrib.auth import get_user_model  # noqa: E402
from django.core.management import call_command  # noqa: E402
from PIL import Image, ImageDraw  # noqa: E402
from rest_framework.test import APIClient  # noqa: E402

User = get_user_model()


def main() -> None:
    call_command("migrate", verbosity=0)
    call_command("seed_ecosort_data", verbosity=0)

    citizen = User.objects.get(username="citizen_demo")
    client = APIClient()
    client.force_authenticate(user=citizen)

    # Create a clean synthetic bottle-shaped test image
    img_path = BASE_DIR / "media" / "e2e_sample.png"
    img_path.parent.mkdir(parents=True, exist_ok=True)
    img = Image.new("RGB", (256, 256), color=(240, 244, 248))
    draw = ImageDraw.Draw(img)
    draw.rectangle([95, 55, 161, 210], fill=(160, 210, 240), outline=(40, 100, 150), width=3)
    draw.rectangle([115, 30, 141, 55], fill=(20, 90, 170))
    img.save(img_path)

    with img_path.open("rb") as fh:
        scan_resp = client.post("/api/scans/", {"image": fh, "city": "Casablanca"}, format="multipart")

    summary = {
        "scan_http_status": scan_resp.status_code,
        "scan_result": scan_resp.data.get("result") if hasattr(scan_resp, "data") else None,
        "ui_schema_status": client.get("/api/ui-schema/").status_code,
        "analytics_overview": client.get("/api/analytics/overview/").data,
    }
    print(json.dumps(summary, indent=2, default=str))


if __name__ == "__main__":
    main()
