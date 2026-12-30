import {
  AlertCircle,
  Clipboard,
  FileImage,
  Loader2,
  Maximize2,
  RefreshCw,
  Scan,
  Trash2,
  Upload,
} from 'lucide-react';
import { formatFileSize } from '../constants';

export default function UploadPanel({
  selectedFile,
  previewUrl,
  imageDims,
  isDragging,
  isLoading,
  scanStatus,
  error,
  fileInputRef,
  onInputChange,
  onDragOver,
  onDragLeave,
  onDrop,
  onReset,
  onPredict,
  onOpenLightbox,
}) {
  return (
    <section className="lg:col-span-5 lg:sticky lg:top-22 bg-white rounded-2xl border border-slate-200/90 shadow-sm shadow-slate-900/[0.03] overflow-hidden">
      {/* Card Header */}
      <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <FileImage className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-semibold text-sm text-slate-900 leading-tight">
              Citra MRI Input
            </h3>
            <p className="text-[11px] text-slate-500">
              Format JPG, PNG, WEBP • Maks. 15 MB
            </p>
          </div>
        </div>

        {selectedFile && (
          <button
            type="button"
            onClick={onReset}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer disabled:opacity-40"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Hapus
          </button>
        )}
      </div>

      <div className="p-5 space-y-4">
        {!previewUrl ? (
          <label
            htmlFor="mri-global-file-input"
            onDragOver={onDragOver}
            onDragLeave={onDragLeave}
            onDrop={onDrop}
            className={`group relative flex flex-col items-center justify-center text-center rounded-2xl border-2 border-dashed px-6 py-12 sm:py-14 transition-all cursor-pointer ${
              isDragging
                ? 'border-indigo-500 bg-indigo-50/70 scale-[0.995]'
                : 'border-slate-300/90 bg-slate-50/60 hover:border-indigo-400 hover:bg-indigo-50/30'
            }`}
          >
            <div className="w-14 h-14 rounded-2xl bg-white border border-slate-200/80 shadow-sm text-indigo-600 flex items-center justify-center mb-4 group-hover:scale-105 group-hover:border-indigo-200 transition-transform">
              <Upload className="w-6 h-6" />
            </div>
            <p className="text-sm font-semibold text-slate-800">
              Unggah atau tarik citra MRI ke area ini
            </p>
            <p className="text-xs text-slate-500 mt-1.5 max-w-xs leading-relaxed">
              Pilih scan MRI otak aksial, koronal, atau sagital untuk analisis
              otomatis.
            </p>
            <div className="mt-5 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-slate-200/90 text-[11px] font-medium text-slate-500 shadow-2xs">
              <Clipboard className="w-3 h-3 text-slate-400" />
              Tips: Bisa langsung tempel gambar (<kbd className="font-mono text-slate-700">⌘V</kbd> / <kbd className="font-mono text-slate-700">Ctrl+V</kbd>)
            </div>
          </label>
        ) : (
          <div className="space-y-3">
            {/* Dark PACS-style Radiology Viewer */}
            <div className="group relative rounded-2xl bg-[#070B14] border border-slate-800 overflow-hidden aspect-square flex items-center justify-center shadow-inner">
              {/* Subtle medical corner reticles */}
              <span className="pointer-events-none absolute top-3 left-3 w-3.5 h-3.5 border-t-2 border-l-2 border-cyan-400/50 rounded-tl-sm" />
              <span className="pointer-events-none absolute top-3 right-3 w-3.5 h-3.5 border-t-2 border-r-2 border-cyan-400/50 rounded-tr-sm" />
              <span className="pointer-events-none absolute bottom-3 left-3 w-3.5 h-3.5 border-b-2 border-l-2 border-cyan-400/50 rounded-bl-sm" />
              <span className="pointer-events-none absolute bottom-3 right-3 w-3.5 h-3.5 border-b-2 border-r-2 border-cyan-400/50 rounded-br-sm" />

              <img
                src={previewUrl}
                alt="Preview Citra MRI"
                className="max-h-full max-w-full object-contain p-2 select-none"
              />

              {/* Animated laser scan overlay during prediction */}
              {isLoading && (
                <div className="pointer-events-none absolute inset-0 bg-indigo-950/20">
                  <div className="w-full h-16 bg-gradient-to-b from-transparent via-cyan-400/30 to-cyan-300/70 border-b border-cyan-300 animate-scan-line" />
                  <div className="absolute inset-x-0 bottom-4 flex justify-center">
                    <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-950/90 border border-cyan-500/40 text-cyan-300 text-xs font-medium backdrop-blur">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      {scanStatus || 'Memindai kontur & ekstraksi fitur...'}
                    </span>
                  </div>
                </div>
              )}

              {/* Top badges */}
              <div className="absolute top-3.5 inset-x-3.5 flex items-center justify-between gap-2">
                <span className="px-2.5 py-1 rounded-lg bg-slate-900/80 text-slate-200 text-[11px] font-medium backdrop-blur-md border border-slate-700/70">
                  MRI Asli
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onOpenLightbox({
                      title: selectedFile?.name || 'Citra MRI Asli',
                      subtitle: imageDims
                        ? `Resolusi asli ${imageDims.width}×${imageDims.height} px • ${formatFileSize(selectedFile?.size)}`
                        : formatFileSize(selectedFile?.size),
                      src: previewUrl,
                    })
                  }
                  title="Perbesar citra MRI"
                  className="p-1.5 rounded-lg bg-slate-900/80 hover:bg-slate-800 text-slate-300 hover:text-white backdrop-blur-md border border-slate-700/70 transition-colors cursor-pointer"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* File metadata bar */}
            <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200/80 text-xs">
              <div className="min-w-0">
                <p className="font-semibold text-slate-800 truncate">
                  {selectedFile?.name}
                </p>
                <p className="text-slate-500 font-mono text-[11px] mt-0.5">
                  {formatFileSize(selectedFile?.size)}
                  {imageDims ? ` • ${imageDims.width}×${imageDims.height} px` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isLoading}
                className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 hover:border-slate-300 font-medium transition-all cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Ganti
              </button>
            </div>
          </div>
        )}

        {/* Error banner */}
        {error && (
          <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs animate-fade-up">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <p className="leading-relaxed font-medium">{error}</p>
          </div>
        )}

        {/* Primary Action Button */}
        <button
          type="button"
          onClick={onPredict}
          disabled={!selectedFile || isLoading}
          className="w-full py-3.5 px-5 rounded-xl bg-gradient-to-r from-indigo-600 via-indigo-600 to-cyan-600 hover:from-indigo-700 hover:via-indigo-700 hover:to-cyan-700 active:scale-[0.99] disabled:from-slate-300 disabled:via-slate-300 disabled:to-slate-300 disabled:shadow-none disabled:cursor-not-allowed text-white font-semibold text-sm shadow-md shadow-indigo-500/20 transition-all flex items-center justify-center gap-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/50"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Menganalisis &amp; Menghitung Grad-CAM...
            </>
          ) : (
            <>
              <Scan className="w-4 h-4" />
              Prediksi
            </>
          )}
        </button>
      </div>
    </section>
  );
}
