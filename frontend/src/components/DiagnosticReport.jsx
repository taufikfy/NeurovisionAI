import {
  Activity,
  ArrowLeft,
  CheckCircle2,
  Clock,
  FileImage,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';
import { ALL_CLASSES, CLASS_METADATA, formatFileSize } from '../constants';
import ConfidenceRing from './ConfidenceRing';
import GradCamViewer from './GradCamViewer';

export default function DiagnosticReport({
  result,
  selectedFile,
  previewUrl,
  imageDims,
  inferenceMs,
  gradcamOpacity,
  onChangeOpacity,
  onOpenLightbox,
  onReset,
  onPickNewFile,
}) {
  const predictedMeta =
    CLASS_METADATA[result.class_name] || CLASS_METADATA.Glioma;

  const sortedProbabilities = result?.probabilities
    ? Object.entries(result.probabilities).sort((a, b) => b[1] - a[1])
    : ALL_CLASSES.map((c) => [c, 0]);

  return (
    <div className="space-y-5 animate-fade-up">
      {/* Top Report Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200/90 hover:bg-slate-50 hover:border-slate-300 text-xs font-semibold text-slate-700 shadow-2xs transition-all cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Analisis Baru
          </button>

          <button
            type="button"
            onClick={onPickNewFile}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50/80 border border-indigo-200/80 hover:bg-indigo-100/80 text-xs font-semibold text-indigo-700 transition-all cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Ganti Gambar MRI
          </button>
        </div>

        <div className="flex items-center gap-2">
          {inferenceMs !== null && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border border-slate-200/80 text-slate-600 font-mono text-[11px] shadow-2xs">
              <Clock className="w-3 h-3 text-indigo-500" />
              {inferenceMs} ms
            </span>
          )}
          <span className="hidden sm:inline-flex items-center px-2.5 py-1 rounded-full bg-white border border-slate-200/80 text-slate-500 font-mono text-[11px] shadow-2xs">
            neurovision5_model.keras
          </span>
        </div>
      </div>

      {/* Row 1: Full-Width Executive Diagnosis Summary Banner */}
      <section
        className={`rounded-2xl border p-5 sm:p-6 shadow-sm ${predictedMeta.cardBg} ${predictedMeta.cardBorder}`}
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2.5 min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${predictedMeta.badgeClass}`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                {predictedMeta.badge}
              </span>
              {selectedFile?.name && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/80 border border-slate-200/80 text-slate-600 text-[11px] font-medium max-w-[220px] truncate">
                  <FileImage className="w-3 h-3 shrink-0 text-slate-400" />
                  <span className="truncate">{selectedFile.name}</span>
                </span>
              )}
            </div>

            <div>
              <p className="text-[11px] uppercase tracking-wider font-semibold text-slate-500">
                Hasil Klasifikasi Utama
              </p>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight mt-0.5">
                {result.class_name}
              </h2>
            </div>

            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed max-w-2xl">
              {predictedMeta.description}
            </p>
          </div>

          {/* Radial Confidence Score */}
          <div className="flex md:flex-col items-center gap-4 md:gap-1.5 shrink-0 md:pl-6 md:border-l md:border-slate-200/70">
            <ConfidenceRing
              percentage={result.confidence_percentage}
              strokeColor={predictedMeta.strokeColor}
              trackColor={predictedMeta.trackColor}
              size={112}
              strokeWidth={10}
            />
            <div className="md:text-center">
              <p className="text-xs font-semibold text-slate-700">
                Confidence Score
              </p>
              <p className="text-[11px] font-mono text-slate-500">
                Probabilitas: {result.confidence.toFixed(4)}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Row 2: Balanced 8/4 Studio + Analytics Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left 8 Columns: Wide Radiology & Grad-CAM Studio */}
        <div className="lg:col-span-8">
          <GradCamViewer
            previewUrl={previewUrl}
            result={result}
            gradcamOpacity={gradcamOpacity}
            onChangeOpacity={onChangeOpacity}
            onOpenLightbox={onOpenLightbox}
          />
        </div>

        {/* Right 4 Columns: Probabilities + Telemetry + Disclaimer */}
        <aside className="lg:col-span-4 space-y-5">
          {/* 4-Class Softmax Distribution */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm shadow-slate-900/[0.03] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-indigo-600" />
                <h3 className="font-bold text-sm text-slate-900">
                  Distribusi Probabilitas
                </h3>
              </div>
              <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                4 Kelas
              </span>
            </div>

            <div className="p-4 space-y-2.5">
              {sortedProbabilities.map(([className, score]) => {
                const pct = score * 100;
                const meta = CLASS_METADATA[className];
                const isTop = className === result.class_name;

                return (
                  <div
                    key={className}
                    className={`rounded-xl px-3.5 py-2.5 border transition-colors ${
                      isTop
                        ? 'bg-slate-50/90 border-slate-200/90'
                        : 'bg-white border-slate-100'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`w-2 h-2 rounded-full shrink-0 ${
                            isTop ? meta?.dotClass : 'bg-slate-300'
                          }`}
                        />
                        <span
                          className={`truncate ${
                            isTop
                              ? 'font-bold text-slate-900'
                              : 'font-medium text-slate-600'
                          }`}
                        >
                          {className}
                        </span>
                        {isTop && (
                          <span className="text-[9px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded bg-slate-900 text-white shrink-0">
                            Top
                          </span>
                        )}
                      </div>
                      <span
                        className={`font-mono tabular-nums ${
                          isTop
                            ? 'font-bold text-slate-900'
                            : 'font-medium text-slate-500'
                        }`}
                      >
                        {pct.toFixed(2)}%
                      </span>
                    </div>
                    <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-700 ease-out ${
                          isTop
                            ? meta?.barClass || 'bg-indigo-600'
                            : 'bg-slate-300/80'
                        }`}
                        style={{ width: `${Math.max(pct, 1)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Scan & Pipeline Specs */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm shadow-slate-900/[0.03] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-100">
              <h3 className="font-bold text-sm text-slate-900">
                Detail Citra &amp; Pipeline
              </h3>
            </div>

            <dl className="divide-y divide-slate-100 text-xs">
              <div className="px-5 py-2.5 flex items-center justify-between gap-3">
                <dt className="text-slate-500">Nama File</dt>
                <dd className="font-medium text-slate-800 truncate max-w-[175px]">
                  {selectedFile?.name || '-'}
                </dd>
              </div>
              <div className="px-5 py-2.5 flex items-center justify-between gap-3">
                <dt className="text-slate-500">Ukuran File</dt>
                <dd className="font-mono text-slate-800">
                  {formatFileSize(selectedFile?.size)}
                </dd>
              </div>
              <div className="px-5 py-2.5 flex items-center justify-between gap-3">
                <dt className="text-slate-500">Resolusi Asli</dt>
                <dd className="font-mono text-slate-800">
                  {result.original_size
                    ? `${result.original_size[0]}×${result.original_size[1]} px`
                    : imageDims
                      ? `${imageDims.width}×${imageDims.height} px`
                      : '-'}
                </dd>
              </div>
              <div className="px-5 py-2.5 flex items-center justify-between gap-3">
                <dt className="text-slate-500">Crop Brain Contour</dt>
                <dd className="font-mono text-slate-800">
                  {result.cropped_size
                    ? `${result.cropped_size[0]}×${result.cropped_size[1]} px`
                    : '-'}
                </dd>
              </div>
              <div className="px-5 py-2.5 flex items-center justify-between gap-3">
                <dt className="text-slate-500">Input Model (CLAHE)</dt>
                <dd className="font-mono text-slate-800">224×224×3</dd>
              </div>
              <div className="px-5 py-2.5 flex items-center justify-between gap-3">
                <dt className="text-slate-500">Layer Grad-CAM</dt>
                <dd className="font-mono text-indigo-700">
                  {result.gradcam_layer || 'conv5_block3_out'}
                </dd>
              </div>
            </dl>
          </div>

          {/* Clinical Disclaimer */}
          <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-white border border-slate-200/80 text-slate-600 text-xs">
            <ShieldAlert className="w-4 h-4 shrink-0 text-slate-400 mt-0.5" />
            <p className="leading-relaxed">
              <span className="font-semibold text-slate-700">
                Disclaimer Klinis:
              </span>{' '}
              Hasil AI dan peta Grad-CAM ini hanya untuk bantuan analisis dan
              edukasi, bukan pengganti diagnosis dokter spesialis radiologi.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
