"""Create a clean, distribution-ready export folder and zip archive of EcoSort AI.

Excludes virtual environments, node_modules, build outputs, local databases,
caches, and uploaded test media so the exported folder is clean and portable.
"""

from __future__ import annotations

import json
import shutil
import zipfile
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
EXPORT_DIR = ROOT_DIR.parent / "ecosort-ai-export"
EXPORT_ZIP = ROOT_DIR.parent / "ecosort-ai-export.zip"

EXCLUDED_DIRS = {
    ".git",
    ".venv",
    "venv",
    "node_modules",
    "__pycache__",
    "dist",
    "build",
    "staticfiles",
    "media",
    ".pytest_cache",
    ".ruff_cache",
}

EXCLUDED_FILES = {
    "db.sqlite3",
    "db.sqlite3-journal",
    ".env",
}


def should_skip(path: Path) -> bool:
    if any(part in EXCLUDED_DIRS for part in path.parts):
        return True
    if path.name in EXCLUDED_FILES or path.suffix in {".pyc", ".pyo"}:
        return True
    return False


def export_project() -> dict:
    if EXPORT_DIR.exists():
        shutil.rmtree(EXPORT_DIR)
    EXPORT_DIR.mkdir(parents=True, exist_ok=True)

    copied_files = 0
    for src in ROOT_DIR.rglob("*"):
        if not src.is_file():
            continue
        rel = src.relative_to(ROOT_DIR)
        if should_skip(rel):
            continue
        dest = EXPORT_DIR / rel
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(src, dest)
        copied_files += 1

    if EXPORT_ZIP.exists():
        EXPORT_ZIP.unlink()
    with zipfile.ZipFile(EXPORT_ZIP, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        for file_path in EXPORT_DIR.rglob("*"):
            if file_path.is_file():
                zf.write(file_path, arcname=Path("ecosort-ai") / file_path.relative_to(EXPORT_DIR))

    return {
        "source_dir": str(ROOT_DIR),
        "export_dir": str(EXPORT_DIR),
        "export_zip": str(EXPORT_ZIP),
        "exported_file_count": copied_files,
        "zip_size_kb": round(EXPORT_ZIP.stat().st_size / 1024, 2),
    }


if __name__ == "__main__":
    print(json.dumps(export_project(), indent=2))
