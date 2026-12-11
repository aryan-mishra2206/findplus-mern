import Icon from './Icon.jsx';

export default function Pagination({ meta, onPage }) {
  if (!meta || meta.pages <= 1) return null;
  return (
    <nav aria-label="Pagination" className="flex items-center justify-between gap-3 border-t border-slate-100 px-4 py-3 text-sm">
      <p className="text-slate-500">
        Page <b className="text-ink">{meta.page}</b> of {meta.pages} &middot; {meta.total} total
      </p>
      <div className="flex gap-2">
        <button className="btn-outline btn-sm" disabled={meta.page <= 1} onClick={() => onPage(meta.page - 1)}>
          <Icon name="chevronLeft" className="h-4 w-4" /> Prev
        </button>
        <button className="btn-outline btn-sm" disabled={meta.page >= meta.pages} onClick={() => onPage(meta.page + 1)}>
          Next <Icon name="chevronRight" className="h-4 w-4" />
        </button>
      </div>
    </nav>
  );
}
