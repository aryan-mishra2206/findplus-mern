import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { appointmentApi, catalogApi } from '../../api/index.js';
import { useToast } from '../../context/ToastContext.jsx';
import useDocumentTitle from '../../hooks/useDocumentTitle.js';
import useFetch from '../../hooks/useFetch.js';
import useForm from '../../hooks/useForm.js';
import { addDaysStr, formatDays, formatMoney, formatTime, todayStr } from '../../utils/format.js';
import { compact } from '../../utils/validators.js';
import Alert from '../../components/Alert.jsx';
import Avatar from '../../components/Avatar.jsx';
import ErrorState from '../../components/ErrorState.jsx';
import Field from '../../components/Field.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import SlotPicker from '../../components/SlotPicker.jsx';
import Spinner from '../../components/Spinner.jsx';
import StarRating from '../../components/StarRating.jsx';

export default function BookAppointment() {
  useDocumentTitle('Book appointment');
  const toast = useToast();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [spec, setSpec] = useState('');
  const [slotsKey, setSlotsKey] = useState(0); // bump to reload the slot list after a conflict

  const specs = useFetch(() => catalogApi.specializations(), []);
  const docs = useFetch(() => catalogApi.doctors({ sort: 'name' }), []);
  const doctors = docs.data?.data ?? [];

  const form = useForm({
    initialValues: { doctorId: params.get('doctor') || '', date: '', time: '', reason: '' },
    validate: (v) =>
      compact({
        doctorId: v.doctorId ? '' : 'Please choose a doctor',
        date: !v.date ? 'Please choose a date' : v.date < todayStr() ? 'Date cannot be in the past' : v.date > addDaysStr(todayStr(), 60) ? 'You can book up to 60 days ahead' : '',
        time: v.time ? '' : 'Please pick a time slot',
        reason: v.reason.length > 255 ? 'Reason is too long (max 255 characters)' : '',
      }),
    onSubmit: async (v) => {
      try {
        const res = await appointmentApi.book(v);
        toast.success(`Appointment booked for ${v.date} at ${formatTime(v.time)}. Ref ${res.data.reference}`);
        navigate('/patient');
      } catch (err) {
        if (err.status === 409) { form.setValue('time', ''); setSlotsKey((k) => k + 1); } // slot was taken: refresh the list
        throw err;
      }
    },
  });

  const { doctorId, date } = form.values;
  const doctor = doctors.find((d) => d.id === doctorId);
  const visibleDoctors = spec ? doctors.filter((d) => d.specialization?.id === spec) : doctors;

  // When arriving with ?doctor=ID, preselect that doctor's specialty
  useEffect(() => {
    if (doctor && !spec && params.get('doctor')) setSpec(doctor.specialization?.id || '');
  }, [doctor]); // eslint-disable-line react-hooks/exhaustive-deps

  const onDoctor = (e) => { form.setValue('doctorId', e.target.value); form.setValue('time', ''); };
  const onDate = (e) => { form.setValue('date', e.target.value); form.setValue('time', ''); };

  if (docs.loading && !docs.data) return <Spinner label="Loading doctors..." className="min-h-[50vh]" />;
  if (docs.error) return <div className="container-x py-10"><ErrorState error={docs.error} onRetry={docs.reload} /></div>;

  return (
    <div className="container-x py-10">
      <PageHeader title="Book an appointment" subtitle="Choose a specialty, doctor, date and an available time." actions={<Link to="/patient" className="btn-outline">My appointments</Link>} />

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <form onSubmit={form.handleSubmit} noValidate className="card space-y-5 p-5 sm:p-6">
          <Alert>{form.formError}</Alert>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field as="select" name="spec" label="Specialty / problem" value={spec} onChange={(e) => { setSpec(e.target.value); form.setValue('doctorId', ''); form.setValue('time', ''); }}>
              <option value="">All specialties</option>
              {specs.data?.data.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </Field>
            <Field as="select" label="Doctor" required {...form.field('doctorId')} onChange={onDoctor}>
              <option value="">Select a doctor</option>
              {visibleDoctors.map((d) => <option key={d.id} value={d.id}>{d.name} ({formatMoney(d.consultationFee)})</option>)}
            </Field>
            <Field label="Date" type="date" required min={todayStr()} max={addDaysStr(todayStr(), 60)} {...form.field('date')} onChange={onDate} />
            <Field label="Reason (optional)" maxLength={255} placeholder="e.g. cough for 5 days" {...form.field('reason')} />
          </div>

          <SlotPicker key={slotsKey} doctorId={doctorId} date={date} value={form.values.time} onChange={(t) => form.setValue('time', t)} error={form.field('time').error} />

          <button className="btn-primary w-full sm:w-auto" disabled={form.submitting}>{form.submitting ? 'Booking...' : 'Confirm appointment'}</button>
        </form>

        {/* Conditional panel: doctor summary appears once a doctor is chosen */}
        <aside aria-live="polite">
          {doctor ? (
            <div className="card sticky top-24 p-5">
              <div className="flex items-center gap-3">
                <Avatar name={doctor.name} src={doctor.photo} />
                <div><h2 className="text-base">{doctor.name}</h2><p className="text-xs text-slate-500">{doctor.specialization?.name}</p><StarRating value={doctor.ratingAvg} count={doctor.ratingCount} /></div>
              </div>
              <dl className="mt-4 space-y-2 text-sm">
                <div className="flex justify-between"><dt className="text-slate-500">Qualification</dt><dd className="text-right font-medium">{doctor.qualification || '-'}</dd></div>
                <div className="flex justify-between"><dt className="text-slate-500">Experience</dt><dd className="font-medium">{doctor.experienceYears} years</dd></div>
                <div className="flex justify-between"><dt className="text-slate-500">Works</dt><dd className="text-right font-medium">{formatDays(doctor.workingDays)}</dd></div>
                <div className="flex justify-between"><dt className="text-slate-500">Hours</dt><dd className="font-medium">{formatTime(doctor.availableFrom)} - {formatTime(doctor.availableTo)}</dd></div>
                <div className="flex justify-between border-t border-slate-100 pt-2"><dt className="text-slate-500">Consultation fee</dt><dd className="text-lg font-extrabold text-brand-800">{formatMoney(doctor.consultationFee)}</dd></div>
              </dl>
              {doctor.bio && <p className="mt-3 text-sm text-slate-500">{doctor.bio}</p>}
            </div>
          ) : (
            <div className="card p-5 text-sm text-slate-500">Pick a doctor to see their details, working days and fee here.</div>
          )}
        </aside>
      </div>
    </div>
  );
}
