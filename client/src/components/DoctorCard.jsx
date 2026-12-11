import { Link } from 'react-router-dom';
import Avatar from './Avatar.jsx';
import StarRating from './StarRating.jsx';
import Icon from './Icon.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { formatDays, formatMoney, formatTime } from '../utils/format.js';

export default function DoctorCard({ doctor }) {
  const { user } = useAuth();
  const canBook = !user || user.role === 'patient'; // admins and doctors do not book

  return (
    <article className="card flex flex-col p-5 transition hover:-translate-y-0.5 hover:shadow-pop">
      <div className="flex items-start gap-4">
        <Avatar name={doctor.name} src={doctor.photo} />
        <div className="min-w-0">
          <h3 className="truncate text-base">{doctor.name}</h3>
          <span className="mt-1 inline-block rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-700">{doctor.specialization?.name}</span>
          <div className="mt-1.5"><StarRating value={doctor.ratingAvg} count={doctor.ratingCount} /></div>
        </div>
      </div>
      <p className="mt-3 text-sm text-slate-600">{doctor.qualification || 'Qualified practitioner'} &middot; {doctor.experienceYears} yrs experience</p>
      {doctor.bio && <p className="mt-1.5 line-clamp-2 text-sm text-slate-500">{doctor.bio}</p>}
      <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-500">
        <Icon name="clock" className="h-4 w-4" /> {formatDays(doctor.workingDays)}, {formatTime(doctor.availableFrom)} - {formatTime(doctor.availableTo)}
      </p>
      <div className="mt-auto flex items-center justify-between pt-4">
        <p className="text-lg font-extrabold text-brand-800">{formatMoney(doctor.consultationFee)}<span className="text-xs font-medium text-slate-400"> / visit</span></p>
        {canBook && <Link to={`/book?doctor=${doctor.id}`} className="btn-primary btn-sm">Book now</Link>}
      </div>
    </article>
  );
}

export function DoctorCardSkeleton() {
  return (
    <div className="card animate-pulse p-5">
      <div className="flex gap-4"><div className="h-14 w-14 rounded-2xl bg-slate-200" /><div className="flex-1 space-y-2"><div className="h-4 w-2/3 rounded bg-slate-200" /><div className="h-3 w-1/2 rounded bg-slate-200" /></div></div>
      <div className="mt-4 h-3 w-full rounded bg-slate-200" />
      <div className="mt-2 h-3 w-4/5 rounded bg-slate-200" />
      <div className="mt-6 h-8 w-full rounded bg-slate-200" />
    </div>
  );
}
