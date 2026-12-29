"""Grad-CAM explainability module for Keras CNN models (ResNet50)."""

from __future__ import annotations

import base64
from dataclasses import dataclass

import cv2
import keras
import numpy as np
import tensorflow as tf


@dataclass(frozen=True)
class GradCAMResult:
    """Outputs of a single forward + Grad-CAM pass."""

    probabilities: np.ndarray
    predicted_index: int
    target_layer_name: str
    overlay_base64: str
    heatmap_base64: str


class GradCAMExplainer:
    """
    Computes predictions and Grad-CAM heatmaps in a single forward pass.

    Uses pre-softmax logits (when the final layer is Dense with softmax) to
    prevent gradient vanishing on high-confidence predictions.
    """

    def __init__(self, model: keras.Model, target_layer_name: str | None = None) -> None:
        self.model = model
        self.target_layer_name = target_layer_name or self._find_last_spatial_layer(model)
        target_layer = model.get_layer(self.target_layer_name)

        final_layer = model.layers[-1]
        self._use_pre_softmax_logits = (
            isinstance(final_layer, keras.layers.Dense) and len(model.layers) >= 2
        )

        if self._use_pre_softmax_logits:
            penultimate_layer = model.layers[-2]
            self._final_dense = final_layer
            self._grad_model = keras.Model(
                inputs=model.inputs,
                outputs=[target_layer.output, penultimate_layer.output, model.output],
            )
        else:
            self._final_dense = None
            self._grad_model = keras.Model(
                inputs=model.inputs,
                outputs=[target_layer.output, model.output],
            )

    @staticmethod
    def _find_last_spatial_layer(model: keras.Model) -> str:
        """Find the last 4D feature-map layer (e.g., conv5_block3_out in ResNet50)."""
        # Prefer canonical ResNet50 final block output if present
        for preferred in ("conv5_block3_out", "conv5_block3_3_conv"):
            try:
                model.get_layer(preferred)
                return preferred
            except ValueError:
                pass

        for layer in reversed(model.layers):
            shape = getattr(layer.output, "shape", None)
            if shape is not None and len(shape) == 4:
                return layer.name

        raise ValueError("Tidak ditemukan layer konvolusi 4D untuk Grad-CAM pada model.")

    @staticmethod
    def _encode_png_data_url(image_bgr: np.ndarray) -> str:
        ok, buf = cv2.imencode(".png", image_bgr)
        if not ok:
            raise RuntimeError("Gagal mengenkode gambar Grad-CAM ke PNG.")
        return f"data:image/png;base64,{base64.b64encode(buf.tobytes()).decode('ascii')}"

    def predict_and_explain(
        self,
        model_input: np.ndarray,
        base_image_bgr: np.ndarray,
        alpha: float = 0.45,
    ) -> GradCAMResult:
        """Run inference and generate Grad-CAM heatmap + overlay for the top class."""
        img_tensor = tf.convert_to_tensor(model_input, dtype=tf.float32)

        with tf.GradientTape() as tape:
            tape.watch(img_tensor)
            if self._use_pre_softmax_logits:
                conv_outputs, penultimate_out, predictions = self._grad_model(
                    img_tensor, training=False
                )
                # Recompute raw pre-softmax logits to avoid softmax gradient saturation
                logits = tf.matmul(penultimate_out, self._final_dense.kernel)
                if self._final_dense.use_bias and self._final_dense.bias is not None:
                    logits = tf.nn.bias_add(logits, self._final_dense.bias)
                predicted_index = int(tf.argmax(predictions[0]).numpy())
                target_score = logits[:, predicted_index]
            else:
                conv_outputs, predictions = self._grad_model(img_tensor, training=False)
                predicted_index = int(tf.argmax(predictions[0]).numpy())
                target_score = predictions[:, predicted_index]

        grads = tape.gradient(target_score, conv_outputs)
        probs_np = np.asarray(predictions[0].numpy(), dtype=np.float64)

        if grads is None:
            heatmap = np.zeros(base_image_bgr.shape[:2], dtype=np.float32)
        else:
            # Global average pooling of gradients across height & width
            pooled_grads = tf.reduce_mean(grads, axis=(0, 1, 2))
            conv_map = conv_outputs[0]
            heatmap_tensor = tf.reduce_sum(conv_map * pooled_grads, axis=-1)
            heatmap_tensor = tf.maximum(heatmap_tensor, 0.0)
            max_val = tf.reduce_max(heatmap_tensor)
            if float(max_val.numpy()) > 1e-8:
                heatmap_tensor = heatmap_tensor / max_val
            heatmap = heatmap_tensor.numpy().astype(np.float32)

        height, width = base_image_bgr.shape[:2]
        heatmap_resized = cv2.resize(
            heatmap, (width, height), interpolation=cv2.INTER_CUBIC
        )
        heatmap_resized = np.clip(heatmap_resized, 0.0, 1.0)

        heatmap_uint8 = np.uint8(255 * heatmap_resized)
        heatmap_color_bgr = cv2.applyColorMap(heatmap_uint8, cv2.COLORMAP_JET)

        # Blend heatmap smoothly over the preprocessed CLAHE MRI image
        overlay_bgr = cv2.addWeighted(
            base_image_bgr, 1.0 - alpha, heatmap_color_bgr, alpha, 0.0
        )

        return GradCAMResult(
            probabilities=probs_np,
            predicted_index=predicted_index,
            target_layer_name=self.target_layer_name,
            overlay_base64=self._encode_png_data_url(overlay_bgr),
            heatmap_base64=self._encode_png_data_url(heatmap_color_bgr),
        )
