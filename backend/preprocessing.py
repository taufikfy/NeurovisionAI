"""OpenCV preprocessing pipeline for Brain MRI images (Crop Brain Contour + CLAHE)."""

from __future__ import annotations

import base64
import io
from dataclasses import dataclass

import cv2
import numpy as np
from PIL import Image


@dataclass(frozen=True)
class PreprocessedMRI:
    """Container for model-ready tensor and visual preview of preprocessed MRI."""

    model_input: np.ndarray  # Shape: (1, 224, 224, 3), dtype: float32, range: [0.0, 1.0]
    resized_bgr: np.ndarray  # Shape: (224, 224, 3), dtype: uint8, BGR image after Crop + CLAHE
    preprocessed_base64: str  # Data URL (PNG) of the 224x224 cropped + CLAHE image
    original_size: tuple[int, int]  # (width, height)
    cropped_size: tuple[int, int]  # (width, height)


def decode_image(image_bytes: bytes) -> np.ndarray:
    """Decode uploaded image bytes into a 3-channel BGR uint8 OpenCV image."""
    if not image_bytes:
        raise ValueError("File gambar kosong.")

    np_buffer = np.frombuffer(image_bytes, dtype=np.uint8)
    image_bgr = cv2.imdecode(np_buffer, cv2.IMREAD_COLOR)

    if image_bgr is None:
        # Fallback to Pillow for formats OpenCV might not decode directly
        try:
            with Image.open(io.BytesIO(image_bytes)) as pil_img:
                rgb_img = pil_img.convert("RGB")
                image_bgr = cv2.cvtColor(np.array(rgb_img), cv2.COLOR_RGB2BGR)
        except Exception as exc:
            raise ValueError("Format file tidak valid atau bukan gambar yang didukung.") from exc

    if image_bgr.size == 0:
        raise ValueError("Gambar tidak memiliki data piksel yang valid.")

    return image_bgr


def crop_brain_contour(image_bgr: np.ndarray, add_pixels: int = 0) -> np.ndarray:
    """
    Detect the largest brain contour and crop tightly around its extreme points.

    Steps:
    1. Convert to grayscale and apply 5x5 Gaussian blur.
    2. Threshold to separate brain region from dark MRI background.
    3. Erode and dilate to remove small artifacts/noise.
    4. Extract largest external contour and crop to its extreme coordinates.
    """
    height, width = image_bgr.shape[:2]
    gray = cv2.cvtColor(image_bgr, cv2.COLOR_BGR2GRAY)
    blurred = cv2.GaussianBlur(gray, (5, 5), 0)

    # Primary binary threshold (standard for brain MRI dark backgrounds)
    thresh = cv2.threshold(blurred, 45, 255, cv2.THRESH_BINARY)[1]
    thresh = cv2.erode(thresh, None, iterations=2)
    thresh = cv2.dilate(thresh, None, iterations=2)

    contours, _ = cv2.findContours(thresh.copy(), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)

    # Fallback to Otsu threshold if fixed threshold produces no usable contour
    if not contours or cv2.contourArea(max(contours, key=cv2.contourArea)) < 0.01 * height * width:
        _, otsu_thresh = cv2.threshold(blurred, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
        otsu_thresh = cv2.erode(otsu_thresh, None, iterations=2)
        otsu_thresh = cv2.dilate(otsu_thresh, None, iterations=2)
        contours, _ = cv2.findContours(otsu_thresh.copy(), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)

    if not contours:
        return image_bgr

    largest_contour = max(contours, key=cv2.contourArea)
    if cv2.contourArea(largest_contour) < 0.01 * height * width:
        return image_bgr

    ext_left = int(largest_contour[largest_contour[:, :, 0].argmin()][0][0])
    ext_right = int(largest_contour[largest_contour[:, :, 0].argmax()][0][0])
    ext_top = int(largest_contour[largest_contour[:, :, 1].argmin()][0][1])
    ext_bottom = int(largest_contour[largest_contour[:, :, 1].argmax()][0][1])

    top = max(0, ext_top - add_pixels)
    bottom = min(height, ext_bottom + add_pixels)
    left = max(0, ext_left - add_pixels)
    right = min(width, ext_right + add_pixels)

    if bottom <= top or right <= left:
        return image_bgr

    return image_bgr[top:bottom, left:right]


def apply_clahe(
    image_bgr: np.ndarray,
    clip_limit: float = 2.0,
    tile_grid_size: tuple[int, int] = (8, 8),
) -> np.ndarray:
    """
    Apply CLAHE (Contrast Limited Adaptive Histogram Equalization) to enhance
    local MRI contrast while preventing noise over-amplification.
    """
    lab = cv2.cvtColor(image_bgr, cv2.COLOR_BGR2LAB)
    l_channel, a_channel, b_channel = cv2.split(lab)

    clahe = cv2.createCLAHE(clipLimit=clip_limit, tileGridSize=tile_grid_size)
    cl_channel = clahe.apply(l_channel)

    merged_lab = cv2.merge((cl_channel, a_channel, b_channel))
    enhanced_bgr = cv2.cvtColor(merged_lab, cv2.COLOR_LAB2BGR)
    return enhanced_bgr


def preprocess_mri(
    image_bytes: bytes,
    target_size: tuple[int, int] = (224, 224),
) -> PreprocessedMRI:
    """
    Full preprocessing pipeline for neurovision5_model.keras (ResNet50, 224x224x3, [0, 1]):
    1. Decode uploaded image
    2. Crop Brain Contour (OpenCV)
    3. Apply CLAHE contrast enhancement (OpenCV)
    4. Resize to 224x224, convert BGR -> RGB, and normalize pixel values to [0.0, 1.0]
    """
    original_bgr = decode_image(image_bytes)
    orig_h, orig_w = original_bgr.shape[:2]

    cropped_bgr = crop_brain_contour(original_bgr)
    crop_h, crop_w = cropped_bgr.shape[:2]

    clahe_bgr = apply_clahe(cropped_bgr, clip_limit=2.0, tile_grid_size=(8, 8))
    resized_bgr = cv2.resize(clahe_bgr, target_size, interpolation=cv2.INTER_AREA)

    # Encode preprocessed image as PNG base64 for frontend visualization
    ok, png_encoded = cv2.imencode(".png", resized_bgr)
    if not ok:
        raise RuntimeError("Gagal mengenkode gambar hasil preprocessing.")
    b64_str = base64.b64encode(png_encoded.tobytes()).decode("ascii")

    # Convert to RGB and scale to [0, 1] float32 matching model training distribution
    resized_rgb = cv2.cvtColor(resized_bgr, cv2.COLOR_BGR2RGB)
    normalized = resized_rgb.astype(np.float32) / 255.0
    model_input = np.expand_dims(normalized, axis=0)

    return PreprocessedMRI(
        model_input=model_input,
        resized_bgr=resized_bgr,
        preprocessed_base64=f"data:image/png;base64,{b64_str}",
        original_size=(orig_w, orig_h),
        cropped_size=(crop_w, crop_h),
    )
