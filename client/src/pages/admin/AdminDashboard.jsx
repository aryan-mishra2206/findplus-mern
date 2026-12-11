import { Link } from 'react-router-dom';
import { adminApi } from '../../api/index.js';
import useDocumentTitle from '../../hooks/useDocumentTitle.js';
import useFetch from '../../hooks/useFetch.js';
import { formatWeekday } from '../../utils/format.js';
import ErrorState from '../../components/ErrorState.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import Spinner from '../../components/Spinner.jsx';
import StatCard from '../../components/StatCard.jsx';

const STATUS_BAR = { pending: 'bg-amber-400', confirmed: 'bg-sky-500', completed: 'bg-emerald-500', cancelled: 'bg-slate-300' };

/** Horizontal bar list built with plain Tailwind (no chart library needed). */
function Bars({ items, color = 'bg-brand-600' }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <ul className="space-y-3">
      {items.map((i) => (
        <li key={i.label}>
          <div className="mb-1 flex justify-between text-sm"><span className="font-medium capitalize">{i.label}</span><span className="font-bold">{i.value}</span></div>
          <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
            <div className={`h-full rounded-full transition-all duration-700 ${i.color || color}`} style={{ width: `${(i.value / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

export default function AdminDashboard() {
  useDocumentTitle('Admin dashboard');
  const { data, loading, error, reload } = useFetch(() => adminApi.stats(), []);
  const s = data?.data;

  return (
    <div className="container-x py-10">
      <PageHeader title="Admin dashboard" subtitle="Clinic overview at a glance." actions={<><Link to="/admin/doctors" className="btn-outline">Manage doctors</Link><Link to="/admin/appointments" className="btn-primary">All appointments</Link></>} />

      {loading && !s ? <Spinner label="Loading statistics..." /> : error ? <ErrorState error={error} onRetry={reload} /> : (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard label="Doctors" value={s.doctors} icon="user" />
            <StatCard label="Patients" value={s.patients} icon="users" tone="emerald" />
            <StatCard label="Appointments" value={s.total} icon="calendar" tone="amber" />
            <StatCard label="Today" value={s.today} icon="activity" tone="coral" />
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-3">
            <section className="card p-5" aria-labelledby="st-title">
              <h2 id="st-title" className="mb-4 text-base">Appointments by status</h2>
              <Bars items={Object.entries(s.byStatus).map(([label, value]) => ({ label, value, color: STATUS_BAR[label] }))} />
            </section>
            <section className="card p-5" aria-labelledby="sp-title">
              <h2 id="sp-title" className="mb-4 text-base">Busiest departments</h2>
              {s.bySpecialization.length ? <Bars items={s.bySpecialization.map((x) => ({ label: x.name, value: x.count }))} /> : <p className="text-sm text-slate-500">No bookings yet.</p>}
            </section>
            <section className="card p-5" aria-labelledby="wk-title">
              <h2 id="wk-title" className="mb-4 text-base">Next 7 days</h2>
              <Bars color="bg-coral-400" items={s.next7Days.map((d) => ({ label: formatWeekday(d.date), value: d.count }))} />
            </section>
          </div>
        </>
      )}
    </div>
  );
}
