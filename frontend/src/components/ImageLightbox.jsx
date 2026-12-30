import { useEffect } from 'react';
import { Download, Eye, X } from 'lucide-react';

export default function ImageLightbox({
  lightbox,
  onClose,
  gradcamOpacity,
  onChangeOpacity,
}) {
  useEffect(() => {
    if (!lightbox) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lightbox, onClose]);

  if (!lightbox) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 animate-fade-up"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={lightbox.title}
    >
      <div
        className="relative w-full max-w-2xl max-h-[92dvh] overflow-y-auto bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Bar */}
        <div className="px-4 sm:px-5 py-3 sm:py-3.5 border-b border-slate-800 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h4 className="text-sm font-semibold text-white truncate">
              {lightbox.title}
            </h4>
            {lightbox.subtitle && (
              <p className="text-xs text-slate-400 truncate">
                {lightbox.subtitle}
              </p>
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {lightbox.downloadUrl && (
              <a
                href={lightbox.downloadUrl}
                download={lightbox.downloadName || 'neurovision-mri.png'}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium border border-slate-700 transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                Unduh
              </a>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup tampilan penuh"
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Image Stage */}
        <div className="relative bg-black flex items-center justify-center p-3 sm:p-4 min-h-[220px] sm:min-h-[300px] max-h-[65dvh] sm:max-h-[70vh]">
          {lightbox.overlaySrc ? (
            <div className="relative w-full max-w-[460px] aspect-square flex items-center justify-center">
              <img
                src={lightbox.src}
                alt={lightbox.title}
                className="w-full h-full object-contain rounded-lg"
              />
              <img
                src={lightbox.overlaySrc}
                alt="Overlay Grad-CAM"
                style={{ opacity: gradcamOpacity / 100 }}
                className="absolute inset-0 w-full h-full object-contain rounded-lg transition-opacity duration-150"
              />
            </div>
          ) : (
            <img
              src={lightbox.src}
              alt={lightbox.title}
              className="max-h-[64vh] max-w-full object-contain rounded-lg"
            />
          )}
        </div>

        {/* Opacity control inside lightbox when viewing Grad-CAM */}
        {lightbox.overlaySrc && (
          <div className="px-4 sm:px-5 py-3.5 bg-slate-900 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-slate-300">
              <Eye className="w-3.5 h-3.5 text-indigo-400" />
              <span>Opasitas Heatmap:</span>
              <span className="font-mono font-semibold text-white">
                {gradcamOpacity}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={gradcamOpacity}
              onChange={(e) => onChangeOpacity(Number(e.target.value))}
              aria-label="Opasitas Heatmap Grad-CAM"
              className="gradcam-slider flex-1 min-w-[160px] max-w-xs"
            />
          </div>
        )}
      </div>
    </div>
  );
}
