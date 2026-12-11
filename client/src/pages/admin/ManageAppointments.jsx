import { useState } from 'react';
import { adminApi, appointmentApi } from '../../api/index.js';
import { useToast } from '../../context/ToastContext.jsx';
import useDocumentTitle from '../../hooks/useDocumentTitle.js';
import useFetch from '../../hooks/useFetch.js';
import { formatDate, formatTime } from '../../utils/format.js';
import ConfirmDialog from '../../components/ConfirmDialog.jsx';
import ErrorState from '../../components/ErrorState.jsx';
import Field from '../../components/Field.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import Pagination from '../../components/Pagination.jsx';
import ResponsiveTable from '../../components/ResponsiveTable.jsx';
import StatusActions from '../../components/StatusActions.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';

export default function ManageAppointments() {
  useDocumentTitle('All appointments');
  const toast = useToast();
  const [filters, setFilters] = useState({ date: '', doctor: '', status: '' });
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState(null);
  const [toDelete, setToDelete] = useState(null);

  const doctors = useFetch(() => adminApi.doctors(), []);
  const { data, loading, error, reload } = useFetch(() => adminApi.appointments({ ...filters, page }), [filters.date, filters.doctor, filters.status, page]);

  const setFilter = (e) => { setFilters((f) => ({ ...f, [e.target.name]: e.target.value })); setPage(1); };

  const guard = async (id, fn, okMsg) => {
    setBusyId(id);
    try {
      await fn();
      toast.success(okMsg);
      reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const columns = [
    { key: 'ref', header: 'Ref', render: (a) => <span className="font-mono text-xs text-slate-500">{a.reference}</span> },
    { key: 'date', header: 'Date', render: (a) => <span className="font-medium">{formatDate(a.date)}</span> },
    { key: 'time', header: 'Time', render: (a) => formatTime(a.time) },
    { key: 'patient', header: 'Patient', render: (a) => <div className="text-left"><p>{a.patient.name}</p><p className="text-xs text-slate-400">{a.patient.phone}</p></div> },
    { key: 'doctor', header: 'Doctor', render: (a) => <div className="text-left"><p>{a.doctor.name}</p><p className="text-xs text-slate-400">{a.doctor.specialization}</p></div> },
    { key: 'status', header: 'Status', render: (a) => <StatusBadge status={a.status} /> },
    { key: 'actions', header: 'Action', render: (a) => <StatusActions appt={a} busy={busyId === a.id} onAction={(appt, s) => guard(appt.id, () => appointmentApi.setStatus(appt.id, s), `Appointment marked as ${s}.`)} onDelete={setToDelete} /> },
  ];

  return (
    <div className="container-x py-10">
      <PageHeader title="All appointments" subtitle={data ? `${data.meta.total} result(s).` : 'Every booking in the clinic.'} />

      <div className="card mb-4 grid gap-4 p-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto] lg:items-end">
        <Field label="Date" type="date" name="date" value={filters.date} onChange={setFilter} />
        <Field as="select" label="Doctor" name="doctor" value={filters.doctor} onChange={setFilter}>
          <option value="">All doctors</option>
          {doctors.data?.data.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </Field>
        <Field as="select" label="Status" name="status" value={filters.status} onChange={setFilter}>
          <option value="">Any status</option>
          {['pending', 'confirmed', 'completed', 'cancelled'].map((s) => <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>)}
        </Field>
        <button className="btn-outline" onClick={() => { setFilters({ date: '', doctor: '', status: '' }); setPage(1); }}>Reset</button>
      </div>

      <div className="card overflow-hidden">
        {error ? <ErrorState error={error} onRetry={reload} className="m-4" /> : (
          <>
            <ResponsiveTable columns={columns} rows={data?.data} loading={loading} emptyTitle="No appointments match" emptyText="Adjust the filters to see more." />
            <Pagination meta={data?.meta} onPage={setPage} />
          </>
        )}
      </div>

      <ConfirmDialog open={Boolean(toDelete)} title="Delete permanently?" message={toDelete && `Appointment ${toDelete.reference} for ${toDelete.patient.name} will be removed for good.`} confirmLabel="Delete" busy={busyId === toDelete?.id} onCancel={() => setToDelete(null)} onConfirm={async () => { await guard(toDelete.id, () => adminApi.deleteAppointment(toDelete.id), 'Appointment deleted.'); setToDelete(null); }} />
    </div>
  );
}
