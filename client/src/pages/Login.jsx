import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { homePathFor, useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import useDocumentTitle from '../hooks/useDocumentTitle.js';
import useForm from '../hooks/useForm.js';
import { compact, rules } from '../utils/validators.js';
import Alert from '../components/Alert.jsx';
import Field from '../components/Field.jsx';
import Icon from '../components/Icon.jsx';

export default function Login() {
  useDocumentTitle('Login');
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [show, setShow] = useState(false);
  const from = location.state?.from; // where the user was heading before being asked to log in

  const form = useForm({
    initialValues: { email: '', password: '' },
    validate: (v) => compact({ email: rules.email(v.email), password: v.password ? '' : 'Password is required' }),
    onSubmit: async (v) => {
      const user = await login({ email: v.email.trim(), password: v.password });
      toast.success(`Welcome back, ${user.name.split(' ')[0]}!`);
      const target = from ? `${from.pathname}${from.search || ''}` : homePathFor(user.role);
      navigate(target, { replace: true });
    },
  });

  return (
    <div className="grid min-h-[calc(100vh-4rem)] place-items-center px-4 py-10">
      <form onSubmit={form.handleSubmit} noValidate className="card w-full max-w-md animate-fade-up p-6 sm:p-8">
        <h1 className="text-2xl">Welcome back</h1>
        <p className="mt-1 text-sm text-slate-500">Log in to manage your appointments.</p>
        {from && <Alert type="info" className="mt-4">Please log in to continue.</Alert>}
        <Alert className="mt-4">{form.formError}</Alert>

        <div className="mt-5 space-y-4">
          <Field label="Email" type="email" autoComplete="email" autoFocus placeholder="you@example.com" {...form.field('email')} />
          <div className="relative">
            <Field label="Password" type={show ? 'text' : 'password'} autoComplete="current-password" {...form.field('password')} />
            <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'} className="absolute right-3 top-[34px] text-slate-400 hover:text-slate-700">
              <Icon name={show ? 'eyeOff' : 'eye'} className="h-5 w-5" />
            </button>
          </div>
        </div>

        <button className="btn-primary mt-6 w-full" disabled={form.submitting}>{form.submitting ? 'Logging in...' : 'Log in'}</button>
        <p className="mt-5 text-center text-sm text-slate-500">New here? <Link to="/register" state={location.state} className="font-semibold text-brand-700 hover:underline">Create an account</Link></p>
      </form>
    </div>
  );
}
