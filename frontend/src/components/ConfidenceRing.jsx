export default function ConfidenceRing({
  percentage,
  strokeColor = '#4f46e5',
  trackColor = '#e2e8f0',
  size = 104,
  strokeWidth = 9,
}) {
  const clamped = Math.max(0, Math.min(100, Number(percentage) || 0));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
      aria-label={`Confidence score ${clamped.toFixed(2)} persen`}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={trackColor}
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 700ms cubic-bezier(0.16, 1, 0.3, 1)' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-mono text-lg sm:text-xl font-bold text-slate-900 tabular-nums leading-none">
          {clamped >= 99.95 ? '100' : clamped.toFixed(1)}
          <span className="text-xs font-semibold text-slate-500">%</span>
        </span>
        <span className="text-[10px] font-medium uppercase tracking-wider text-slate-400 mt-1">
          Akurasi
        </span>
      </div>
    </div>
  );
}
