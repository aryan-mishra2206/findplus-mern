import { adminApi } from '../api/index.js';
import { useToast } from '../context/ToastContext.jsx';
import useForm from '../hooks/useForm.js';
import { DAY_NAMES } from '../utils/format.js';
import { compact, rules } from '../utils/validators.js';
import Alert from './Alert.jsx';
import Field from './Field.jsx';
import Modal from './Modal.jsx';

const blank = {
  name: '', email: '', phone: '', password: '', specialization: '', qualification: '', experienceYears: '0',
  consultationFee: '500', photo: '', bio: '', availableFrom: '09:00', availableTo: '17:00', workingDays: [1, 2, 3, 4, 5, 6],
};

/** Admin form to add a new doctor or edit an existing one (doctor = null -> create). */
export default function DoctorFormModal({ open, doctor, specializations, onClose, onSaved }) {
  const toast = useToast();
  const editing = Boolean(doctor);

  const initial = editing
    ? {
        ...blank, name: doctor.name, phone: doctor.phone || '', specialization: doctor.specialization?.id || '',
        qualification: doctor.qualification, experienceYears: String(doctor.experienceYears),
        consultationFee: String(doctor.consultationFee), photo: doctor.photo || '', bio: doctor.bio || '',
        availableFrom: doctor.availableFrom, availableTo: doctor.availableTo, workingDays: doctor.workingDays,
      }
    : blank;

  const validate = (v) =>
    compact({
      name: rules.name(v.name),
      email: editing ? '' : rules.email(v.email),
      phone: rules.phone(v.phone),
      password: editing ? '' : rules.password(v.password),
      specialization: v.specialization ? '' : 'Choose a specialization',
      experienceYears: v.experienceYears === '' || Number(v.experienceYears) < 0 || Number(v.experienceYears) > 70 ? 'Enter 0 to 70 years' : '',
      consultationFee: v.consultationFee === '' || Number(v.consultationFee) < 0 ? 'Enter a valid fee' : '',
      photo: v.photo && !/^https?:\/\/.+/i.test(v.photo) ? 'Enter a valid image URL (https://...)' : '',
      availableTo: v.availableFrom >= v.availableTo ? 'End time must be after start time' : '',
      workingDays: v.workingDays.length ? '' : 'Choose at least one working day',
    });

  const form = useForm({
    initialValues: initial,
    validate,
    onSubmit: async (v) => {
      const payload = { ...v, experienceYears: Number(v.experienceYears), consultationFee: Number(v.consultationFee) };
      if (editing) {
        delete payload.email;
        delete payload.password;
        await adminApi.updateDoctor(doctor.id, payload);
        toast.success('Doctor updated.');
      } else {
        await adminApi.createDoctor(payload);
        toast.success('Doctor added. They can log in with the email and password you set.');
      }
      onSaved();
    },
  });

  const toggleDay = (d) => {
    const days = form.values.workingDays;
    form.setValue('workingDays', days.includes(d) ? days.filter((x) => x !== d) : [...days, d].sort());
  };

  return (
    <Modal open={open} wide title={editing ? 'Edit doctor' : 'Add a doctor'} onClose={onClose}>
      <form onSubmit={form.handleSubmit} noValidate className="space-y-4">
        <Alert>{form.formError}</Alert>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name" required placeholder="Dr. Anita Desai" {...form.field('name')} />
          <Field label="Phone" required inputMode="numeric" maxLength={10} placeholder="10 digit number" {...form.field('phone')} />
          {!editing && <Field label="Login email" type="email" required {...form.field('email')} />}
          {!editing && <Field label="Temporary password" type="password" required autoComplete="new-password" hint="8+ characters with letters and numbers" {...form.field('password')} />}
          <Field as="select" label="Specialization" required {...form.field('specialization')}>
            <option value="">Select...</option>
            {specializations.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </Field>
          <Field label="Qualification" placeholder="MBBS, MD" {...form.field('qualification')} />
          <Field label="Experience (years)" type="number" min="0" max="70" {...form.field('experienceYears')} />
          <Field label="Consultation fee (INR)" type="number" min="0" {...form.field('consultationFee')} />
          <Field label="Available from" type="time" {...form.field('availableFrom')} />
          <Field label="Available until" type="time" {...form.field('availableTo')} />
        </div>
        <fieldset>
          <legend className="label">Working days</legend>
          <div className="flex flex-wrap gap-2">
            {DAY_NAMES.map((n, d) => (
              <button key={n} type="button" aria-pressed={form.values.workingDays.includes(d)} onClick={() => toggleDay(d)} className={`rounded-lg border px-3 py-1.5 text-sm font-semibold transition ${form.values.workingDays.includes(d) ? 'border-brand-700 bg-brand-700 text-white' : 'border-slate-300 text-slate-600 hover:border-brand-500'}`}>
                {n}
              </button>
            ))}
          </div>
          {form.errors.workingDays && <p role="alert" className="mt-1.5 text-xs font-medium text-red-600">{form.errors.workingDays}</p>}
        </fieldset>
        <Field label="Photo URL (optional)" type="url" placeholder="https://..." hint="Leave empty to show initials." {...form.field('photo')} />
        <Field as="textarea" label="Short bio" maxLength={500} {...form.field('bio')} />
        <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
          <button type="button" className="btn-outline" onClick={onClose}>Cancel</button>
          <button className="btn-primary" disabled={form.submitting}>{form.submitting ? 'Saving...' : editing ? 'Save changes' : 'Add doctor'}</button>
        </div>
      </form>
    </Modal>
  );
}
