"""Scikit-learn evaluation script for the EcoSort AI computer vision classifier."""

from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import List

from sklearn.metrics import accuracy_score, classification_report, confusion_matrix

from ai.vision.classifier import get_vision_classifier


def evaluate_directory(dataset_dir: Path) -> dict:
    """Evaluate vision classifier on a folder structured as dataset_dir/<category_slug>/*.jpg."""
    classifier = get_vision_classifier()
    y_true: List[str] = []
    y_pred: List[str] = []
    confidences: List[float] = []

    for category_dir in sorted(p for p in dataset_dir.iterdir() if p.is_dir()):
        true_slug = category_dir.name
        for img_path in category_dir.iterdir():
            if img_path.suffix.lower() not in {".jpg", ".jpeg", ".png", ".webp"}:
                continue
            prediction = classifier.predict(img_path)
            y_true.append(true_slug)
            y_pred.append(prediction.category_slug)
            confidences.append(prediction.confidence_score)

    if not y_true:
        return {"error": f"No labeled images found under {dataset_dir}"}

    labels = sorted(set(y_true) | set(y_pred))
    return {
        "samples_evaluated": len(y_true),
        "accuracy": round(float(accuracy_score(y_true, y_pred)), 4),
        "mean_confidence": round(sum(confidences) / len(confidences), 4),
        "labels": labels,
        "confusion_matrix": confusion_matrix(y_true, y_pred, labels=labels).tolist(),
        "report": classification_report(y_true, y_pred, labels=labels, output_dict=True, zero_division=0),
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Evaluate EcoSort CV classifier on labeled folder.")
    parser.add_argument("dataset_dir", type=Path, help="Path to directory of <category_slug> subfolders")
    args = parser.parse_args()
    print(json.dumps(evaluate_directory(args.dataset_dir), indent=2))
