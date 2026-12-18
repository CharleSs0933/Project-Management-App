const ProgressBar = ({ percent, label }: { percent: number; label: string }) => (
  <div className="w-full">
    <div className="mb-1 flex justify-between text-xs text-gray-600 dark:text-gray-300">
      <span>{label}</span>
      <span>{percent}%</span>
    </div>
    <div className="h-2 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-dark-tertiary">
      <div className="h-full rounded-full bg-green-500" style={{ width: `${Math.min(100, Math.max(0, percent))}%` }} />
    </div>
  </div>
);

export default ProgressBar;
