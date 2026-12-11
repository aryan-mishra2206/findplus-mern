import Spinner from './Spinner.jsx';
import EmptyState from './EmptyState.jsx';

/**
 * A real table on tablets/desktops and a stack of cards on phones (no sideways scrolling).
 * columns: [{ key, header, render(row), className }]
 */
export default function ResponsiveTable({ columns, rows, rowKey = (r) => r.id, loading, emptyTitle = 'Nothing here yet', emptyText }) {
  if (loading && !rows?.length) return <Spinner />;
  if (!rows?.length) return <EmptyState title={emptyTitle}>{emptyText}</EmptyState>;

  return (
    <div className={loading ? 'opacity-60 transition' : 'transition'}>
      {/* md and up: table */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr>{columns.map((c) => <th key={c.key} scope="col" className="whitespace-nowrap px-4 py-3 font-semibold">{c.header}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((r) => (
              <tr key={rowKey(r)} className="hover:bg-slate-50/70">
                {columns.map((c) => <td key={c.key} className={`px-4 py-3 align-middle ${c.className || ''}`}>{c.render(r)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* below md: cards */}
      <ul className="divide-y divide-slate-100 md:hidden">
        {rows.map((r) => (
          <li key={rowKey(r)} className="space-y-2 p-4">
            {columns.map((c) => (
              <div key={c.key} className="flex items-start justify-between gap-4 text-sm">
                <span className="shrink-0 text-xs font-semibold uppercase tracking-wide text-slate-400">{c.header}</span>
                <span className="text-right">{c.render(r)}</span>
              </div>
            ))}
          </li>
        ))}
      </ul>
    </div>
  );
}
