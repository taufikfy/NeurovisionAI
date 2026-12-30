import { Cpu, RefreshCw } from 'lucide-react';

export default function Header({ backendStatus, onCheckHealth }) {
  const isReady = backendStatus.online && backendStatus.modelLoaded;

  return (
    <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-xl border-b border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
        {/* Brand */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="relative shrink-0 w-10 h-10 rounded-xl bg-white border border-slate-200/90 p-1.5 flex items-center justify-center shadow-xs">
            <img
              src="/logo-icon.png"
              alt="Logo Neurovision AI"
              className="w-full h-full object-contain"
            />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-base sm:text-lg font-bold tracking-tight text-[#0B1221] truncate">
                Neurovision <span className="text-[#2563EB]">AI</span>
              </h1>
              <span className="hidden md:inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 border border-slate-200/80 text-[11px] font-mono font-medium">
                <Cpu className="w-3 h-3 text-[#2563EB]" />
                ResNet50 • Grad-CAM
              </span>
            </div>
            <p className="text-[10px] sm:text-[11px] uppercase tracking-[0.12em] font-medium text-slate-500 truncate">
              Brain Tumor Classification
            </p>
          </div>
        </div>

        {/* Backend Status Pill */}
        <button
          type="button"
          onClick={onCheckHealth}
          title="Klik untuk memeriksa ulang koneksi server backend"
          className={`shrink-0 inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium border transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/40 ${
            backendStatus.checking
              ? 'bg-slate-100 text-slate-600 border-slate-200'
              : isReady
                ? 'bg-emerald-50/90 text-emerald-700 border-emerald-200/90 hover:bg-emerald-100/80'
                : 'bg-rose-50/90 text-rose-700 border-rose-200/90 hover:bg-rose-100/80'
          }`}
        >
          <span className="relative flex h-2 w-2">
            {isReady && !backendStatus.checking && (
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            )}
            <span
              className={`relative inline-flex rounded-full h-2 w-2 ${
                backendStatus.checking
                  ? 'bg-slate-400 animate-pulse'
                  : isReady
                    ? 'bg-emerald-500'
                    : 'bg-rose-500'
              }`}
            />
          </span>
          <span className="hidden sm:inline">
            {backendStatus.checking
              ? 'Memeriksa engine AI...'
              : isReady
                ? backendStatus.mode === 'onnx'
                  ? 'Browser AI • ResNet50 ONNX Siap'
                  : 'Backend Aktif • Model Siap'
                : 'Backend Offline'}
          </span>
          <span className="sm:hidden">
            {backendStatus.checking
              ? 'Cek...'
              : isReady
                ? backendStatus.mode === 'onnx'
                  ? 'AI Siap'
                  : 'Aktif'
                : 'Offline'}
          </span>
          <RefreshCw
            className={`w-3 h-3 opacity-60 ${
              backendStatus.checking ? 'animate-spin' : ''
            }`}
          />
        </button>
      </div>
    </header>
  );
}
