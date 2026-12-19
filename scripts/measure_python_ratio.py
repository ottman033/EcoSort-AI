"""Measure custom executable source-code language composition for EcoSort AI.

Excludes third-party directories, build artifacts, documentation, data files,
and non-executable config files. Reports physical non-empty non-comment SLOC
to avoid artificially inflating Python percentage.
"""

from __future__ import annotations

import json
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent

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
    "migrations",
}

PYTHON_EXTS = {".py"}
NON_PYTHON_EXEC_EXTS = {".js", ".jsx", ".ts", ".tsx", ".css", ".sh", ".ps1"}


def count_sloc(file_path: Path, is_python: bool) -> int:
    """Count non-empty, non-single-line-comment executable lines."""
    count = 0
    try:
        text = file_path.read_text(encoding="utf-8", errors="ignore")
    except OSError:
        return 0

    for raw_line in text.splitlines():
        line = raw_line.strip()
        if not line:
            continue
        if is_python and line.startswith("#"):
            continue
        if not is_python and (line.startswith("//") or line.startswith("/*") or line.startswith("*")):
            continue
        count += 1
    return count


def measure_repository(root: Path = ROOT_DIR) -> dict:
    """Walk the repository and compute Python vs non-Python executable SLOC."""
    python_lines = 0
    other_lines = 0
    breakdown: dict[str, int] = {}
    file_counts: dict[str, int] = {"python_files": 0, "other_files": 0}

    for path in root.rglob("*"):
        if not path.is_file():
            continue
        if any(part in EXCLUDED_DIRS for part in path.parts):
            continue

        ext = path.suffix.lower()
        if ext in PYTHON_EXTS:
            sloc = count_sloc(path, is_python=True)
            python_lines += sloc
            breakdown[ext] = breakdown.get(ext, 0) + sloc
            file_counts["python_files"] += 1
        elif ext in NON_PYTHON_EXEC_EXTS:
            sloc = count_sloc(path, is_python=False)
            other_lines += sloc
            breakdown[ext] = breakdown.get(ext, 0) + sloc
            file_counts["other_files"] += 1

    total = python_lines + other_lines
    python_pct = round((python_lines / total) * 100, 2) if total > 0 else 0.0
    other_pct = round((other_lines / total) * 100, 2) if total > 0 else 0.0

    return {
        "python_sloc": python_lines,
        "other_sloc": other_lines,
        "total_executable_sloc": total,
        "python_percentage": python_pct,
        "other_percentage": other_pct,
        "meets_90_percent_target": python_pct >= 90.0 if total > 0 else False,
        "by_extension": breakdown,
        "file_counts": file_counts,
    }


if __name__ == "__main__":
    print(json.dumps(measure_repository(), indent=2))
