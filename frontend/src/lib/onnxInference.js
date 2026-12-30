import { ALL_CLASSES, ONNX_MODEL_URL } from '../constants';

const ORT_VERSION = '1.20.1';
const ORT_CDN_BASE = `https://cdn.jsdelivr.net/npm/onnxruntime-web@${ORT_VERSION}/dist/`;

let ortSessionPromise = null;

function loadOrtScript() {
  if (window.ort) return Promise.resolve(window.ort);
  return new Promise((resolve, reject) => {
    const existing = document.querySelector('script[data-ort-runtime="1"]');
    if (existing) {
      existing.addEventListener('load', () => resolve(window.ort), { once: true });
      existing.addEventListener(
        'error',
        () => reject(new Error('Gagal mengunduh ONNX Runtime Web dari CDN.')),
        { once: true }
      );
      return;
    }

    const script = document.createElement('script');
    script.src = `${ORT_CDN_BASE}ort.min.js`;
    script.async = true;
    script.dataset.ortRuntime = '1';
    script.onload = () => {
      if (window.ort) {
        window.ort.env.wasm.wasmPaths = ORT_CDN_BASE;
        resolve(window.ort);
      } else {
        reject(new Error('ONNX Runtime Web gagal diinisialisasi.'));
      }
    };
    script.onerror = () =>
      reject(new Error('Gagal mengunduh ONNX Runtime Web dari CDN.'));
    document.head.appendChild(script);
  });
}

async function fetchModelBytesWithCache(url, onProgress) {
  const cacheName = 'neurovision-onnx-v1';
  if ('caches' in window) {
    try {
      const cache = await caches.open(cacheName);
      const cached = await cache.match(url);
      if (cached) {
        onProgress?.('Memuat model ResNet-50 dari cache browser...');
        return new Uint8Array(await cached.arrayBuffer());
      }
    } catch {
      // Ignore Cache API restriction in private windows
    }
  }

  onProgress?.('Mengunduh model ResNet-50 ONNX (~23 MB, sekali saja)...');
  const response = await fetch(url, { mode: 'cors' });
  if (!response.ok) {
    throw new Error(`Gagal mengunduh model ONNX (HTTP ${response.status}).`);
  }

  const total = Number(response.headers.get('content-length') || 0);
  let buffer;

  if (response.body && total > 0) {
    const reader = response.body.getReader();
    const chunks = [];
    let received = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      received += value.length;
      const pct = Math.min(100, Math.round((received / total) * 100));
      onProgress?.(
        `Mengunduh model ResNet-50 ONNX... ${pct}% (${(received / 1048576).toFixed(1)} MB)`
      );
    }
    buffer = new Uint8Array(received);
    let offset = 0;
    for (const chunk of chunks) {
      buffer.set(chunk, offset);
      offset += chunk.length;
    }
  } else {
    buffer = new Uint8Array(await response.arrayBuffer());
  }

  if ('caches' in window) {
    try {
      const cache = await caches.open(cacheName);
      await cache.put(
        url,
        new Response(buffer, {
          headers: { 'Content-Type': 'application/octet-stream' },
        })
      );
    } catch {
      // Ignore storage quota errors
    }
  }

  return buffer;
}

export async function getOnnxSession(onProgress) {
  if (!ortSessionPromise) {
    ortSessionPromise = (async () => {
      const ort = await loadOrtScript();
      const bytes = await fetchModelBytesWithCache(ONNX_MODEL_URL, onProgress);
      onProgress?.('Menginisialisasi engine ResNet-50 WebAssembly...');
      return await ort.InferenceSession.create(bytes, {
        executionProviders: ['wasm'],
      });
    })().catch((err) => {
      ortSessionPromise = null;
      throw err;
    });
  }
  return ortSessionPromise;
}

function loadFileAsImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('File gambar MRI tidak valid atau rusak.'));
    };
    img.src = url;
  });
}

/**
 * Auto-crop dark background outside brain contour (equivalent to OpenCV crop_brain_contour)
 */
function cropBrainContour(img) {
  const w = img.naturalWidth;
  const h = img.naturalHeight;
  const srcCanvas = document.createElement('canvas');
  srcCanvas.width = w;
  srcCanvas.height = h;
  const ctx = srcCanvas.getContext('2d');
  ctx.drawImage(img, 0, 0);
  const { data } = ctx.getImageData(0, 0, w, h);

  let minX = w;
  let minY = h;
  let maxX = 0;
  let maxY = 0;
  let found = false;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = (y * w + x) * 4;
      const lum = 0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2];
      if (lum > 18) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
        found = true;
      }
    }
  }

  if (!found || maxX - minX < w * 0.25 || maxY - minY < h * 0.25) {
    return { canvas: srcCanvas, croppedSize: [w, h] };
  }

  const padX = Math.round((maxX - minX) * 0.02);
  const padY = Math.round((maxY - minY) * 0.02);
  const x0 = Math.max(0, minX - padX);
  const y0 = Math.max(0, minY - padY);
  const cw = Math.min(w - x0, maxX - minX + padX * 2 + 1);
  const ch = Math.min(h - y0, maxY - minY + padY * 2 + 1);

  const outCanvas = document.createElement('canvas');
  outCanvas.width = cw;
  outCanvas.height = ch;
  outCanvas.getContext('2d').drawImage(srcCanvas, x0, y0, cw, ch, 0, 0, cw, ch);
  return { canvas: outCanvas, croppedSize: [cw, ch] };
}

/**
 * 8x8 tile CLAHE (clipLimit = 2.0) matching OpenCV createCLAHE(2.0, (8, 8))
 */
function applyClahe(imageData, clipLimit = 2.0, gridN = 8) {
  const { width, height, data } = imageData;
  const lum = new Uint8Array(width * height);
  for (let i = 0, p = 0; i < data.length; i += 4, p++) {
    lum[p] = Math.round(
      0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]
    );
  }

  const tileW = width / gridN;
  const tileH = height / gridN;
  const cdfs = new Array(gridN * gridN);

  for (let ty = 0; ty < gridN; ty++) {
    const y0 = Math.floor(ty * tileH);
    const y1 = Math.floor((ty + 1) * tileH);
    for (let tx = 0; tx < gridN; tx++) {
      const x0 = Math.floor(tx * tileW);
      const x1 = Math.floor((tx + 1) * tileW);
      const hist = new Uint32Array(256);
      let count = 0;

      for (let y = y0; y < y1; y++) {
        let rowOff = y * width + x0;
        for (let x = x0; x < x1; x++) {
          hist[lum[rowOff++]]++;
          count++;
        }
      }

      const limit = Math.max(1, Math.round(clipLimit * (count / 256)));
      let excess = 0;
      for (let b = 0; b < 256; b++) {
        if (hist[b] > limit) {
          excess += hist[b] - limit;
          hist[b] = limit;
        }
      }
      const redist = Math.floor(excess / 256);
      const rem = excess - redist * 256;
      for (let b = 0; b < 256; b++) {
        hist[b] += redist + (b < rem ? 1 : 0);
      }

      const cdf = new Uint8Array(256);
      let acc = 0;
      const scale = 255 / Math.max(1, count);
      for (let b = 0; b < 256; b++) {
        acc += hist[b];
        cdf[b] = Math.min(255, Math.round(acc * scale));
      }
      cdfs[ty * gridN + tx] = cdf;
    }
  }

  const out = new Uint8ClampedArray(data.length);
  for (let y = 0; y < height; y++) {
    const fy = (y + 0.5) / tileH - 0.5;
    const ty0 = Math.max(0, Math.min(gridN - 1, Math.floor(fy)));
    const ty1 = Math.min(gridN - 1, ty0 + 1);
    const wy = Math.max(0, Math.min(1, fy - ty0));

    for (let x = 0; x < width; x++) {
      const fx = (x + 0.5) / tileW - 0.5;
      const tx0 = Math.max(0, Math.min(gridN - 1, Math.floor(fx)));
      const tx1 = Math.min(gridN - 1, tx0 + 1);
      const wx = Math.max(0, Math.min(1, fx - tx0));

      const idx = y * width + x;
      const v = lum[idx];
      const c00 = cdfs[ty0 * gridN + tx0][v];
      const c10 = cdfs[ty0 * gridN + tx1][v];
      const c01 = cdfs[ty1 * gridN + tx0][v];
      const c11 = cdfs[ty1 * gridN + tx1][v];

      const top = c00 * (1 - wx) + c10 * wx;
      const bot = c01 * (1 - wx) + c11 * wx;
      const mapped = Math.round(top * (1 - wy) + bot * wy);

      const p4 = idx * 4;
      if (v > 0) {
        const ratio = mapped / v;
        out[p4] = Math.min(255, Math.round(data[p4] * ratio));
        out[p4 + 1] = Math.min(255, Math.round(data[p4 + 1] * ratio));
        out[p4 + 2] = Math.min(255, Math.round(data[p4 + 2] * ratio));
      } else {
        out[p4] = mapped;
        out[p4 + 1] = mapped;
        out[p4 + 2] = mapped;
      }
      out[p4 + 3] = 255;
    }
  }

  return new ImageData(out, width, height);
}

function jetColor(v) {
  const r = Math.max(0, Math.min(1, 1.5 - Math.abs(4 * v - 3)));
  const g = Math.max(0, Math.min(1, 1.5 - Math.abs(4 * v - 2)));
  const b = Math.max(0, Math.min(1, 1.5 - Math.abs(4 * v - 1)));
  return [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)];
}

function cubicWeight(t) {
  const a = -0.5;
  const at = Math.abs(t);
  if (at <= 1) return (a + 2) * at * at * at - (a + 3) * at * at + 1;
  if (at < 2) return a * at * at * at - 5 * a * at * at + 8 * a * at - 4 * a;
  return 0;
}

function renderGradCamCanvases(cam7x7, baseCanvas, size = 448) {
  let maxVal = 0;
  for (let i = 0; i < 49; i++) {
    if (cam7x7[i] > maxVal) maxVal = cam7x7[i];
  }
  const norm = new Float32Array(49);
  if (maxVal > 1e-8) {
    for (let i = 0; i < 49; i++) norm[i] = Math.max(0, cam7x7[i] / maxVal);
  }

  const heatCanvas = document.createElement('canvas');
  heatCanvas.width = size;
  heatCanvas.height = size;
  const heatCtx = heatCanvas.getContext('2d');
  const out = heatCtx.createImageData(size, size);
  const dst = out.data;

  const sample = (r, c) => {
    const cr = Math.max(0, Math.min(6, r));
    const cc = Math.max(0, Math.min(6, c));
    return norm[cr * 7 + cc];
  };

  for (let y = 0; y < size; y++) {
    const gy = ((y + 0.5) / size) * 7 - 0.5;
    const iy = Math.floor(gy);
    const dy = gy - iy;
    const wy = [
      cubicWeight(-1 - dy),
      cubicWeight(-dy),
      cubicWeight(1 - dy),
      cubicWeight(2 - dy),
    ];

    for (let x = 0; x < size; x++) {
      const gx = ((x + 0.5) / size) * 7 - 0.5;
      const ix = Math.floor(gx);
      const dx = gx - ix;
      const wx = [
        cubicWeight(-1 - dx),
        cubicWeight(-dx),
        cubicWeight(1 - dx),
        cubicWeight(2 - dx),
      ];

      let val = 0;
      for (let m = 0; m < 4; m++) {
        let rowSum = 0;
        for (let n = 0; n < 4; n++) {
          rowSum += sample(iy - 1 + m, ix - 1 + n) * wx[n];
        }
        val += rowSum * wy[m];
      }

      val = Math.max(0, Math.min(1, val));
      const [r, g, b] = jetColor(val);
      const alphaF = Math.pow(Math.max(0, Math.min(1, (val - 0.14) / 0.86)), 0.85);

      const p = (y * size + x) * 4;
      dst[p] = r;
      dst[p + 1] = g;
      dst[p + 2] = b;
      dst[p + 3] = Math.round(alphaF * 255);
    }
  }

  heatCtx.putImageData(out, 0, 0);

  // Blended composite image for instant PNG download & history thumbnail
  const blendCanvas = document.createElement('canvas');
  blendCanvas.width = size;
  blendCanvas.height = size;
  const blendCtx = blendCanvas.getContext('2d');
  blendCtx.drawImage(baseCanvas, 0, 0, size, size);
  blendCtx.globalAlpha = 0.55;
  blendCtx.drawImage(heatCanvas, 0, 0, size, size);
  blendCtx.globalAlpha = 1.0;

  return {
    heatmapUrl: heatCanvas.toDataURL('image/png'),
    blendedUrl: blendCanvas.toDataURL('image/png'),
  };
}

/**
 * Full client-side MRI classification + Grad-CAM returning the exact
 * PredictionResponse shape expected by DiagnosticReport & GradCamViewer.
 */
export async function predictInBrowserOnnx(file, onProgress) {
  const session = await getOnnxSession(onProgress);
  onProgress?.('Menjalankan Crop Contour + CLAHE + ResNet-50 + Grad-CAM...');

  const img = await loadFileAsImage(file);
  const originalSize = [img.naturalWidth, img.naturalHeight];
  const { canvas: croppedCanvas, croppedSize } = cropBrainContour(img);

  // 1. Display MRI (448x448 CLAHE)
  const dispCanvas = document.createElement('canvas');
  dispCanvas.width = 448;
  dispCanvas.height = 448;
  const dispCtx = dispCanvas.getContext('2d');
  dispCtx.drawImage(croppedCanvas, 0, 0, 448, 448);
  const dispClahe = applyClahe(dispCtx.getImageData(0, 0, 448, 448));
  dispCtx.putImageData(dispClahe, 0, 0);
  const preprocessedImage = dispCanvas.toDataURL('image/png');

  // 2. ResNet-50 Input Tensor (1, 224, 224, 3) float32 in [0, 1]
  const inCanvas = document.createElement('canvas');
  inCanvas.width = 224;
  inCanvas.height = 224;
  const inCtx = inCanvas.getContext('2d');
  inCtx.drawImage(dispCanvas, 0, 0, 224, 224);
  const inData = inCtx.getImageData(0, 0, 224, 224).data;

  const floatInput = new Float32Array(224 * 224 * 3);
  for (let i = 0, j = 0; i < inData.length; i += 4) {
    floatInput[j++] = inData[i] / 255.0;
    floatInput[j++] = inData[i + 1] / 255.0;
    floatInput[j++] = inData[i + 2] / 255.0;
  }

  const inputTensor = new window.ort.Tensor('float32', floatInput, [1, 224, 224, 3]);
  const outputs = await session.run({ image: inputTensor });
  const probs = outputs.probs.data; // Float32Array(4)
  const cams = outputs.cams.data;   // Float32Array(4 * 49)

  let predIdx = 0;
  for (let i = 1; i < 4; i++) {
    if (probs[i] > probs[predIdx]) predIdx = i;
  }

  const className = ALL_CLASSES[predIdx] || 'Glioma';
  const confidence = Number(probs[predIdx] || 0);
  const confidencePercentage = Math.round(confidence * 10000) / 100;

  const probabilities = {};
  ALL_CLASSES.forEach((cls, idx) => {
    probabilities[cls] = Number(probs[idx] || 0);
  });

  const camSlice = cams.subarray(predIdx * 49, (predIdx + 1) * 49);
  const { heatmapUrl, blendedUrl } = renderGradCamCanvases(camSlice, dispCanvas, 448);

  return {
    class_name: className,
    confidence,
    confidence_percentage: confidencePercentage,
    probabilities,
    preprocessed_image: preprocessedImage,
    gradcam_image: blendedUrl,
    gradcam_heatmap: heatmapUrl,
    gradcam_layer: 'conv5_block3_out',
    preprocessing_steps: [
      'Crop Brain Contour',
      'CLAHE Contrast Enhancement (8×8, clip 2.0)',
      'Resize 224×224 & Normalize [0, 1]',
      'ResNet-50 INT8 ONNX + Grad-CAM (WebAssembly)',
    ],
    original_size: originalSize,
    cropped_size: croppedSize,
  };
}
