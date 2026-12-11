import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import useDocumentTitle from '../hooks/useDocumentTitle.js';
import useForm from '../hooks/useForm.js';
import { todayStr } from '../utils/format.js';
import { compact, passwordStrength, rules } from '../utils/validators.js';
import Alert from '../components/Alert.jsx';
import Field from '../components/Field.jsx';

const STRENGTH = ['Too weak', 'Weak', 'Okay', 'Good', 'Strong'];
const STRENGTH_COLOR = ['bg-red-400', 'bg-red-400', 'bg-amber-400', 'bg-emerald-400', 'bg-emerald-500'];

export default function Register() {
  useDocumentTitle('Sign up');
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from;

  const form = useForm({
    initialValues: { name: '', email: '', phone: '', gender: 'female', dateOfBirth: '', address: '', password: '', confirmPassword: '' },
    validate: (v) =>
      compact({
        name: rules.name(v.name),
        email: rules.email(v.email),
        phone: rules.phone(v.phone),
        dateOfBirth: v.dateOfBirth && v.dateOfBirth > todayStr() ? 'Date of birth cannot be in the future' : '',
        password: rules.password(v.password),
        confirmPassword: !v.confirmPassword ? 'Please confirm your password' : v.password !== v.confirmPassword ? 'Passwords do not match' : '',
      }),
    onSubmit: async (v) => {
      const user = await register({ ...v, name: v.name.trim(), email: v.email.trim(), phone: v.phone.trim() });
      toast.success(`Account created. Welcome, ${user.name.split(' ')[0]}!`);
      navigate(from ? `${from.pathname}${from.search || ''}` : '/patient', { replace: true });
    },
  });

  const strength = passwordStrength(form.values.password);

  return (
    <div className="grid min-h-[calc(100vh-4rem)] place-items-center px-4 py-10">
      <form onSubmit={form.handleSubmit} noValidate className="card w-full max-w-2xl animate-fade-up p-6 sm:p-8">
        <h1 className="text-2xl">Create your account</h1>
        <p className="mt-1 text-sm text-slate-500">Patient registration. Doctors are added by the clinic admin.</p>
        <Alert className="mt-4">{form.formError}</Alert>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <Field label="Full name" required autoComplete="name" {...form.field('name')} />
          <Field label="Email" type="email" required autoComplete="email" {...form.field('email')} />
          <Field label="Phone" required inputMode="numeric" maxLength={10} placeholder="10 digit number" autoComplete="tel" {...form.field('phone')} />
          <Field as="select" label="Gender" {...form.field('gender')}>
            <option value="female">Female</option>
            <option value="male">Male</option>
            <option value="other">Other</option>
          </Field>
          <Field label="Date of birth" type="date" max={todayStr()} {...form.field('dateOfBirth')} />
          <Field label="Address" maxLength={255} autoComplete="street-address" {...form.field('address')} />
          <div>
            <Field label="Password" type="password" required autoComplete="new-password" {...form.field('password')} />
            {form.values.password && (
              <div className="mt-2" aria-live="polite">
                <div className="flex gap-1">{[0, 1, 2, 3].map((i) => <span key={i} className={`h-1.5 flex-1 rounded-full ${i < strength ? STRENGTH_COLOR[strength] : 'bg-slate-200'}`} />)}</div>
                <p className="mt-1 text-xs text-slate-500">Strength: {STRENGTH[strength]}</p>
              </div>
            )}
          </div>
          <Field label="Confirm password" type="password" required autoComplete="new-password" {...form.field('confirmPassword')} />
        </div>

        <button className="btn-primary mt-6 w-full" disabled={form.submitting}>{form.submitting ? 'Creating account...' : 'Sign up'}</button>
        <p className="mt-5 text-center text-sm text-slate-500">Already have an account? <Link to="/login" state={location.state} className="font-semibold text-brand-700 hover:underline">Log in</Link></p>
      </form>
    </div>
  );
}
