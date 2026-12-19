"""Image preprocessing and OpenCV visual quality diagnostics."""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import Tuple

import cv2
import numpy as np
from PIL import Image, ImageOps


@dataclass
class ImageDiagnostics:
    """Visual quality checks computed via OpenCV and NumPy."""

    width: int
    height: int
    blur_variance: float
    mean_brightness: float
    is_blurry: bool
    is_poorly_lit: bool
    warnings: list[str]


def load_and_preprocess_image(
    image_source: str | Path | Image.Image,
    target_size: Tuple[int, int] = (224, 224),
) -> Tuple[Image.Image, np.ndarray, ImageDiagnostics]:
    """Load an image, normalize orientation/RGB, compute OpenCV quality checks, and resize."""
    if isinstance(image_source, Image.Image):
        pil_img = image_source.copy()
    else:
        pil_img = Image.open(image_source)

    pil_img = ImageOps.exif_transpose(pil_img).convert("RGB")
    orig_w, orig_h = pil_img.size

    rgb_array = np.array(pil_img)
    gray = cv2.cvtColor(rgb_array, cv2.COLOR_RGB2GRAY)

    blur_variance = float(cv2.Laplacian(gray, cv2.CV_64F).var())
    mean_brightness = float(np.mean(gray))

    warnings: list[str] = []
    is_blurry = blur_variance < 35.0
    is_poorly_lit = mean_brightness < 35.0 or mean_brightness > 235.0

    if is_blurry:
        warnings.append("Image appears blurry; visual confidence may be reduced.")
    if mean_brightness < 35.0:
        warnings.append("Image is very dark; better lighting improves material detection.")
    elif mean_brightness > 235.0:
        warnings.append("Image is overexposed; reduce glare for better accuracy.")

    resized_pil = pil_img.resize(target_size, Image.Resampling.BICUBIC)
    normalized_tensor_np = (np.asarray(resized_pil, dtype=np.float32) / 255.0)

    diagnostics = ImageDiagnostics(
        width=orig_w,
        height=orig_h,
        blur_variance=round(blur_variance, 2),
        mean_brightness=round(mean_brightness, 2),
        is_blurry=is_blurry,
        is_poorly_lit=is_poorly_lit,
        warnings=warnings,
    )
    return pil_img, normalized_tensor_np, diagnostics
