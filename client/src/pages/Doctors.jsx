import { useState } from 'react';
import { catalogApi } from '../api/index.js';
import useDebounce from '../hooks/useDebounce.js';
import useDocumentTitle from '../hooks/useDocumentTitle.js';
import useFetch from '../hooks/useFetch.js';
import DoctorCard, { DoctorCardSkeleton } from '../components/DoctorCard.jsx';
import EmptyState from '../components/EmptyState.jsx';
import ErrorState from '../components/ErrorState.jsx';
import Field from '../components/Field.jsx';
import Icon from '../components/Icon.jsx';
import PageHeader from '../components/PageHeader.jsx';

export default function Doctors() {
  useDocumentTitle('Find doctors');
  const [q, setQ] = useState('');
  const [specialization, setSpecialization] = useState('');
  const [sort, setSort] = useState('name');
  const debouncedQ = useDebounce(q); // wait until the user stops typing before calling the API

  const specs = useFetch(() => catalogApi.specializations(), []);
  const { data, loading, error, reload } = useFetch(
    (signal) => catalogApi.doctors({ q: debouncedQ, specialization, sort }, signal),
    [debouncedQ, specialization, sort]
  );
  const doctors = data?.data ?? [];
  const filtered = Boolean(q || specialization);

  return (
    <div className="container-x py-10">
      <PageHeader title="Find a doctor" subtitle="Search by name or qualification, filter by specialty and book instantly." />

      <div className="card mb-6 grid gap-4 p-4 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_auto] lg:items-end">
        <div className="relative">
          <label htmlFor="q" className="label">Search</label>
          <Icon name="search" className="pointer-events-none absolute bottom-3 left-3 h-4 w-4 text-slate-400" />
          <input id="q" className="input pl-9" placeholder="Doctor name or qualification" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <Field as="select" name="specialization" label="Specialty" value={specialization} onChange={(e) => setSpecialization(e.target.value)}>
          <option value="">All specialties</option>
          {specs.data?.data.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </Field>
        <Field as="select" name="sort" label="Sort by" value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="name">Name (A-Z)</option>
          <option value="rating">Top rated</option>
          <option value="experience">Most experienced</option>
          <option value="fee">Lowest fee</option>
        </Field>
        {filtered && <button className="btn-ghost" onClick={() => { setQ(''); setSpecialization(''); }}>Clear</button>}
      </div>

      {error ? (
        <ErrorState error={error} onRetry={reload} />
      ) : loading && !doctors.length ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 6 }, (_, i) => <DoctorCardSkeleton key={i} />)}</div>
      ) : doctors.length ? (
        <>
          <p className="mb-3 text-sm text-slate-500" aria-live="polite">{doctors.length} doctor{doctors.length > 1 ? 's' : ''} found</p>
          <div className={`grid gap-5 transition sm:grid-cols-2 lg:grid-cols-3 ${loading ? 'opacity-60' : ''}`}>{doctors.map((d) => <DoctorCard key={d.id} doctor={d} />)}</div>
        </>
      ) : (
        <div className="card"><EmptyState icon="search" title="No doctors match your search">Try a different name or clear the filters.</EmptyState></div>
      )}
    </div>
  );
}
