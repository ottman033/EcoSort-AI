"""Real PyTorch + Hugging Face vision classification engine (CLIP & lightweight MobileNetV2)."""

from __future__ import annotations

import logging
import os
import threading
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Dict, List, Optional

import numpy as np
from PIL import Image

from .preprocessing import ImageDiagnostics, load_and_preprocess_image
from .taxonomy import CANONICAL_CATEGORIES, PROMPT_PROTOTYPES, map_imagenet_label_to_waste

logger = logging.getLogger(__name__)


class VisionModelUnavailableError(RuntimeError):
    """Raised when the configured computer vision model cannot be loaded or executed."""


@dataclass
class VisionPrediction:
    """Structured prediction returned by the computer vision pipeline."""

    detected_object: str
    main_material: str
    category_slug: str
    category_name: str
    confidence_score: float
    confidence_margin: float
    confidence_tier: str
    recyclability_status: str
    possible_contamination: str
    environmental_note: str
    top_candidates: List[Dict[str, object]]
    diagnostics: ImageDiagnostics
    model_name: str
    image_embedding: List[float]
    uncertainty_message: str


class WasteVisionClassifier:
    """Thread-safe PyTorch/HF waste classifier supporting CLIP zero-shot and lightweight MobileNetV2."""

    def __init__(
        self,
        model_id: Optional[str] = None,
        device: Optional[str] = None,
    ) -> None:
        default_model = (
            "google/mobilenet_v2_1.0_224"
            if (os.getenv("RENDER") or os.getenv("RENDER_EXTERNAL_HOSTNAME"))
            else "openai/clip-vit-base-patch32"
        )
        self.model_id = model_id or os.getenv("ECOSORT_CV_MODEL_ID") or default_model
        self.device = device or os.getenv("ECOSORT_CV_DEVICE", "cpu")
        self._is_clip = "clip" in self.model_id.lower()
        self._lock = threading.Lock()
        self._model = None
        self._processor = None
        self._text_features: Optional[Any] = None
        self._category_names = {str(c["slug"]): str(c["name"]) for c in CANONICAL_CATEGORIES}

    def _ensure_loaded(self) -> None:
        if self._model is not None and self._processor is not None:
            if not self._is_clip or self._text_features is not None:
                return
        with self._lock:
            if self._model is not None:
                return
            try:
                import torch

                if self._is_clip:
                    from transformers import CLIPModel, CLIPProcessor

                    logger.info("Loading CLIP vision model '%s' on %s...", self.model_id, self.device)
                    processor = CLIPProcessor.from_pretrained(self.model_id)
                    model = CLIPModel.from_pretrained(self.model_id)
                    model.to(self.device)
                    model.eval()

                    prompts = [p.prompt for p in PROMPT_PROTOTYPES]
                    text_inputs = processor(text=prompts, return_tensors="pt", padding=True, truncation=True)
                    text_inputs = {k: v.to(self.device) for k, v in text_inputs.items()}
                    with torch.no_grad():
                        text_features = model.get_text_features(**text_inputs)
                        text_features = text_features / text_features.norm(dim=-1, keepdim=True)
                    self._text_features = text_features
                else:
                    from transformers import AutoImageProcessor, AutoModelForImageClassification

                    logger.info("Loading lightweight vision model '%s' on %s...", self.model_id, self.device)
                    processor = AutoImageProcessor.from_pretrained(self.model_id)
                    model = AutoModelForImageClassification.from_pretrained(self.model_id)
                    model.to(self.device)
                    model.eval()

                self._processor = processor
                self._model = model
                logger.info("Vision model '%s' loaded successfully.", self.model_id)
            except Exception as exc:
                logger.exception("Failed to load vision model '%s'", self.model_id)
                raise VisionModelUnavailableError(
                    f"Computer vision model '{self.model_id}' could not be loaded: {exc}"
                ) from exc

    @staticmethod
    def compute_confidence_tier(
        top_score: float,
        margin: float,
        category_slug: str,
        diagnostics: ImageDiagnostics,
    ) -> tuple[str, str]:
        """Determine high/medium/low confidence tier and explainable uncertainty message."""
        if category_slug == "unknown" or top_score < 0.25:
            return (
                "low",
                "Low confidence: the object could not be reliably identified. "
                "Please upload a clearer photo or manually select the waste category.",
            )
        if top_score >= 0.45 and margin >= 0.08 and not diagnostics.is_blurry:
            return (
                "high",
                "High visual confidence based on model classification. "
                "Always verify local resin codes and contamination before sorting.",
            )
        if top_score >= 0.25:
            return (
                "medium",
                "Medium confidence: visual features overlap with similar waste materials. "
                "Review the predicted category and confirm or correct if needed.",
            )
        return (
            "low",
            "Low confidence: please retake the image with better framing or choose the category manually.",
        )

    def _predict_clip(self, pil_img: Image.Image, diagnostics: ImageDiagnostics) -> VisionPrediction:
        import torch

        inputs = self._processor(images=pil_img, return_tensors="pt")
        inputs = {k: v.to(self.device) for k, v in inputs.items()}
        with torch.no_grad():
            image_features = self._model.get_image_features(**inputs)
            image_features = image_features / image_features.norm(dim=-1, keepdim=True)
            logits = (image_features @ self._text_features.T).squeeze(0) * 20.0
            probs = torch.softmax(logits, dim=-1).cpu().numpy()
            embedding = image_features.squeeze(0).cpu().numpy().tolist()

        category_scores: Dict[str, float] = {str(c["slug"]): 0.0 for c in CANONICAL_CATEGORIES}
        best_proto_per_cat: Dict[str, tuple[float, int]] = {}
        for idx, proto in enumerate(PROMPT_PROTOTYPES):
            p_score = float(probs[idx])
            category_scores[proto.category_slug] += p_score
            prev = best_proto_per_cat.get(proto.category_slug)
            if prev is None or p_score > prev[0]:
                best_proto_per_cat[proto.category_slug] = (p_score, idx)

        ranked_categories = sorted(category_scores.items(), key=lambda kv: kv[1], reverse=True)
        top_cat_slug, top_cat_score = ranked_categories[0]
        second_cat_score = ranked_categories[1][1] if len(ranked_categories) > 1 else 0.0
        margin = max(0.0, top_cat_score - second_cat_score)
        winning_proto = PROMPT_PROTOTYPES[best_proto_per_cat[top_cat_slug][1]]

        tier, uncertainty_msg = self.compute_confidence_tier(top_cat_score, margin, top_cat_slug, diagnostics)
        if diagnostics.warnings:
            uncertainty_msg = f"{uncertainty_msg} Visual note: {' '.join(diagnostics.warnings)}"

        top_candidates = [
            {"category_slug": slug, "category_name": self._category_names.get(slug, slug), "confidence": round(float(score), 4)}
            for slug, score in ranked_categories[:4]
        ]

        return VisionPrediction(
            detected_object=winning_proto.detected_object,
            main_material=winning_proto.main_material,
            category_slug=top_cat_slug,
            category_name=self._category_names.get(top_cat_slug, top_cat_slug),
            confidence_score=round(float(top_cat_score), 4),
            confidence_margin=round(float(margin), 4),
            confidence_tier=tier,
            recyclability_status=winning_proto.recyclable_status,
            possible_contamination=winning_proto.possible_contamination,
            environmental_note=winning_proto.environmental_note,
            top_candidates=top_candidates,
            diagnostics=diagnostics,
            model_name=self.model_id,
            image_embedding=[round(float(v), 6) for v in embedding],
            uncertainty_message=uncertainty_msg,
        )

    def _predict_image_classifier(self, pil_img: Image.Image, diagnostics: ImageDiagnostics) -> VisionPrediction:
        import torch

        inputs = self._processor(images=pil_img, return_tensors="pt")
        inputs = {k: v.to(self.device) for k, v in inputs.items()}
        with torch.no_grad():
            outputs = self._model(**inputs)
            probs = torch.softmax(outputs.logits.squeeze(0), dim=-1).cpu().numpy()

        top_indices = np.argsort(probs)[::-1][:10]
        id2label = self._model.config.id2label
        category_scores: Dict[str, float] = {str(c["slug"]): 0.0 for c in CANONICAL_CATEGORIES}
        winning_meta: Optional[Dict[str, str]] = None
        winning_cat = "unknown"

        for rank, idx in enumerate(top_indices):
            label = str(id2label.get(int(idx), id2label.get(str(int(idx)), "unknown")))
            mapped = map_imagenet_label_to_waste(label)
            p_score = float(probs[int(idx)])
            category_scores[mapped["category_slug"]] += p_score
            if rank == 0 or (winning_cat == "unknown" and mapped["category_slug"] != "unknown" and p_score >= 0.10):
                winning_meta = mapped
                winning_cat = mapped["category_slug"]

        ranked_categories = sorted(category_scores.items(), key=lambda kv: kv[1], reverse=True)
        top_cat_slug, top_cat_score = ranked_categories[0]
        second_cat_score = ranked_categories[1][1] if len(ranked_categories) > 1 else 0.0
        margin = max(0.0, top_cat_score - second_cat_score)
        meta = winning_meta or map_imagenet_label_to_waste("unknown")

        tier, uncertainty_msg = self.compute_confidence_tier(top_cat_score, margin, top_cat_slug, diagnostics)
        if diagnostics.warnings:
            uncertainty_msg = f"{uncertainty_msg} Visual note: {' '.join(diagnostics.warnings)}"

        top_candidates = [
            {"category_slug": slug, "category_name": self._category_names.get(slug, slug), "confidence": round(float(score), 4)}
            for slug, score in ranked_categories[:4]
        ]
        # Normalized top-64 logit vector as lightweight embedding for duplicate similarity
        raw_logits = outputs.logits.squeeze(0).cpu().numpy()[:64]
        norm = float(np.linalg.norm(raw_logits)) or 1.0
        embedding = (raw_logits / norm).tolist()

        return VisionPrediction(
            detected_object=meta["detected_object"],
            main_material=meta["main_material"],
            category_slug=top_cat_slug,
            category_name=self._category_names.get(top_cat_slug, top_cat_slug),
            confidence_score=round(float(top_cat_score), 4),
            confidence_margin=round(float(margin), 4),
            confidence_tier=tier,
            recyclability_status=meta["recyclability_status"],
            possible_contamination="Inspect item for moisture, food residue, or mixed materials before sorting.",
            environmental_note=meta["environmental_note"],
            top_candidates=top_candidates,
            diagnostics=diagnostics,
            model_name=self.model_id,
            image_embedding=[round(float(v), 6) for v in embedding],
            uncertainty_message=uncertainty_msg,
        )

    def predict(self, image_source: str | Path | Image.Image) -> VisionPrediction:
        """Run preprocessing, PyTorch inference, category aggregation, and uncertainty scoring."""
        pil_img, _norm_np, diagnostics = load_and_preprocess_image(image_source)
        self._ensure_loaded()

        assert self._processor is not None
        assert self._model is not None

        try:
            if self._is_clip:
                assert self._text_features is not None
                return self._predict_clip(pil_img, diagnostics)
            return self._predict_image_classifier(pil_img, diagnostics)
        except Exception as exc:
            raise VisionModelUnavailableError(f"Inference failed: {exc}") from exc


def cosine_similarity(vec_a: List[float], vec_b: List[float]) -> float:
    """Compute cosine similarity between two stored image embeddings."""
    if not vec_a or not vec_b or len(vec_a) != len(vec_b):
        return 0.0
    a = np.asarray(vec_a, dtype=np.float32)
    b = np.asarray(vec_b, dtype=np.float32)
    denom = float(np.linalg.norm(a) * np.linalg.norm(b))
    if denom == 0.0:
        return 0.0
    return float(np.dot(a, b) / denom)


_CLASSIFIER_SINGLETON: Optional[WasteVisionClassifier] = None
_SINGLETON_LOCK = threading.Lock()


def get_vision_classifier() -> WasteVisionClassifier:
    """Return process-wide lazy-loaded WasteVisionClassifier instance."""
    global _CLASSIFIER_SINGLETON
    if _CLASSIFIER_SINGLETON is None:
        with _SINGLETON_LOCK:
            if _CLASSIFIER_SINGLETON is None:
                _CLASSIFIER_SINGLETON = WasteVisionClassifier()
    return _CLASSIFIER_SINGLETON
