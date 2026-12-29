import {
  Activity,
  CheckCircle2,
  Clock,
  Crop,
  Flame,
  Layers,
  Scan,
  ShieldAlert,
} from 'lucide-react';
import { ALL_CLASSES, CLASS_METADATA, formatFileSize } from '../constants';
import ConfidenceRing from './ConfidenceRing';
import GradCamViewer from './GradCamViewer';

export default function ResultPanel({
  result,
  isLoading,
  selectedFile,
  imageDims,
  previewUrl,
  inferenceMs,
  gradcamOpacity,
  onChangeOpacity,
  onOpenLightbox,
  onPredict,
}) {
  const predictedMeta = result
    ? CLASS_METADATA[result.class_name] || CLASS_METADATA.Glioma
    : null;

  const sortedProbabilities = result?.probabilities
    ? Object.entries(result.probabilities).sort((a, b) => b[1] - a[1])
    : [];

  return (
    <section className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/90 shadow-sm shadow-slate-900/[0.03] overflow-hidden">
      {/* Header */}
      <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-cyan-50 text-cyan-600 flex items-center justify-center">
            <Activity className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-semibold text-sm text-slate-900 leading-tight">
              Hasil Diagnostik AI
            </h3>
            <p className="text-[11px] text-slate-500">
              Klasifikasi 4 kelas &amp; peta atensi Grad-CAM
            </p>
          </div>
        </div>

        {result && (
          <div className="flex items-center gap-2">
            {inferenceMs !== null && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 font-mono text-[11px]">
                <Clock className="w-3 h-3 text-slate-400" />
                {inferenceMs} ms
              </span>
            )}
            <span className="hidden sm:inline-flex items-center px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 font-mono text-[11px] border border-indigo-100">
              neurovision5_model.keras
            </span>
          </div>
        )}
      </div>

      <div className="p-5 sm:p-6">
        {isLoading ? (
          /* Refined Loading Skeleton */
          <div className="space-y-6 animate-pulse">
            <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-5 flex items-center justify-between gap-4">
              <div className="space-y-3 flex-1">
                <div className="h-5 w-40 rounded-full bg-slate-200" />
                <div className="h-8 w-48 rounded-lg bg-slate-200" />
                <div className="h-3.5 w-full max-w-md rounded bg-slate-200" />
              </div>
              <div className="w-24 h-24 rounded-full bg-slate-200 shrink-0" />
            </div>

            <div className="space-y-3">
              <div className="h-3.5 w-48 rounded bg-slate-200" />
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="space-y-1.5">
                  <div className="flex justify-between">
                    <div className="h-3 w-24 rounded bg-slate-200" />
                    <div className="h-3 w-12 rounded bg-slate-200" />
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-slate-100" />
                </div>
              ))}
            </div>

            <div className="grid grid-cols-3 gap-3 pt-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="aspect-square rounded-xl bg-slate-200/80" />
              ))}
            </div>
          </div>
        ) : !result ? (
          /* Pre-Diagnosis Readiness State (Image already selected) */
          <div className="space-y-6 animate-fade-up">
            <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50/70 via-white to-cyan-50/50 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <div className="shrink-0 w-12 h-12 rounded-xl bg-white border border-slate-200/90 p-2 flex items-center justify-center shadow-xs">
                  <img
                    src="/logo-icon.png"
                    alt="Neurovision AI"
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="space-y-1">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-indigo-100/90 text-indigo-800 text-[11px] font-semibold">
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-600 animate-pulse" />
                    Citra Siap Dianalisis
                  </span>
                  <h4 className="text-base sm:text-lg font-bold text-slate-900">
                    Siap Menjalankan Prediksi &amp; Grad-CAM
                  </h4>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    File{' '}
                    <span className="font-semibold text-slate-800">
                      {selectedFile?.name}
                    </span>{' '}
                    ({formatFileSize(selectedFile?.size)}
                    {imageDims ? `, ${imageDims.width}×${imageDims.height} px` : ''})
                    siap diproses melalui pipeline OpenCV dan model ResNet50.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onPredict}
                className="shrink-0 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-600 hover:from-indigo-700 hover:to-cyan-700 text-white text-xs sm:text-sm font-semibold shadow-sm shadow-indigo-500/20 transition-all cursor-pointer"
              >
                <Scan className="w-4 h-4" />
                Mulai Prediksi
              </button>
            </div>

            {/* Pipeline Execution Checklist */}
            <div className="space-y-2.5">
              <h5 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Alur Analisis yang Akan Dijalankan
              </h5>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-3.5 rounded-xl bg-slate-50/90 border border-slate-200/80">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded">
                      Tahap 1
                    </span>
                    <Crop className="w-4 h-4 text-slate-400" />
                  </div>
                  <p className="text-xs font-bold text-slate-800">
                    Crop Brain Contour
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                    Pemotongan otomatis kontur otak dari margin gelap.
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50/90 border border-slate-200/80">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-700 bg-cyan-50 px-2 py-0.5 rounded">
                      Tahap 2
                    </span>
                    <Layers className="w-4 h-4 text-slate-400" />
                  </div>
                  <p className="text-xs font-bold text-slate-800">
                    CLAHE Contrast
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                    Penajaman kontras lokal &amp; resize ke 224×224 px.
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50/90 border border-slate-200/80">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-rose-600 bg-rose-50 px-2 py-0.5 rounded">
                      Tahap 3
                    </span>
                    <Flame className="w-4 h-4 text-slate-400" />
                  </div>
                  <p className="text-xs font-bold text-slate-800">
                    ResNet50 + Grad-CAM
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                    Klasifikasi 4 kelas + heatmap fokus tumor interaktif.
                  </p>
                </div>
              </div>
            </div>

            {/* Target Classes Legend */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Kelas Klasifikasi:
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {ALL_CLASSES.map((cls) => {
                  const meta = CLASS_METADATA[cls];
                  return (
                    <span
                      key={cls}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-50 border border-slate-200/90 text-xs font-medium text-slate-700"
                    >
                      <span className={`w-2 h-2 rounded-full ${meta.dotClass}`} />
                      {cls}
                    </span>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          /* Results Dashboard */
          <div className="space-y-6 animate-fade-up">
            {/* Primary Diagnosis Card + SVG Radial Confidence Ring */}
            <div
              className={`rounded-2xl border p-5 sm:p-6 ${predictedMeta.cardBg} ${predictedMeta.cardBorder}`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
                <div className="space-y-2.5 min-w-0">
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${predictedMeta.badgeClass}`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {predictedMeta.badge}
                  </span>

                  <div>
                    <p className="text-[11px] uppercase tracking-wider font-semibold text-slate-500">
                      Kelas Prediksi Utama
                    </p>
                    <h4 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight mt-0.5">
                      {result.class_name}
                    </h4>
                  </div>

                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed max-w-lg">
                    {predictedMeta.description}
                  </p>
                </div>

                <div className="flex sm:flex-col items-center gap-3 sm:gap-1.5 self-start sm:self-center">
                  <ConfidenceRing
                    percentage={result.confidence_percentage}
                    strokeColor={predictedMeta.strokeColor}
                    trackColor={predictedMeta.trackColor}
                  />
                  <span className="text-[11px] font-mono text-slate-500">
                    Skor: {result.confidence.toFixed(4)}
                  </span>
                </div>
              </div>
            </div>

            {/* 4-Class Probability Distribution */}
            <div className="space-y-3.5">
              <div className="flex items-center justify-between">
                <h5 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  Distribusi Probabilitas 4 Kelas
                </h5>
                <span className="text-[11px] font-mono text-slate-400">
                  Softmax Output
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3">
                {(sortedProbabilities.length > 0
                  ? sortedProbabilities
                  : ALL_CLASSES.map((c) => [c, 0])
                ).map(([className, score]) => {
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
                      <div className="flex items-center justify-between text-xs sm:text-sm mb-1.5">
                        <div className="flex items-center gap-2">
                          <span
                            className={`w-2 h-2 rounded-full ${
                              isTop ? meta?.dotClass : 'bg-slate-300'
                            }`}
                          />
                          <span
                            className={
                              isTop
                                ? 'font-bold text-slate-900'
                                : 'font-medium text-slate-600'
                            }
                          >
                            {className}
                          </span>
                          {isTop && (
                            <span className="text-[10px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded bg-slate-900 text-white">
                              Prediksi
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
                          style={{ width: `${Math.max(pct, 0.8)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Interactive OpenCV + Grad-CAM Comparator */}
            <GradCamViewer
              previewUrl={previewUrl}
              result={result}
              gradcamOpacity={gradcamOpacity}
              onChangeOpacity={onChangeOpacity}
              onOpenLightbox={onOpenLightbox}
            />

            {/* Medical Disclaimer */}
            <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 text-slate-600 text-xs">
              <ShieldAlert className="w-4 h-4 shrink-0 text-slate-400 mt-0.5" />
              <p className="leading-relaxed">
                <span className="font-semibold text-slate-700">
                  Disclaimer Klinis:
                </span>{' '}
                Hasil klasifikasi dan peta Grad-CAM ini merupakan alat bantu
                analisis berbasis AI untuk keperluan edukasi dan penelitian,
                bukan pengganti diagnosis resmi dokter spesialis radiologi atau
                neurologi.
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
