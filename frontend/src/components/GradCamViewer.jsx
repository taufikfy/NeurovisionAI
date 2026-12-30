import { useState } from 'react';
import {
  Columns3,
  Download,
  Eye,
  Flame,
  Maximize2,
  SlidersHorizontal,
  Square,
} from 'lucide-react';

const OPACITY_PRESETS = [
  { label: '0%', value: 0 },
  { label: '45%', value: 45 },
  { label: '70%', value: 70 },
  { label: '100%', value: 100 },
];

export default function GradCamViewer({
  previewUrl,
  result,
  gradcamOpacity,
  onChangeOpacity,
  onOpenLightbox,
}) {
  const [viewMode, setViewMode] = useState('triple'); // 'triple' | 'split' | 'focus'
  const [splitPos, setSplitPos] = useState(50);

  if (!result?.preprocessed_image) return null;

  const downloadFileName = `gradcam-${result.class_name
    .toLowerCase()
    .replace(/\s+/g, '-')}.png`;

  const openGradcamLightbox = () =>
    onOpenLightbox({
      title: `Grad-CAM — ${result.class_name}`,
      subtitle: `Layer ${result.gradcam_layer || 'conv5_block3_out'} • Confidence ${result.confidence_percentage.toFixed(2)}%`,
      src: result.preprocessed_image,
      overlaySrc: result.gradcam_heatmap,
      downloadUrl: result.gradcam_image,
      downloadName: downloadFileName,
    });

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm shadow-slate-900/[0.03] overflow-hidden flex flex-col">
      {/* Studio Header */}
      <div className="px-4 sm:px-5 py-3.5 sm:py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <div className="w-8 h-8 rounded-lg bg-rose-50 text-rose-500 flex items-center justify-center shrink-0">
            <Flame className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="font-bold text-sm text-slate-900 leading-tight truncate">
              Studio Visualisasi MRI &amp; Grad-CAM
            </h3>
            <p className="text-[11px] text-slate-500 font-mono truncate">
              OpenCV Crop + CLAHE • Layer {result.gradcam_layer || 'conv5_block3_out'}
            </p>
          </div>
        </div>

        {/* 3-Mode Segmented Control */}
        <div className="w-full sm:w-auto grid grid-cols-3 sm:inline-flex items-center p-1 rounded-xl bg-slate-100 border border-slate-200/80 text-xs">
          <button
            type="button"
            onClick={() => setViewMode('triple')}
            className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg font-medium transition-all cursor-pointer ${
              viewMode === 'triple'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Columns3 className="w-3.5 h-3.5" />
            <span>3 Tahap</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('split')}
            className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg font-medium transition-all cursor-pointer ${
              viewMode === 'split'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Geser</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('focus')}
            className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg font-medium transition-all cursor-pointer ${
              viewMode === 'focus'
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Square className="w-3.5 h-3.5" />
            <span>Fokus</span>
          </button>
        </div>
      </div>

      {/* Main Dark PACS Viewport */}
      <div className="p-3 sm:p-5 bg-[#080C15]">
        {viewMode === 'triple' && (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3.5">
            {/* 1. Original MRI */}
            <div className="group relative rounded-xl bg-black/70 p-2.5 border border-slate-800/90 hover:border-slate-700 transition-colors">
              <div className="relative aspect-square flex items-center justify-center overflow-hidden rounded-lg">
                <img
                  src={previewUrl}
                  alt="Citra MRI Asli"
                  className="max-h-full max-w-full object-contain"
                />
                <button
                  type="button"
                  onClick={() =>
                    onOpenLightbox({
                      title: '1. Citra MRI Asli',
                      subtitle: result.original_size
                        ? `Dimensi asli ${result.original_size[0]}×${result.original_size[1]} px`
                        : undefined,
                      src: previewUrl,
                    })
                  }
                  aria-label="Perbesar citra asli"
                  className="opacity-0 group-hover:opacity-100 focus:opacity-100 absolute top-2 right-2 p-1.5 rounded-lg bg-slate-900/85 text-slate-200 hover:text-white border border-slate-700/80 transition-opacity cursor-pointer"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="mt-2.5 flex items-center justify-between gap-1.5 px-1">
                <span className="text-[11px] sm:text-xs text-slate-200 font-medium whitespace-nowrap truncate">
                  1. Citra Asli
                </span>
                {result.original_size && (
                  <span className="text-[10px] font-mono text-slate-500 shrink-0">
                    {result.original_size[0]}×{result.original_size[1]}
                  </span>
                )}
              </div>
            </div>

            {/* 2. Crop + CLAHE */}
            <div className="group relative rounded-xl bg-black/70 p-2.5 border border-slate-800/90 hover:border-cyan-500/40 transition-colors">
              <div className="relative aspect-square flex items-center justify-center overflow-hidden rounded-lg">
                <img
                  src={result.preprocessed_image}
                  alt="Hasil Crop Contour dan CLAHE"
                  className="max-h-full max-w-full object-contain"
                />
                <button
                  type="button"
                  onClick={() =>
                    onOpenLightbox({
                      title: '2. OpenCV Crop Contour + CLAHE',
                      subtitle: result.cropped_size
                        ? `Cropped ${result.cropped_size[0]}×${result.cropped_size[1]} → 224×224 px`
                        : '224×224 px',
                      src: result.preprocessed_image,
                      downloadUrl: result.preprocessed_image,
                      downloadName: 'mri-crop-clahe.png',
                    })
                  }
                  aria-label="Perbesar hasil preprocessing"
                  className="opacity-0 group-hover:opacity-100 focus:opacity-100 absolute top-2 right-2 p-1.5 rounded-lg bg-slate-900/85 text-slate-200 hover:text-white border border-slate-700/80 transition-opacity cursor-pointer"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="mt-2.5 flex items-center justify-between gap-1.5 px-1">
                <span className="text-[11px] sm:text-xs text-cyan-300 font-medium whitespace-nowrap truncate">
                  2. Crop + CLAHE
                </span>
                <span className="text-[10px] font-mono text-slate-500 shrink-0">
                  224×224
                </span>
              </div>
            </div>

            {/* 3. Grad-CAM Interactive Overlay */}
            <div className="col-span-2 sm:col-span-1 group relative rounded-xl bg-black/70 p-2.5 border border-rose-500/50 shadow-sm shadow-rose-500/10">
              <div className="relative aspect-square flex items-center justify-center overflow-hidden rounded-lg">
                {result.gradcam_heatmap ? (
                  <>
                    <img
                      src={result.preprocessed_image}
                      alt="Base MRI untuk Grad-CAM"
                      className="w-full h-full object-contain"
                    />
                    <img
                      src={result.gradcam_heatmap}
                      alt="Grad-CAM Heatmap"
                      style={{ opacity: gradcamOpacity / 100 }}
                      className="absolute inset-0 w-full h-full object-contain transition-opacity duration-150"
                    />
                  </>
                ) : (
                  <img
                    src={result.gradcam_image}
                    alt="Grad-CAM Overlay"
                    className="max-h-full max-w-full object-contain"
                  />
                )}
                <button
                  type="button"
                  onClick={openGradcamLightbox}
                  aria-label="Perbesar Grad-CAM"
                  className="opacity-0 group-hover:opacity-100 focus:opacity-100 absolute top-2 right-2 p-1.5 rounded-lg bg-slate-900/85 text-slate-200 hover:text-white border border-slate-700/80 transition-opacity cursor-pointer"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="mt-2.5 flex items-center justify-between px-1">
                <span className="text-xs text-rose-300 font-semibold truncate">
                  3. Grad-CAM
                </span>
                <span className="text-[10px] font-mono text-rose-300/80">
                  {gradcamOpacity}%
                </span>
              </div>
            </div>
          </div>
        )}

        {viewMode === 'split' && (
          /* Interactive Before/After Curtain Comparison */
          <div className="flex flex-col items-center space-y-3">
            <div className="relative w-full max-w-[400px] aspect-square rounded-xl overflow-hidden bg-black border border-slate-800 select-none">
              {/* Right Layer: Grad-CAM Overlay */}
              <img
                src={result.preprocessed_image}
                alt="Base MRI"
                className="absolute inset-0 w-full h-full object-contain"
              />
              {result.gradcam_heatmap && (
                <img
                  src={result.gradcam_heatmap}
                  alt="Grad-CAM Overlay"
                  style={{ opacity: gradcamOpacity / 100 }}
                  className="absolute inset-0 w-full h-full object-contain"
                />
              )}

              {/* Left Clipped Layer: Clean CLAHE MRI */}
              <div
                className="absolute inset-0 overflow-hidden"
                style={{ clipPath: `inset(0 ${100 - splitPos}% 0 0)` }}
              >
                <img
                  src={result.preprocessed_image}
                  alt="MRI Crop + CLAHE"
                  className="w-full h-full object-contain bg-black"
                />
              </div>

              {/* Divider Line & Handle */}
              <div
                className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-white/90 shadow-[0_0_8px_rgba(0,0,0,0.8)]"
                style={{ left: `${splitPos}%` }}
              >
                <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-8 h-8 rounded-full bg-white text-slate-900 shadow-lg flex items-center justify-center border-2 border-indigo-600">
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                </div>
              </div>

              {/* Labels */}
              <span className="pointer-events-none absolute top-2.5 left-2.5 sm:top-3 sm:left-3 px-1.5 sm:px-2 py-0.5 rounded bg-slate-950/80 text-cyan-300 text-[10px] sm:text-[11px] font-medium border border-slate-700/70">
                Crop + CLAHE
              </span>
              <span className="pointer-events-none absolute top-2.5 right-2.5 sm:top-3 sm:right-3 px-1.5 sm:px-2 py-0.5 rounded bg-slate-950/80 text-rose-300 text-[10px] sm:text-[11px] font-medium border border-rose-500/40">
                Grad-CAM ({gradcamOpacity}%)
              </span>

              {/* Invisible interactive full-area range overlay */}
              <input
                type="range"
                min={0}
                max={100}
                value={splitPos}
                onChange={(e) => setSplitPos(Number(e.target.value))}
                aria-label="Geser perbandingan Crop CLAHE dan Grad-CAM"
                className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize touch-pan-y"
              />
            </div>

            <p className="text-[11px] text-slate-400">
              Geser garis pembatas ke kiri atau kanan untuk membandingkan jaringan
              MRI asli dengan area fokus Grad-CAM.
            </p>
          </div>
        )}

        {viewMode === 'focus' && (
          /* Large Single Focus Mode */
          <div className="relative flex flex-col items-center">
            <div className="relative w-full max-w-[400px] aspect-square rounded-xl overflow-hidden bg-black border border-slate-800 flex items-center justify-center">
              <span className="pointer-events-none absolute top-3 left-3 w-3.5 h-3.5 border-t-2 border-l-2 border-rose-400/60 rounded-tl-sm z-10" />
              <span className="pointer-events-none absolute top-3 right-3 w-3.5 h-3.5 border-t-2 border-r-2 border-rose-400/60 rounded-tr-sm z-10" />
              <span className="pointer-events-none absolute bottom-3 left-3 w-3.5 h-3.5 border-b-2 border-l-2 border-rose-400/60 rounded-bl-sm z-10" />
              <span className="pointer-events-none absolute bottom-3 right-3 w-3.5 h-3.5 border-b-2 border-r-2 border-rose-400/60 rounded-br-sm z-10" />

              <img
                src={result.preprocessed_image}
                alt="Base MRI untuk Grad-CAM"
                className="w-full h-full object-contain"
              />
              {result.gradcam_heatmap && (
                <img
                  src={result.gradcam_heatmap}
                  alt="Grad-CAM Heatmap"
                  style={{ opacity: gradcamOpacity / 100 }}
                  className="absolute inset-0 w-full h-full object-contain transition-opacity duration-150"
                />
              )}
            </div>

            <button
              type="button"
              onClick={openGradcamLightbox}
              className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-200 text-xs font-medium border border-slate-700/80 cursor-pointer transition-colors"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              Buka Layar Penuh
            </button>
          </div>
        )}
      </div>

      {/* Bottom Interactive Control Deck */}
      {(result.gradcam_heatmap || result.gradcam_image) && (
        <div className="p-4 sm:p-5 bg-slate-50/90 border-t border-slate-200/80 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
              <Eye className="w-3.5 h-3.5 text-indigo-600" />
              <span>Opasitas Heatmap</span>
              <span className="font-mono text-indigo-700 bg-indigo-50 border border-indigo-100 px-1.5 py-0.5 rounded">
                {gradcamOpacity}%
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              {OPACITY_PRESETS.map((preset) => (
                <button
                  key={preset.value}
                  type="button"
                  onClick={() => onChangeOpacity(preset.value)}
                  className={`px-2 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                    gradcamOpacity === preset.value
                      ? 'bg-indigo-600 text-white shadow-2xs'
                      : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={gradcamOpacity}
              onChange={(e) => onChangeOpacity(Number(e.target.value))}
              aria-label="Opasitas Heatmap Grad-CAM"
              className="gradcam-slider flex-1 min-w-[140px]"
            />

            <div className="w-full sm:w-auto flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={openGradcamLightbox}
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-xs font-semibold text-slate-700 transition-colors cursor-pointer"
              >
                <Maximize2 className="w-3.5 h-3.5 text-slate-500" />
                Perbesar
              </button>
              {result.gradcam_image && (
                <a
                  href={result.gradcam_image}
                  download={downloadFileName}
                  className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B1221] hover:bg-slate-800 text-xs font-semibold text-white transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  Unduh PNG
                </a>
              )}
            </div>
          </div>

          {/* Jet Colorbar Legend */}
          <div className="pt-1 space-y-1.5">
            <div className="flex items-center gap-2.5 text-[11px] text-slate-500">
              <span className="shrink-0 font-medium">Aktivasi Rendah</span>
              <div
                className="h-2 flex-1 rounded-full shadow-inner"
                style={{
                  background:
                    'linear-gradient(90deg, #00008b 0%, #0044ff 22%, #00e5ff 46%, #ffee00 72%, #ff1744 100%)',
                }}
              />
              <span className="shrink-0 font-semibold text-rose-600">
                Aktivasi Tinggi
              </span>
            </div>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              {result.class_name === 'No Tumor'
                ? 'Untuk kelas No Tumor, peta Grad-CAM menampilkan area jaringan otak normal yang menjadi acuan utama keputusan model.'
                : 'Area merah hingga kuning menunjukkan wilayah pada citra MRI yang paling kuat berkontribusi terhadap prediksi kelas tumor ini.'}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
