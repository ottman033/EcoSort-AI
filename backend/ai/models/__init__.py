"""Scikit-learn confidence calibration and fallback tabular material feature model."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Dict, List, Tuple

import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import StandardScaler


@dataclass
class CalibrationReport:
    """Summary of calibrated confidence predictions."""

    expected_calibration_error: float
    brier_score: float
    sample_count: int


def compute_ece_and_brier(probabilities: List[float], correct_flags: List[int], n_bins: int = 10) -> CalibrationReport:
    """Compute Expected Calibration Error (ECE) and Brier score using NumPy."""
    if not probabilities or len(probabilities) != len(correct_flags):
        return CalibrationReport(expected_calibration_error=0.0, brier_score=0.0, sample_count=0)

    probs = np.clip(np.asarray(probabilities, dtype=np.float64), 0.0, 1.0)
    y = np.asarray(correct_flags, dtype=np.float64)
    brier = float(np.mean((probs - y) ** 2))

    bins = np.linspace(0.0, 1.0, n_bins + 1)
    ece = 0.0
    total = len(probs)
    for idx in range(n_bins):
        lo, hi = bins[idx], bins[idx + 1]
        mask = (probs >= lo) & (probs <= hi if idx == n_bins - 1 else probs < hi)
        if np.any(mask):
            bin_acc = float(np.mean(y[mask]))
            bin_conf = float(np.mean(probs[mask]))
            ece += (np.sum(mask) / total) * abs(bin_acc - bin_conf)

    return CalibrationReport(
        expected_calibration_error=round(float(ece), 4),
        brier_score=round(brier, 4),
        sample_count=total,
    )


class EmbeddingLinearProbe:
    """Lightweight Scikit-learn LogisticRegression probe over 512-d CLIP image embeddings."""

    def __init__(self) -> None:
        self.scaler = StandardScaler()
        self.clf = LogisticRegression(max_iter=500, random_state=42)
        self.is_fitted = False

    def fit(self, embeddings: np.ndarray, labels: List[str]) -> Dict[str, object]:
        """Fit linear probe on labeled CLIP embeddings."""
        if len(embeddings) < 2 or len(set(labels)) < 2:
            raise ValueError("At least 2 samples across 2 distinct classes are required to train probe.")
        scaled = self.scaler.fit_transform(embeddings)
        self.clf.fit(scaled, labels)
        self.is_fitted = True
        train_acc = float(self.clf.score(scaled, labels))
        return {"samples": len(labels), "classes": list(self.clf.classes_), "train_accuracy": round(train_acc, 4)}

    def predict_proba_top(self, embedding: np.ndarray) -> Tuple[str, float]:
        """Predict top category and calibrated probability for a single embedding."""
        if not self.is_fitted:
            raise RuntimeError("EmbeddingLinearProbe must be fitted before prediction.")
        scaled = self.scaler.transform(embedding.reshape(1, -1))
        probs = self.clf.predict_proba(scaled)[0]
        best_idx = int(np.argmax(probs))
        return str(self.clf.classes_[best_idx]), round(float(probs[best_idx]), 4)
