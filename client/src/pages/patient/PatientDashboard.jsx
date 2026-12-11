import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { appointmentApi } from '../../api/index.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import useDocumentTitle from '../../hooks/useDocumentTitle.js';
import useFetch from '../../hooks/useFetch.js';
import { formatTime, formatWeekday, isUpcoming } from '../../utils/format.js';
import AppointmentCard from '../../components/AppointmentCard.jsx';
import ConfirmDialog from '../../components/ConfirmDialog.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import ErrorState from '../../components/ErrorState.jsx';
import Icon from '../../components/Icon.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import ReviewModal from '../../components/ReviewModal.jsx';
import Spinner from '../../components/Spinner.jsx';
import StatCard from '../../components/StatCard.jsx';

const TABS = [['all', 'All'], ['upcoming', 'Upcoming'], ['past', 'Past']];

export default function PatientDashboard() {
  useDocumentTitle('My appointments');
  const { user } = useAuth();
  const toast = useToast();
  const { data, loading, error, reload } = useFetch(() => appointmentApi.mine(), []);
  const [tab, setTab] = useState('all');
  const [toCancel, setToCancel] = useState(null);
  const [toRate, setToRate] = useState(null);
  const [busy, setBusy] = useState(false);

  const all = data?.data ?? [];
  const upcoming = useMemo(() => all.filter(isUpcoming).sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`)), [all]);
  const shown = useMemo(() => (tab === 'upcoming' ? upcoming : tab === 'past' ? all.filter((a) => !isUpcoming(a)) : all), [tab, all, upcoming]);
  const next = upcoming[0];

  const confirmCancel = async () => {
    setBusy(true);
    try {
      await appointmentApi.setStatus(toCancel.id, 'cancelled');
      toast.success('Appointment cancelled.');
      setToCancel(null);
      reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="container-x py-10">
      <PageHeader
        title={`Hello, ${user.name.split(' ')[0]}`}
        subtitle="Your appointments in one place."
        actions={<Link to="/book" className="btn-primary"><Icon name="plus" className="h-4 w-4" /> Book appointment</Link>}
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Upcoming" value={upcoming.length} icon="calendar" />
        <StatCard label="Completed" value={all.filter((a) => a.status === 'completed').length} icon="check" tone="emerald" />
        <StatCard label="Total booked" value={all.length} icon="activity" tone="amber" />
      </div>

      {next && (
        <div className="mt-6 flex flex-wrap items-center gap-3 rounded-2xl bg-gradient-to-r from-brand-800 to-brand-600 p-5 text-white">
          <Icon name="calendar" className="h-8 w-8 text-brand-100" />
          <div className="flex-1">
            <p className="text-xs font-semibold uppercase tracking-wide text-brand-100">Your next visit</p>
            <p className="text-lg font-bold">{next.doctor.name} &middot; {formatWeekday(next.date)} at {formatTime(next.time)}</p>
          </div>
          <span className="rounded-lg bg-white/15 px-3 py-1.5 text-sm font-semibold">Ref {next.reference}</span>
        </div>
      )}

      <div className="mb-4 mt-8 flex gap-2" role="tablist" aria-label="Filter appointments">
        {TABS.map(([key, label]) => (
          <button key={key} role="tab" aria-selected={tab === key} onClick={() => setTab(key)} className={`rounded-full px-4 py-1.5 text-sm font-semibold transition ${tab === key ? 'bg-brand-700 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:ring-brand-400'}`}>
            {label}
          </button>
        ))}
      </div>

      {loading && !data ? (
        <Spinner label="Loading your appointments..." />
      ) : error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : shown.length ? (
        <div className="space-y-3">{shown.map((a) => <AppointmentCard key={a.id} appt={a} onCancel={setToCancel} onRate={setToRate} />)}</div>
      ) : (
        <div className="card">
          <EmptyState icon="calendar" title={tab === 'all' ? 'No appointments yet' : `No ${tab} appointments`} action={<Link to="/book" className="btn-primary">Book your first appointment</Link>}>
            Find a specialist and pick a time that works for you.
          </EmptyState>
        </div>
      )}

      <ConfirmDialog open={Boolean(toCancel)} title="Cancel this appointment?" message={toCancel && `Your visit with ${toCancel.doctor.name} on ${formatWeekday(toCancel.date)} at ${formatTime(toCancel.time)} will be cancelled and the slot released.`} confirmLabel="Yes, cancel it" busy={busy} onConfirm={confirmCancel} onCancel={() => setToCancel(null)} />
      {toRate && <ReviewModal appointment={toRate} onClose={() => setToRate(null)} onSaved={() => { setToRate(null); reload(); }} />}
    </div>
  );
}
