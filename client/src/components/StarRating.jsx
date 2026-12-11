import Icon from './Icon.jsx';

/** Read-only stars, or an interactive picker when `onChange` is passed. */
export default function StarRating({ value = 0, onChange, size = 'h-4 w-4', count }) {
  if (onChange) {
    return (
      <div role="radiogroup" aria-label="Rating" className="flex gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" role="radio" aria-checked={value === n} aria-label={`${n} star${n > 1 ? 's' : ''}`} onClick={() => onChange(n)} className="rounded p-0.5 text-amber-400 transition hover:scale-110">
            <Icon name="star" filled={n <= value} className="h-8 w-8" />
          </button>
        ))}
      </div>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs text-slate-500" title={value ? `${value} out of 5` : 'No ratings yet'}>
      <Icon name="star" filled={value > 0} className={`${size} ${value > 0 ? 'text-amber-400' : 'text-slate-300'}`} />
      <span className="font-semibold text-slate-700">{value ? value.toFixed(1) : 'New'}</span>
      {count > 0 && <span>({count})</span>}
    </span>
  );
}
