const ProgressBar = ({ percent, label }: { percent: number; label: string }) => {
  const value = Math.min(100, Math.max(0, percent));
  return (
    <div className="w-full">
      <div className="mb-1.5 flex justify-between text-xs text-ink-2">
        <span>{label}</span>
        <span className="font-medium tabular-nums">{percent}%</span>
      </div>
      <div
        className="h-2 w-full overflow-hidden rounded-full bg-subtle"
        role="progressbar"
        aria-label={label}
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div className="h-full rounded-full bg-green-600 transition-[width] duration-300" style={{ width: `${value}%` }} />
      </div>
    </div>
  );
};

export default ProgressBar;
