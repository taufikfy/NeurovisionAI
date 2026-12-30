import {
  AlertCircle,
  ArrowRight,
  Clipboard,
  Crop,
  Flame,
  Layers,
  ShieldCheck,
  Sparkles,
  Upload,
} from 'lucide-react';
import { ALL_CLASSES, CLASS_METADATA, SAMPLE_MRIS } from '../constants';

export default function LandingUpload({
  isDragging,
  error,
  fileInputRef,
  onInputChange,
  onDragOver,
  onDragLeave,
  onDrop,
  onSelectSample,
}) {
  return (
    <div className="max-w-4xl mx-auto w-full space-y-6 animate-fade-up">
      {/* Focused Hero Heading */}
      <div className="text-center space-y-2.5 pt-2 sm:pt-4">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-slate-200/90 shadow-2xs text-xs font-medium text-slate-600">
          <span className="w-1.5 h-1.5 rounded-full bg-[#2563EB]" />
          OpenCV Preprocessing • ResNet50 • Grad-CAM XAI
        </div>

        <h2 className="text-2xl sm:text-4xl font-extrabold text-[#0B1221] tracking-tight leading-tight">
          Analisis Citra MRI Tumor Otak
        </h2>

        <p className="text-sm sm:text-base text-slate-500 max-w-xl mx-auto leading-relaxed">
          Unggah citra MRI otak untuk klasifikasi otomatis dan visualisasi area
          fokus tumor berbasis Grad-CAM.
        </p>
      </div>

      {/* Centerpiece Upload Card */}
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-lg shadow-slate-900/[0.04] p-3 sm:p-4">
        <label
          htmlFor="mri-global-file-input"
          onDragOver={onDragOver}
          onDragLeave={onDragLeave}
          onDrop={onDrop}
          className={`group relative flex flex-col items-center justify-center text-center rounded-2xl border-2 border-dashed px-4 py-8 sm:px-6 sm:py-14 transition-all cursor-pointer ${
            isDragging
              ? 'border-[#2563EB] bg-blue-50/70 scale-[0.995]'
              : 'border-slate-300/90 bg-gradient-to-b from-slate-50/70 to-white hover:border-[#2563EB]/70 hover:bg-blue-50/25'
          }`}
        >
          <div className="w-16 h-16 rounded-2xl bg-white border border-slate-200/90 shadow-sm flex items-center justify-center mb-4 group-hover:scale-105 group-hover:border-blue-200 group-hover:shadow-md transition-all">
            <Upload className="w-7 h-7 text-[#2563EB]" />
          </div>

          <h3 className="text-base sm:text-lg font-bold text-slate-900">
            Tarik &amp; lepaskan citra MRI di sini
          </h3>
          <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-md">
            Mendukung potongan MRI aksial, koronal, atau sagital dalam format
            JPG, PNG, atau WEBP (maks. 15 MB).
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <span className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#0B1221] via-indigo-700 to-[#2563EB] text-white text-sm font-semibold shadow-md shadow-blue-600/20 group-hover:shadow-lg group-hover:shadow-blue-600/30 transition-all">
              Pilih File MRI
              <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </span>

            <span className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-xs font-medium text-slate-600">
              <Clipboard className="w-3.5 h-3.5 text-slate-400" />
              Tempel (<kbd className="font-mono text-slate-800">⌘V</kbd> /{' '}
              <kbd className="font-mono text-slate-800">Ctrl+V</kbd>)
            </span>
          </div>
        </label>

        {error && (
          <div className="mt-3 flex items-start gap-2.5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <p className="leading-relaxed font-medium">{error}</p>
          </div>
        )}

        {/* 1-Click Real MRI Samples Strip */}
        {onSelectSample && (
          <div className="mt-3 px-3.5 py-3 rounded-xl bg-indigo-50/60 border border-indigo-100/90 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-indigo-950">
              <Sparkles className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />
              <span>Tidak punya gambar MRI? Coba sampel asli (1 Klik):</span>
            </div>
            <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-1.5">
              {SAMPLE_MRIS.map((sample) => {
                const meta = CLASS_METADATA[sample.label] || CLASS_METADATA.Glioma;
                return (
                  <button
                    key={sample.id}
                    type="button"
                    onClick={() => onSelectSample(sample)}
                    className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 sm:py-1 rounded-lg bg-white hover:bg-indigo-600 hover:text-white border border-indigo-200/80 text-xs font-semibold text-slate-700 shadow-2xs transition-all cursor-pointer"
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${meta.dotClass}`} />
                    {sample.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Supported Classes Strip inside Upload Card Footer */}
        <div className="mt-3 px-3 py-2.5 rounded-xl bg-slate-50/90 border border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mr-1">
              Target Kelas:
            </span>
            {ALL_CLASSES.map((cls) => {
              const meta = CLASS_METADATA[cls];
              return (
                <span
                  key={cls}
                  className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white border border-slate-200/80 text-xs font-medium text-slate-700"
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${meta.dotClass}`} />
                  {cls}
                </span>
              );
            })}
          </div>

          <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-500">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            100% privat — diproses langsung di browser
          </span>
        </div>
      </div>

      {/* Compact 3-Step Pipeline Overview */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-white/90 rounded-2xl border border-slate-200/80 p-4 flex items-start gap-3">
          <div className="shrink-0 w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <Crop className="w-4 h-4" />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-900">
              1. Crop Brain Contour
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
              Memotong otomatis area latar hitam di luar kontur otak.
            </p>
          </div>
        </div>

        <div className="bg-white/90 rounded-2xl border border-slate-200/80 p-4 flex items-start gap-3">
          <div className="shrink-0 w-9 h-9 rounded-xl bg-cyan-50 text-cyan-600 flex items-center justify-center">
            <Layers className="w-4 h-4" />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-900">
              2. CLAHE Enhancement
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
              Meningkatkan kontras lokal struktur jaringan lunak MRI.
            </p>
          </div>
        </div>

        <div className="bg-white/90 rounded-2xl border border-slate-200/80 p-4 flex items-start gap-3">
          <div className="shrink-0 w-9 h-9 rounded-xl bg-rose-50 text-rose-500 flex items-center justify-center">
            <Flame className="w-4 h-4" />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-900">
              3. ResNet50 + Grad-CAM
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
              Prediksi 4 kelas lengkap dengan peta panas fokus model.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
