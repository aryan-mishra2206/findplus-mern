import StatusBadge from './StatusBadge.jsx';
import StarRating from './StarRating.jsx';
import Avatar from './Avatar.jsx';
import Icon from './Icon.jsx';
import { formatDate, formatTime, formatWeekday, isUpcoming } from '../utils/format.js';

/** One appointment as seen by the patient. */
export default function AppointmentCard({ appt, onCancel, onRate }) {
  const [day, mon] = formatDate(appt.date, { day: '2-digit', month: 'short' }).split(' ');
  const muted = appt.status === 'cancelled';
  return (
    <article className={`card flex flex-col gap-4 p-4 sm:flex-row sm:items-center ${muted ? 'opacity-70' : ''}`}>
      <div className="flex items-center gap-4">
        <div className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-brand-50 text-center leading-tight text-brand-800">
          <div><p className="text-xl font-extrabold">{day}</p><p className="text-xs font-semibold uppercase">{mon}</p></div>
        </div>
        <Avatar name={appt.doctor.name} size="sm" />
        <div className="min-w-0">
          <h3 className="truncate text-base">{appt.doctor.name}</h3>
          <p className="text-xs text-slate-500">{appt.doctor.specialization}</p>
        </div>
      </div>

      <div className="flex-1 text-sm text-slate-600 sm:px-4">
        <p className="flex items-center gap-1.5 font-semibold text-ink"><Icon name="clock" className="h-4 w-4 text-brand-600" /> {formatWeekday(appt.date)}, {formatTime(appt.time)}</p>
        {appt.reason && <p className="mt-0.5 line-clamp-1">Reason: {appt.reason}</p>}
        <p className="mt-0.5 text-xs text-slate-400">Ref {appt.reference}</p>
      </div>

      <div className="flex items-center justify-between gap-3 sm:flex-col sm:items-end">
        <StatusBadge status={appt.status} />
        {isUpcoming(appt) && <button className="btn-outline btn-sm" onClick={() => onCancel(appt)}>Cancel</button>}
        {appt.status === 'completed' && (appt.rating ? <StarRating value={appt.rating} /> : <button className="btn-primary btn-sm" onClick={() => onRate(appt)}><Icon name="star" className="h-3.5 w-3.5" /> Rate visit</button>)}
      </div>
    </article>
  );
}
