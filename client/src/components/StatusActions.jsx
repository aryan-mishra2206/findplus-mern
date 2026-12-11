/** Confirm / Done / Cancel buttons shown only for the transitions that are allowed for a status. */
export default function StatusActions({ appt, busy, onAction, onDelete }) {
  const open = ['pending', 'confirmed'].includes(appt.status);
  return (
    <div className="flex flex-wrap justify-end gap-1.5">
      {appt.status === 'pending' && <button className="btn-primary btn-sm" disabled={busy} onClick={() => onAction(appt, 'confirmed')}>Confirm</button>}
      {open && <button className="btn-success btn-sm" disabled={busy} onClick={() => onAction(appt, 'completed')}>Done</button>}
      {open && <button className="btn-outline btn-sm" disabled={busy} onClick={() => onAction(appt, 'cancelled')}>Cancel</button>}
      {onDelete && <button className="btn-danger btn-sm" disabled={busy} onClick={() => onDelete(appt)} aria-label="Delete appointment">Delete</button>}
      {!open && !onDelete && <span className="text-xs text-slate-400">-</span>}
    </div>
  );
}
