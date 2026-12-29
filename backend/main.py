"""FastAPI backend server for NeuroVision AI Brain Tumor Classification."""

from __future__ import annotations

import logging
import os
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Any

os.environ.setdefault("TF_CPP_MIN_LOG_LEVEL", "2")

import keras
import numpy as np
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.concurrency import run_in_threadpool
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from gradcam import GradCAMExplainer
from preprocessing import preprocess_mri

logger = logging.getLogger("neurovision.backend")
logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")

CLASS_NAMES: list[str] = ["Glioma", "Meningioma", "No Tumor", "Pituitary"]
MAX_UPLOAD_BYTES = 15 * 1024 * 1024  # 15 MB

MODEL_STATE: dict[str, Any] = {
    "model": None,
    "explainer": None,
    "model_path": None,
}


def resolve_model_path() -> Path:
    """Locate neurovision5_model.keras from env var, workspace root, or backend dir."""
    env_path = os.getenv("MODEL_PATH")
    candidates = []
    if env_path:
        candidates.append(Path(env_path).expanduser().resolve())

    backend_dir = Path(__file__).resolve().parent
    candidates.extend(
        [
            backend_dir.parent / "neurovision5_model.keras",
            backend_dir / "neurovision5_model.keras",
            Path.cwd() / "neurovision5_model.keras",
        ]
    )

    for candidate in candidates:
        if candidate.is_file():
            return candidate

    searched = ", ".join(str(p) for p in candidates)
    raise FileNotFoundError(
        f"Model file 'neurovision5_model.keras' tidak ditemukan. Lokasi dicek: {searched}"
    )


@asynccontextmanager
async def lifespan(_app: FastAPI):
    model_path = resolve_model_path()
    logger.info("Memuat model Keras dari: %s", model_path)
    model = keras.models.load_model(str(model_path), compile=False)
    explainer = GradCAMExplainer(model)
    MODEL_STATE["model"] = model
    MODEL_STATE["explainer"] = explainer
    MODEL_STATE["model_path"] = str(model_path)
    logger.info(
        "Model berhasil dimuat. Input shape: %s | Output shape: %s | Grad-CAM layer: %s",
        model.input_shape,
        model.output_shape,
        explainer.target_layer_name,
    )
    yield
    MODEL_STATE["model"] = None
    MODEL_STATE["explainer"] = None


app = FastAPI(
    title="NeuroVision AI - Brain Tumor Classification API",
    description=(
        "API klasifikasi citra MRI tumor otak (Glioma, Meningioma, No Tumor, Pituitary) "
        "menggunakan OpenCV (Crop Brain Contour + CLAHE) dan model Keras."
    ),
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:4173",
        "http://127.0.0.1:4173",
        "*",
    ],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


class PredictionResponse(BaseModel):
    class_name: str
    confidence: float
    confidence_percentage: float
    probabilities: dict[str, float]
    preprocessed_image: str
    gradcam_image: str
    gradcam_heatmap: str
    gradcam_layer: str
    preprocessing_steps: list[str]
    original_size: list[int]
    cropped_size: list[int]


@app.get("/health")
async def health_check() -> dict[str, Any]:
    explainer = MODEL_STATE.get("explainer")
    return {
        "status": "ok",
        "model_loaded": MODEL_STATE["model"] is not None,
        "model_name": "neurovision5_model.keras",
        "gradcam_enabled": explainer is not None,
        "gradcam_layer": explainer.target_layer_name if explainer else None,
        "classes": CLASS_NAMES,
    }


@app.post("/predict", response_model=PredictionResponse)
async def predict(file: UploadFile = File(...)) -> PredictionResponse:
    explainer: GradCAMExplainer | None = MODEL_STATE.get("explainer")
    if explainer is None:
        raise HTTPException(
            status_code=503,
            detail="Model belum siap. Silakan coba lagi sesaat.",
        )

    if file.content_type and not file.content_type.startswith("image/"):
        raise HTTPException(
            status_code=400,
            detail=f"File harus berupa gambar (diterima: {file.content_type}).",
        )

    image_bytes = await file.read()
    if not image_bytes:
        raise HTTPException(status_code=400, detail="File gambar kosong.")

    if len(image_bytes) > MAX_UPLOAD_BYTES:
        raise HTTPException(
            status_code=400,
            detail="Ukuran file terlalu besar (maksimal 15 MB).",
        )

    try:
        preprocessed = await run_in_threadpool(preprocess_mri, image_bytes)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        logger.exception("Kesalahan saat preprocessing gambar MRI")
        raise HTTPException(
            status_code=500, detail="Terjadi kesalahan saat preprocessing gambar."
        ) from exc

    try:
        gradcam_res = await run_in_threadpool(
            explainer.predict_and_explain,
            preprocessed.model_input,
            preprocessed.resized_bgr,
        )
    except Exception as exc:
        logger.exception("Kesalahan saat menjalankan inferensi & Grad-CAM model Keras")
        raise HTTPException(
            status_code=500,
            detail="Terjadi kesalahan saat menjalankan prediksi dan Grad-CAM.",
        ) from exc

    probs = gradcam_res.probabilities
    if probs.shape[0] != len(CLASS_NAMES):
        raise HTTPException(
            status_code=500,
            detail=f"Jumlah output kelas model ({probs.shape[0]}) tidak sesuai ({len(CLASS_NAMES)}).",
        )

    predicted_index = gradcam_res.predicted_index
    predicted_class = CLASS_NAMES[predicted_index]
    confidence = float(probs[predicted_index])

    probabilities = {
        name: round(float(score), 6) for name, score in zip(CLASS_NAMES, probs)
    }

    return PredictionResponse(
        class_name=predicted_class,
        confidence=round(confidence, 6),
        confidence_percentage=round(confidence * 100.0, 2),
        probabilities=probabilities,
        preprocessed_image=preprocessed.preprocessed_base64,
        gradcam_image=gradcam_res.overlay_base64,
        gradcam_heatmap=gradcam_res.heatmap_base64,
        gradcam_layer=gradcam_res.target_layer_name,
        preprocessing_steps=[
            "Crop Brain Contour (OpenCV)",
            "CLAHE Contrast Enhancement (clipLimit=2.0, grid=8x8)",
            "Resize 224x224 & Normalize [0, 1]",
            f"Grad-CAM Explainability ({gradcam_res.target_layer_name})",
        ],
        original_size=list(preprocessed.original_size),
        cropped_size=list(preprocessed.cropped_size),
    )


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("main:app", host="127.0.0.1", port=8001, reload=True)
