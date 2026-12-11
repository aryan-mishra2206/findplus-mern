import { useState } from 'react';
import { adminApi, catalogApi } from '../../api/index.js';
import { useToast } from '../../context/ToastContext.jsx';
import useDocumentTitle from '../../hooks/useDocumentTitle.js';
import useFetch from '../../hooks/useFetch.js';
import { formatDays, formatMoney } from '../../utils/format.js';
import Avatar from '../../components/Avatar.jsx';
import ConfirmDialog from '../../components/ConfirmDialog.jsx';
import DoctorFormModal from '../../components/DoctorFormModal.jsx';
import ErrorState from '../../components/ErrorState.jsx';
import Icon from '../../components/Icon.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import ResponsiveTable from '../../components/ResponsiveTable.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';

export default function ManageDoctors() {
  useDocumentTitle('Manage doctors');
  const toast = useToast();
  const docs = useFetch(() => adminApi.doctors(), []);
  const specs = useFetch(() => catalogApi.specializations(), []);
  const [form, setForm] = useState({ open: false, doctor: null });
  const [toDelete, setToDelete] = useState(null);
  const [busy, setBusy] = useState(false);

  const run = async (fn, okMsg) => {
    setBusy(true);
    try {
      await fn();
      toast.success(okMsg);
      docs.reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const columns = [
    { key: 'name', header: 'Doctor', render: (d) => <div className="flex items-center gap-3 text-left"><Avatar name={d.name} src={d.photo} size="sm" /><div><p className="font-semibold">{d.name}</p><p className="text-xs text-slate-400">{d.email}</p></div></div> },
    { key: 'spec', header: 'Specialty', render: (d) => d.specialization?.name },
    { key: 'exp', header: 'Experience', render: (d) => `${d.experienceYears} yrs` },
    { key: 'fee', header: 'Fee', render: (d) => formatMoney(d.consultationFee) },
    { key: 'hours', header: 'Availability', render: (d) => <span className="text-xs">{formatDays(d.workingDays)}<br />{d.availableFrom} - {d.availableTo}</span> },
    { key: 'status', header: 'Status', render: (d) => <StatusBadge status={d.accountStatus} /> },
    {
      key: 'actions', header: 'Actions',
      render: (d) => (
        <div className="flex flex-wrap justify-end gap-1.5">
          <button className="btn-outline btn-sm" onClick={() => setForm({ open: true, doctor: d })} aria-label={`Edit ${d.name}`}><Icon name="pencil" className="h-3.5 w-3.5" /> Edit</button>
          <button className="btn-outline btn-sm" disabled={busy} onClick={() => run(() => adminApi.toggleDoctor(d.id), d.accountStatus === 'active' ? 'Doctor blocked.' : 'Doctor activated.')}>{d.accountStatus === 'active' ? 'Block' : 'Unblock'}</button>
          <button className="btn-danger btn-sm" onClick={() => setToDelete(d)} aria-label={`Delete ${d.name}`}><Icon name="trash" className="h-3.5 w-3.5" /></button>
        </div>
      ),
    },
  ];

  return (
    <div className="container-x py-10">
      <PageHeader title="Doctors" subtitle="Add, edit, block or remove doctors." actions={<button className="btn-primary" onClick={() => setForm({ open: true, doctor: null })} disabled={!specs.data}><Icon name="plus" className="h-4 w-4" /> Add doctor</button>} />
      <div className="card overflow-hidden">
        {docs.error ? <ErrorState error={docs.error} onRetry={docs.reload} className="m-4" /> : <ResponsiveTable columns={columns} rows={docs.data?.data} loading={docs.loading} emptyTitle="No doctors yet" emptyText="Add your first doctor to start taking bookings." />}
      </div>

      {form.open && <DoctorFormModal open doctor={form.doctor} specializations={specs.data?.data ?? []} onClose={() => setForm({ open: false, doctor: null })} onSaved={() => { setForm({ open: false, doctor: null }); docs.reload(); }} />}
      <ConfirmDialog open={Boolean(toDelete)} title="Remove this doctor?" message={toDelete && `${toDelete.name} and all of their appointments will be permanently deleted. This cannot be undone.`} confirmLabel="Delete doctor" busy={busy} onCancel={() => setToDelete(null)} onConfirm={async () => { await run(() => adminApi.deleteDoctor(toDelete.id), 'Doctor removed.'); setToDelete(null); }} />
    </div>
  );
}
