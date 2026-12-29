# NeuroVision AI — Klasifikasi Tumor Otak MRI

Aplikasi Full-Stack untuk klasifikasi citra MRI tumor otak ke dalam 4 kelas (**Glioma**, **Meningioma**, **No Tumor**, **Pituitary**) menggunakan **FastAPI + OpenCV + Keras** di sisi Backend dan **React + Vite + Tailwind CSS** di sisi Frontend.

## Struktur Proyek

```
NeurovisionAI/
├── neurovision5_model.keras   # Model Keras (ResNet50, input 224x224x3) — letakkan secara lokal
├── backend/
│   ├── main.py                # Server FastAPI (/health, /predict)
│   ├── preprocessing.py       # Pipeline OpenCV (Crop Brain Contour + CLAHE)
│   ├── gradcam.py             # Explainability Grad-CAM (conv5_block3_out)
│   └── requirements.txt       # Dependensi Python
└── frontend/
    ├── public/
    │   ├── logo-icon.png      # Logo ikon Neurovision AI
    │   └── logo-full.png      # Logo lengkap Neurovision AI
    ├── src/
    │   ├── components/        # Header, LandingUpload, UploadPanel, ResultPanel, DiagnosticReport, GradCamViewer, ConfidenceRing, ImageLightbox
    │   ├── App.jsx
    │   ├── constants.js
    │   ├── index.css          # Konfigurasi Tailwind CSS v4
    │   └── main.jsx
    ├── vite.config.js
    └── package.json
```

> **Catatan Model:** File `neurovision5_model.keras` (~289 MB) diabaikan di `.gitignore` karena melebihi batas ukuran file GitHub (100 MB). Pastikan file model tersebut berada di root folder proyek sebelum menjalankan backend.

## Menjalankan Aplikasi

### 1. Jalankan Backend (FastAPI)

```bash
cd backend
source .venv/bin/activate
uvicorn main:app --host 127.0.0.1 --port 8001 --reload
```

Backend akan berjalan di `http://127.0.0.1:8001` (dokumentasi Swagger tersedia di `http://127.0.0.1:8001/docs`).

### 2. Jalankan Frontend (React Vite)

Buka terminal baru:

```bash
cd frontend
npm run dev
```

Frontend akan berjalan di `http://localhost:5173`.

## Endpoint API

- `GET /health` — Memeriksa status server dan apakah model Keras sudah dimuat.
- `POST /predict` — Menerima `multipart/form-data` dengan field `file` (gambar MRI), menjalankan preprocessing OpenCV (**Crop Brain Contour** & **CLAHE**), lalu mengembalikan:
  - `class_name`: Nama kelas prediksi (`Glioma`, `Meningioma`, `No Tumor`, atau `Pituitary`)
  - `confidence`: Skor kepercayaan (`0.0` – `1.0`)
  - `confidence_percentage`: Persentase kepercayaan (`0` – `100`)
  - `probabilities`: Probabilitas keempat kelas
  - `preprocessed_image`: Data URL PNG hasil Crop Brain Contour + CLAHE (`224x224`)
