import { catalogApi } from '../api/index.js';
import useFetch from '../hooks/useFetch.js';
import { formatTime } from '../utils/format.js';
import Alert from './Alert.jsx';
import { Skeleton } from './Spinner.jsx';

const REASONS = {
  'day-off': 'The doctor is not available on this day. Please pick another date.',
  past: 'That date has already passed.',
  'too-far': 'Appointments can be booked up to 60 days ahead.',
  full: 'All slots are booked for this day. Try another date.',
  'invalid-date': 'Please choose a valid date.',
};

/** Loads the free 30-minute slots for a doctor + date and lets the patient pick one. */
export default function SlotPicker({ doctorId, date, value, onChange, error }) {
  const ready = Boolean(doctorId && date);
  const { data, loading, error: fetchError, reload } = useFetch((signal) => catalogApi.slots(doctorId, date, signal), [doctorId, date], { enabled: ready });

  let body;
  if (!ready) body = <p className="text-sm text-slate-500">Select a doctor and a date to see free time slots.</p>;
  else if (loading) body = <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">{Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className="h-10" />)}</div>;
  else if (fetchError) body = <Alert>{fetchError.message} <button type="button" className="font-semibold underline" onClick={reload}>Retry</button></Alert>;
  else if (!data?.slots.length) body = <Alert type="warning">{REASONS[data?.reason] || 'No slots available.'}</Alert>;
  else {
    body = (
      <div role="radiogroup" aria-label="Available time slots" className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
        {data.slots.map((t) => (
          <button
            key={t}
            type="button"
            role="radio"
            aria-checked={value === t}
            onClick={() => onChange(t)}
            className={`rounded-xl border px-2 py-2.5 text-sm font-semibold transition ${value === t ? 'border-brand-700 bg-brand-700 text-white shadow-sm' : 'border-slate-300 bg-white text-slate-700 hover:border-brand-500 hover:text-brand-700'}`}
          >
            {formatTime(t)}
          </button>
        ))}
      </div>
    );
  }

  return (
    <div>
      <span className="label">Available time slots <span className="text-coral-500">*</span></span>
      {body}
      {error && <p role="alert" className="mt-1.5 text-xs font-medium text-red-600">{error}</p>}
    </div>
  );
}
