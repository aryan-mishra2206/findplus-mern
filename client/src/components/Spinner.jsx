export default function Spinner({ label = 'Loading...', className = '' }) {
  return (
    <div role="status" className={`flex items-center justify-center gap-3 py-12 text-slate-500 ${className}`}>
      <span className="h-6 w-6 animate-spin rounded-full border-[3px] border-brand-200 border-t-brand-700" />
      <span className="text-sm font-medium">{label}</span>
    </div>
  );
}

export function Skeleton({ className = '' }) {
  return <div className={`animate-pulse rounded-lg bg-slate-200/80 ${className}`} />;
}
