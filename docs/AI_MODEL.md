# EcoSort AI – Computer Vision & AI Model Report

## 1. Model Selection

**Selected Model**: `openai/clip-vit-base-patch32` via Hugging Face `transformers` (`CLIPModel`, `CLIPProcessor`) running on PyTorch (`CPU` / optional `CUDA`).

### Evaluation Criteria
- **Category Coverage**: Standard TrashNet models only cover 6 classes (`cardboard`, `glass`, `metal`, `paper`, `plastic`, `trash`), missing `organic`, `electronic`, `textile`, `batteries`, and `hazardous`. Zero-shot CLIP Vision-Language inference supports all **12 EcoSort waste categories** natively via fine-grained object + material text prototypes.
- **Specific Object & Material Detection**: By scoring ~40 specific waste-item visual prompts (e.g., `"a photo of a clear plastic PET water bottle"`, `"a photo of an aluminum soda can"`, `"a photo of AA batteries"`, `"a photo of an old smartphone or circuit board"`, `"a photo of food scraps and organic peel"`), the Python postprocessing layer derives:
  1. `detected_object` (most probable object label)
  2. `main_material` (derived from the winning object prototype)
  3. `waste_category` (aggregated probability across category prototypes)
  4. `possible_contamination` (assessed from material/category rules + secondary signal)
- **Visual Embedding Reuse**: The same 512-dimensional L2-normalized CLIP image embedding is reused in Module 13 (`WasteProblemReport`) to compute cosine similarity against recent nearby reports for explainable duplicate-report detection.
- **License & Deployment**: MIT License; ~600 MB weights downloaded on first use and cached locally in Hugging Face cache; runs on CPU in <1 second per image after warmup.

## 2. Dataset Reference & Mapping Layer

- Reference taxonomy aligned with **TrashNet** (6 core recyclable classes) extended with **TACO / WasteNet** real-world household categories (e-waste, batteries, textiles, organics, hazardous household items, mixed waste, unknown).
- Implemented in `backend/ai/vision/taxonomy.py` as a pure Python mapping layer connecting object prompts → materials → canonical 12 `WasteCategory` slugs.

## 3. Confidence & Uncertainty Decision System

Softmax probabilities over the 12 waste categories + margin between top-1 and top-2 categories determine the confidence tier:
- **High Confidence** (`score >= 0.60` and `margin >= 0.15`): Present classification, material, and disposal guidance.
- **Medium Confidence** (`0.35 <= score < 0.60` or `margin < 0.15`): Present prediction with an explicit uncertainty warning and prompt user to verify.
- **Low Confidence** (`score < 0.35` or `"unknown"` wins): Refuse to assert a definitive category; ask the user to retake/upload a clearer photo or manually select the waste category.

## 4. Known Limitations

1. Zero-shot CLIP is sensitive to cluttered backgrounds, severe motion blur, and extreme occlusion.
2. Visual inspection alone cannot verify internal resin codes (e.g., PET #1 vs PVC #3) or chemical toxicity of unlabeled liquids; the system explicitly flags uncertainty and warns users about hazardous/battery items.
3. User corrections stored via feedback are reviewed by administrators and are **never** used to automatically retrain production weights without validation.
