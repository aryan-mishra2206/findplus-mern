import { useState } from 'react';
import { adminApi } from '../../api/index.js';
import { useToast } from '../../context/ToastContext.jsx';
import useDebounce from '../../hooks/useDebounce.js';
import useDocumentTitle from '../../hooks/useDocumentTitle.js';
import useFetch from '../../hooks/useFetch.js';
import { formatDate } from '../../utils/format.js';
import ErrorState from '../../components/ErrorState.jsx';
import Field from '../../components/Field.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import Pagination from '../../components/Pagination.jsx';
import ResponsiveTable from '../../components/ResponsiveTable.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';

export default function ManagePatients() {
  useDocumentTitle('Patients');
  const toast = useToast();
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState(false);
  const dq = useDebounce(q);
  const { data, loading, error, reload } = useFetch(() => adminApi.patients({ q: dq, page }), [dq, page]);

  const toggle = async (p) => {
    setBusy(true);
    try {
      const res = await adminApi.togglePatient(p.id);
      toast.success(res.message);
      reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const columns = [
    { key: 'name', header: 'Patient', render: (p) => <div className="text-left"><p className="font-semibold">{p.name}</p><p className="text-xs text-slate-400">{p.email}</p></div> },
    { key: 'phone', header: 'Phone', render: (p) => p.phone },
    { key: 'gender', header: 'Gender', render: (p) => <span className="capitalize">{p.gender || '-'}</span> },
    { key: 'appts', header: 'Appointments', render: (p) => p.appointments },
    { key: 'joined', header: 'Joined', render: (p) => formatDate(p.joined?.slice(0, 10)) },
    { key: 'status', header: 'Status', render: (p) => <StatusBadge status={p.status} /> },
    { key: 'actions', header: 'Action', render: (p) => <button className="btn-outline btn-sm" disabled={busy} onClick={() => toggle(p)}>{p.status === 'active' ? 'Block' : 'Unblock'}</button> },
  ];

  return (
    <div className="container-x py-10">
      <PageHeader title="Patients" subtitle={data ? `${data.meta.total} registered patient(s).` : 'Registered patients.'} />
      <div className="card mb-4 p-4"><Field label="Search" name="q" placeholder="Name or email" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} /></div>
      <div className="card overflow-hidden">
        {error ? <ErrorState error={error} onRetry={reload} className="m-4" /> : (
          <>
            <ResponsiveTable columns={columns} rows={data?.data} loading={loading} emptyTitle="No patients found" emptyText="Patients appear here after they sign up." />
            <Pagination meta={data?.meta} onPage={setPage} />
          </>
        )}
      </div>
    </div>
  );
}
