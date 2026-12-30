import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, History, Trash2 } from 'lucide-react';
import {
  API_BASE_URL,
  CLASS_METADATA,
  USE_EXTERNAL_BACKEND,
} from './constants';
import { predictInBrowserOnnx } from './lib/onnxInference';
import Header from './components/Header';
import LandingUpload from './components/LandingUpload';
import UploadPanel from './components/UploadPanel';
import ResultPanel from './components/ResultPanel';
import DiagnosticReport from './components/DiagnosticReport';
import ImageLightbox from './components/ImageLightbox';

export default function App() {
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [imageDims, setImageDims] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [scanStatus, setScanStatus] = useState('');
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);
  const [inferenceMs, setInferenceMs] = useState(null);
  const [gradcamOpacity, setGradcamOpacity] = useState(45);
  const [lightbox, setLightbox] = useState(null);
  const [history, setHistory] = useState([]);
  const [activeHistoryId, setActiveHistoryId] = useState(null);
  const [backendStatus, setBackendStatus] = useState({
    checking: USE_EXTERNAL_BACKEND,
    online: !USE_EXTERNAL_BACKEND,
    modelLoaded: !USE_EXTERNAL_BACKEND,
    mode: USE_EXTERNAL_BACKEND ? 'api' : 'onnx',
  });

  const fileInputRef = useRef(null);

  const checkHealth = useCallback(async () => {
    if (!USE_EXTERNAL_BACKEND) {
      setBackendStatus({
        checking: false,
        online: true,
        modelLoaded: true,
        mode: 'onnx',
      });
      return;
    }

    setBackendStatus((prev) => ({ ...prev, checking: true }));
    try {
      const res = await fetch(`${API_BASE_URL}/health`);
      if (!res.ok) throw new Error('Health check gagal');
      const data = await res.json();
      setBackendStatus({
        checking: false,
        online: true,
        modelLoaded: Boolean(data.model_loaded),
        mode: 'api',
      });
    } catch {
      setBackendStatus({
        checking: false,
        online: false,
        modelLoaded: false,
        mode: 'api',
      });
    }
  }, []);

  useEffect(() => {
    checkHealth();
  }, [checkHealth]);

  const handleFileSelect = useCallback((file) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Mohon unggah file gambar MRI yang valid (JPG, PNG, WEBP).');
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setError('Ukuran file terlalu besar. Maksimal 15 MB.');
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    const probe = new Image();
    probe.onload = () => {
      setImageDims({ width: probe.naturalWidth, height: probe.naturalHeight });
    };
    probe.src = objectUrl;

    setSelectedFile(file);
    setPreviewUrl(objectUrl);
    setResult(null);
    setInferenceMs(null);
    setActiveHistoryId(null);
    setError(null);
  }, []);

  // Support pasting MRI images directly from clipboard (Ctrl+V / Cmd+V)
  useEffect(() => {
    const onPaste = (e) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            handleFileSelect(file);
            break;
          }
        }
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [handleFileSelect]);

  const handleInputChange = (e) => {
    const file = e.target.files?.[0];
    if (file) handleFileSelect(file);
    e.target.value = '';
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => setIsDragging(false);

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFileSelect(file);
  };

  const handleReset = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    setImageDims(null);
    setResult(null);
    setInferenceMs(null);
    setActiveHistoryId(null);
    setError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const runPredictionForFile = useCallback(
    async (fileToPredict, previewForHistory, dimsForHistory) => {
      if (!fileToPredict) return;

      setIsLoading(true);
      setScanStatus(
        USE_EXTERNAL_BACKEND
          ? 'Menjalankan FastAPI + OpenCV + ResNet50...'
          : 'Menyiapkan ResNet-50 ONNX WebAssembly...'
      );
      setError(null);
      const startTime = performance.now();

      try {
        let data;
        if (USE_EXTERNAL_BACKEND) {
          const formData = new FormData();
          formData.append('file', fileToPredict);

          const response = await fetch(`${API_BASE_URL}/predict`, {
            method: 'POST',
            body: formData,
          });

          data = await response.json().catch(() => ({}));

          if (!response.ok) {
            throw new Error(
              data.detail ||
                `Permintaan gagal dengan kode status ${response.status}`
            );
          }
        } else {
          data = await predictInBrowserOnnx(fileToPredict, (msg) =>
            setScanStatus(msg)
          );
        }

        const elapsed = Math.round(performance.now() - startTime);
        const entryId = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

        setResult(data);
        setInferenceMs(elapsed);
        setActiveHistoryId(entryId);
        setBackendStatus({
          checking: false,
          online: true,
          modelLoaded: true,
          mode: USE_EXTERNAL_BACKEND ? 'api' : 'onnx',
        });

        setHistory((prev) => [
          {
            id: entryId,
            file: fileToPredict,
            fileName: fileToPredict.name,
            previewUrl: previewForHistory,
            imageDims: dimsForHistory,
            result: data,
            inferenceMs: elapsed,
            timestamp: new Date().toLocaleTimeString('id-ID', {
              hour: '2-digit',
              minute: '2-digit',
            }),
          },
          ...prev.slice(0, 7),
        ]);
      } catch (err) {
        if (USE_EXTERNAL_BACKEND && err instanceof TypeError) {
          setError(
            `Tidak dapat terhubung ke server Backend (${API_BASE_URL}). Pastikan server FastAPI sedang berjalan.`
          );
          setBackendStatus({
            checking: false,
            online: false,
            modelLoaded: false,
            mode: 'api',
          });
        } else {
          setError(err.message || 'Terjadi kesalahan saat memproses prediksi.');
        }
      } finally {
        setIsLoading(false);
        setScanStatus('');
      }
    },
    []
  );

  const handlePredict = () =>
    runPredictionForFile(selectedFile, previewUrl, imageDims);

  const handleSelectSample = useCallback(
    async (sample) => {
      try {
        setError(null);
        const resp = await fetch(sample.url);
        if (!resp.ok) throw new Error('Gagal memuat gambar sampel MRI.');
        const blob = await resp.blob();
        const file = new File([blob], sample.fileName, {
          type: blob.type || 'image/png',
        });
        const objectUrl = URL.createObjectURL(file);
        const dims = await new Promise((resolve) => {
          const probe = new Image();
          probe.onload = () =>
            resolve({ width: probe.naturalWidth, height: probe.naturalHeight });
          probe.onerror = () => resolve(null);
          probe.src = objectUrl;
        });

        setSelectedFile(file);
        setPreviewUrl(objectUrl);
        setImageDims(dims);
        setResult(null);
        setInferenceMs(null);
        setActiveHistoryId(null);

        await runPredictionForFile(file, objectUrl, dims);
      } catch (err) {
        setError(err.message || 'Gagal memuat sampel MRI.');
      }
    },
    [runPredictionForFile]
  );

  const handleSelectHistory = (entry) => {
    setSelectedFile(entry.file);
    setPreviewUrl(entry.previewUrl);
    setImageDims(entry.imageDims);
    setResult(entry.result);
    setInferenceMs(entry.inferenceMs);
    setActiveHistoryId(entry.id);
    setError(null);
  };

  const isWorkspaceActive = Boolean(previewUrl || result);
  const showReport = Boolean(result && !isLoading);

  return (
    <div className="min-h-screen flex flex-col">
      <Header backendStatus={backendStatus} onCheckHealth={checkHealth} />

      {/* Shared hidden file input so "Ganti Gambar MRI" works seamlessly in any stage */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleInputChange}
        className="hidden"
        id="mri-global-file-input"
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        {!isWorkspaceActive ? (
          /* Stage 1: Clean, Focused Pre-Diagnosis Landing Layout */
          <LandingUpload
            isDragging={isDragging}
            error={error}
            fileInputRef={fileInputRef}
            onInputChange={handleInputChange}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onSelectSample={handleSelectSample}
          />
        ) : showReport ? (
          /* Stage 3: Executive Post-Diagnosis Clinical Report (Zero Duplication) */
          <DiagnosticReport
            result={result}
            selectedFile={selectedFile}
            previewUrl={previewUrl}
            imageDims={imageDims}
            inferenceMs={inferenceMs}
            gradcamOpacity={gradcamOpacity}
            onChangeOpacity={setGradcamOpacity}
            onOpenLightbox={setLightbox}
            onReset={handleReset}
            onPickNewFile={() => fileInputRef.current?.click()}
          />
        ) : (
          /* Stage 2: Pre-Prediction Staging & Active Scanning Workspace */
          <div className="space-y-4 animate-fade-up">
            {/* Compact Workspace Top Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={handleReset}
                disabled={isLoading}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 transition-colors cursor-pointer disabled:opacity-40"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Unggah Citra Baru
              </button>

              <span className="text-xs text-slate-500">
                {isLoading
                  ? scanStatus || 'Sedang menjalankan CLAHE, ResNet50, dan Grad-CAM...'
                  : 'Citra siap — klik Prediksi untuk memulai diagnosis'}
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <UploadPanel
                selectedFile={selectedFile}
                previewUrl={previewUrl}
                imageDims={imageDims}
                isDragging={isDragging}
                isLoading={isLoading}
                scanStatus={scanStatus}
                error={error}
                fileInputRef={fileInputRef}
                onInputChange={handleInputChange}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onReset={handleReset}
                onPredict={handlePredict}
                onOpenLightbox={setLightbox}
              />

              <ResultPanel
                result={null}
                isLoading={isLoading}
                selectedFile={selectedFile}
                imageDims={imageDims}
                previewUrl={previewUrl}
                inferenceMs={inferenceMs}
                gradcamOpacity={gradcamOpacity}
                onChangeOpacity={setGradcamOpacity}
                onOpenLightbox={setLightbox}
                onPredict={handlePredict}
              />
            </div>
          </div>
        )}

        {/* Session History Strip */}
        {history.length > 0 && (
          <section
            className={`${
              isWorkspaceActive ? '' : 'max-w-4xl mx-auto'
            } bg-white rounded-2xl border border-slate-200/90 shadow-sm shadow-slate-900/[0.03] p-4 sm:p-5 animate-fade-up`}
          >
            <div className="flex items-center justify-between gap-3 mb-3.5">
              <div className="flex items-center gap-2">
                <History className="w-4 h-4 text-indigo-600" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Riwayat Analisis Sesi ({history.length})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setHistory([]);
                  setActiveHistoryId(null);
                }}
                className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Bersihkan
              </button>
            </div>

            <div className="flex gap-3 overflow-x-auto pb-1">
              {history.map((entry) => {
                const meta =
                  CLASS_METADATA[entry.result.class_name] ||
                  CLASS_METADATA.Glioma;
                const isActive = entry.id === activeHistoryId;

                return (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => handleSelectHistory(entry)}
                    className={`shrink-0 flex items-center gap-3 p-2.5 pr-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                      isActive
                        ? 'bg-indigo-50/70 border-indigo-300 ring-1 ring-indigo-200'
                        : 'bg-slate-50/70 border-slate-200/80 hover:bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="w-12 h-12 rounded-lg bg-slate-950 overflow-hidden shrink-0 border border-slate-800">
                      <img
                        src={entry.result.gradcam_image || entry.previewUrl}
                        alt={entry.fileName}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`w-2 h-2 rounded-full ${meta.dotClass}`}
                        />
                        <span className="text-xs font-bold text-slate-900">
                          {entry.result.class_name}
                        </span>
                      </div>
                      <p className="text-[11px] font-mono font-semibold text-slate-600">
                        {entry.result.confidence_percentage.toFixed(1)}% •{' '}
                        <span className="text-slate-400 font-normal">
                          {entry.timestamp}
                        </span>
                      </p>
                      <p className="text-[10px] text-slate-400 truncate max-w-[130px]">
                        {entry.fileName}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200/70 bg-white/60 py-4 mt-4">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <div className="flex items-center gap-2 font-medium text-slate-700">
            <img
              src="/logo-icon.png"
              alt="Neurovision AI"
              className="w-4 h-4 object-contain"
            />
            <span>
              Neurovision <span className="text-[#2563EB] font-semibold">AI</span> • Brain Tumor Classification
            </span>
          </div>
          <p className="font-mono text-[11px] text-slate-400">
            FastAPI + OpenCV + Keras ResNet50 + Grad-CAM
          </p>
        </div>
      </footer>

      <ImageLightbox
        lightbox={lightbox}
        onClose={() => setLightbox(null)}
        gradcamOpacity={gradcamOpacity}
        onChangeOpacity={setGradcamOpacity}
      />
    </div>
  );
}
