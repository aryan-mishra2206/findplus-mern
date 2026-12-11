import { useState } from 'react';
import { appointmentApi, doctorApi } from '../../api/index.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import useDebounce from '../../hooks/useDebounce.js';
import useDocumentTitle from '../../hooks/useDocumentTitle.js';
import useFetch from '../../hooks/useFetch.js';
import useForm from '../../hooks/useForm.js';
import { DAY_NAMES, formatDate, formatTime, todayStr } from '../../utils/format.js';
import Alert from '../../components/Alert.jsx';
import ConfirmDialog from '../../components/ConfirmDialog.jsx';
import ErrorState from '../../components/ErrorState.jsx';
import Field from '../../components/Field.jsx';
import Modal from '../../components/Modal.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import Pagination from '../../components/Pagination.jsx';
import ResponsiveTable from '../../components/ResponsiveTable.jsx';
import StatCard from '../../components/StatCard.jsx';
import StatusActions from '../../components/StatusActions.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import Icon from '../../components/Icon.jsx';

function AvailabilityModal({ profile, onClose, onSaved }) {
  const toast = useToast();
  const form = useForm({
    initialValues: { bio: profile.bio || '', availableFrom: profile.availableFrom, availableTo: profile.availableTo, workingDays: profile.workingDays },
    validate: (v) => ({
      ...(v.availableFrom >= v.availableTo ? { availableTo: 'End time must be after start time' } : {}),
      ...(v.workingDays.length ? {} : { workingDays: 'Choose at least one working day' }),
    }),
    onSubmit: async (v) => {
      await doctorApi.updateProfile(v);
      toast.success('Availability updated. Patients will see the new times.');
      onSaved();
    },
  });
  const toggle = (d) => form.setValue('workingDays', form.values.workingDays.includes(d) ? form.values.workingDays.filter((x) => x !== d) : [...form.values.workingDays, d].sort());

  return (
    <Modal open title="My availability" onClose={onClose}>
      <form onSubmit={form.handleSubmit} noValidate className="space-y-4">
        <Alert>{form.formError}</Alert>
        <div className="grid grid-cols-2 gap-4">
          <Field label="From" type="time" {...form.field('availableFrom')} />
          <Field label="Until" type="time" {...form.field('availableTo')} />
        </div>
        <fieldset>
          <legend className="label">Working days</legend>
          <div className="flex flex-wrap gap-2">
            {DAY_NAMES.map((n, d) => (
              <button key={n} type="button" aria-pressed={form.values.workingDays.includes(d)} onClick={() => toggle(d)} className={`rounded-lg border px-3 py-1.5 text-sm font-semibold ${form.values.workingDays.includes(d) ? 'border-brand-700 bg-brand-700 text-white' : 'border-slate-300 text-slate-600'}`}>{n}</button>
            ))}
          </div>
          {form.errors.workingDays && <p role="alert" className="mt-1.5 text-xs font-medium text-red-600">{form.errors.workingDays}</p>}
        </fieldset>
        <Field as="textarea" label="Short bio" maxLength={500} {...form.field('bio')} />
        <div className="flex justify-end gap-2"><button type="button" className="btn-outline" onClick={onClose}>Cancel</button><button className="btn-primary" disabled={form.submitting}>{form.submitting ? 'Saving...' : 'Save'}</button></div>
      </form>
    </Modal>
  );
}

export default function DoctorDashboard() {
  useDocumentTitle('Doctor dashboard');
  const { user } = useAuth();
  const toast = useToast();
  const [date, setDate] = useState(todayStr());
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState(null);
  const [toCancel, setToCancel] = useState(null);
  const [editing, setEditing] = useState(false);
  const dq = useDebounce(q);

  const stats = useFetch(() => doctorApi.stats(), []);
  const profile = useFetch(() => doctorApi.profile(), []);
  const list = useFetch(() => doctorApi.appointments({ date, status, q: dq, page }), [date, status, dq, page]);
  const rows = list.data?.data ?? [];

  const setFilter = (setter) => (e) => { setter(e.target.value); setPage(1); };

  const act = async (appt, next) => {
    if (next === 'cancelled' && !toCancel) return setToCancel(appt); // ask before cancelling
    setBusyId(appt.id);
    try {
      await appointmentApi.setStatus(appt.id, next);
      toast.success(`Appointment marked as ${next}.`);
      setToCancel(null);
      list.reload();
      stats.reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const columns = [
    { key: 'date', header: 'Date', render: (r) => <span className="font-medium">{formatDate(r.date)}</span> },
    { key: 'time', header: 'Time', render: (r) => formatTime(r.time) },
    { key: 'patient', header: 'Patient', render: (r) => <>{r.patient.name} <small className="text-slate-400 capitalize">({r.patient.gender})</small></> },
    { key: 'phone', header: 'Phone', render: (r) => r.patient.phone },
    { key: 'reason', header: 'Reason', render: (r) => r.reason || '-' },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    { key: 'actions', header: 'Action', render: (r) => <StatusActions appt={r} busy={busyId === r.id} onAction={act} /> },
  ];

  return (
    <div className="container-x py-10">
      <PageHeader title={user.name} subtitle="Your appointment schedule." actions={<button className="btn-outline" onClick={() => setEditing(true)} disabled={!profile.data}><Icon name="clock" className="h-4 w-4" /> My availability</button>} />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Today" value={stats.data?.data.today} icon="calendar" />
        <StatCard label="Pending" value={stats.data?.data.pending} icon="clock" tone="amber" />
        <StatCard label="Upcoming" value={stats.data?.data.upcoming} icon="activity" />
        <StatCard label="Completed" value={stats.data?.data.completed} icon="check" tone="emerald" />
      </div>

      <div className="card mt-6 grid gap-4 p-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto] lg:items-end">
        <Field label="Date" type="date" name="date" value={date} onChange={setFilter(setDate)} />
        <Field as="select" label="Status" name="status" value={status} onChange={setFilter(setStatus)}>
          <option value="">Any status</option>
          {['pending', 'confirmed', 'completed', 'cancelled'].map((s) => <option key={s} value={s} className="capitalize">{s}</option>)}
        </Field>
        <Field label="Patient name" name="q" placeholder="Search patient" value={q} onChange={setFilter(setQ)} />
        <div className="flex gap-2">
          <button className="btn-outline" onClick={() => { setDate(todayStr()); setPage(1); }}>Today</button>
          <button className="btn-outline" onClick={() => { setDate(''); setPage(1); }}>All dates</button>
        </div>
      </div>

      <div className="card mt-4 overflow-hidden">
        {list.error ? (
          <ErrorState error={list.error} onRetry={list.reload} className="m-4" />
        ) : (
          <>
            <ResponsiveTable columns={columns} rows={rows} loading={list.loading} emptyTitle="No appointments found" emptyText="Try another date or clear the filters." />
            <Pagination meta={list.data?.meta} onPage={setPage} />
          </>
        )}
      </div>

      <ConfirmDialog open={Boolean(toCancel)} title="Cancel this appointment?" message={toCancel && `${toCancel.patient.name} on ${formatDate(toCancel.date)} at ${formatTime(toCancel.time)} will be cancelled and the slot released.`} confirmLabel="Yes, cancel" busy={busyId === toCancel?.id} onConfirm={() => act(toCancel, 'cancelled')} onCancel={() => setToCancel(null)} />
      {editing && profile.data && <AvailabilityModal profile={profile.data.data} onClose={() => setEditing(false)} onSaved={() => { setEditing(false); profile.reload(); }} />}
    </div>
  );
}
