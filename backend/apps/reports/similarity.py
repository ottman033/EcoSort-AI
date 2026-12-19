"""Visual and spatial similarity helpers for waste problem duplicate review."""

from __future__ import annotations

from pathlib import Path

import cv2
import numpy as np


def compute_hsv_histogram(image_path: str | Path) -> list[float]:
    """Compute a normalized 3D HSV color histogram vector via OpenCV."""
    img = cv2.imread(str(image_path))
    if img is None:
        return []
    hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
    hist = cv2.calcHist([hsv], [0, 1], None, [16, 16], [0, 180, 0, 256])
    cv2.normalize(hist, hist)
    return hist.flatten().astype(float).tolist()


def histogram_bhattacharyya_similarity(hist_a: list[float], hist_b: list[float]) -> float:
    """Return similarity score in [0, 1] where 1.0 indicates identical color distribution."""
    if not hist_a or not hist_b or len(hist_a) != len(hist_b):
        return 0.0
    a = np.asarray(hist_a, dtype=np.float32)
    b = np.asarray(hist_b, dtype=np.float32)
    dist = float(cv2.compareHist(a, b, cv2.HISTCMP_BHATTACHARYYA))
    return round(max(0.0, min(1.0, 1.0 - dist)), 4)
