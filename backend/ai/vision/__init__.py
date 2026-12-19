"""Computer vision package for waste object and material classification."""

from .classifier import VisionModelUnavailableError, WasteVisionClassifier, get_vision_classifier
from .taxonomy import CANONICAL_CATEGORIES, PROMPT_PROTOTYPES

__all__ = [
    "CANONICAL_CATEGORIES",
    "PROMPT_PROTOTYPES",
    "VisionModelUnavailableError",
    "WasteVisionClassifier",
    "get_vision_classifier",
]
