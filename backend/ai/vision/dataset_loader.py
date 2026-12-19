"""Dataset inspection and verification utilities for waste classification evaluation."""

from __future__ import annotations

from pathlib import Path
from typing import Dict, List

import pandas as pd

from ai.vision.taxonomy import CANONICAL_CATEGORIES

SUPPORTED_IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".webp"}


def summarize_dataset_directory(dataset_dir: Path) -> Dict[str, object]:
    """Scan a category-structured dataset directory and compute class balance with Pandas."""
    if not dataset_dir.exists() or not dataset_dir.is_dir():
        return {"ok": False, "error": f"Dataset directory not found: {dataset_dir}"}

    canonical_slugs = {str(c["slug"]) for c in CANONICAL_CATEGORIES}
    rows: List[Dict[str, object]] = []

    for sub in sorted(p for p in dataset_dir.iterdir() if p.is_dir()):
        slug = sub.name.lower()
        img_files = [f for f in sub.iterdir() if f.is_file() and f.suffix.lower() in SUPPORTED_IMAGE_EXTS]
        rows.append(
            {
                "category_slug": slug,
                "is_canonical": slug in canonical_slugs,
                "image_count": len(img_files),
            }
        )

    if not rows:
        return {"ok": False, "error": "No category subdirectories found."}

    df = pd.DataFrame(rows)
    total = int(df["image_count"].sum())
    return {
        "ok": True,
        "dataset_dir": str(dataset_dir),
        "total_images": total,
        "category_count": int(len(df)),
        "categories": df.to_dict(orient="records"),
        "unknown_categories": df.loc[~df["is_canonical"], "category_slug"].tolist(),
    }
