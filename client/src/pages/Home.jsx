import { Link } from 'react-router-dom';
import { catalogApi } from '../api/index.js';
import { useAuth, homePathFor } from '../context/AuthContext.jsx';
import useFetch from '../hooks/useFetch.js';
import useDocumentTitle from '../hooks/useDocumentTitle.js';
import DoctorCard, { DoctorCardSkeleton } from '../components/DoctorCard.jsx';
import ErrorState from '../components/ErrorState.jsx';
import Icon from '../components/Icon.jsx';
import SymptomChecker from '../components/SymptomChecker.jsx';

const SERVICES = [
  { icon: 'activity', title: 'Chest & Respiratory', text: 'Asthma, cough and breathing care.' },
  { icon: 'sparkles', title: 'Laboratory & Science', text: 'Reliable tests and quick reports.' },
  { icon: 'users', title: 'Physiotherapy', text: 'Recover movement, relieve pain.' },
  { icon: 'shield', title: 'Nutrition', text: 'Personal diet plans that work.' },
];

const STEPS = [
  { icon: 'search', title: 'Find', text: 'Search by specialty or describe your symptoms.' },
  { icon: 'calendar', title: 'Choose a slot', text: 'See live free times and pick what suits you.' },
  { icon: 'check', title: 'Visit', text: 'Get a confirmation and walk in without waiting.' },
];

const BLOGS = [
  { tag: 'Heart', title: 'Everyday habits for a healthy heart', text: 'Small changes in food, sleep and movement that protect your heart for years.' },
  { tag: 'Seasonal', title: 'How to stay safe during viral season', text: 'Simple hygiene and rest habits that lower your risk of catching a viral fever.' },
  { tag: 'Nutrition', title: 'Eating well: a simple nutrition guide', text: 'Build balanced plates without counting every calorie.' },
];

export default function Home() {
  useDocumentTitle('');
  const { user } = useAuth();
  const { data, loading, error, reload } = useFetch(() => catalogApi.doctors({ sort: 'rating' }), []);
  const doctors = data?.data.slice(0, 6) ?? [];

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-brand-800 via-brand-700 to-brand-600 text-white">
        <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-white/5" />
        <div className="pointer-events-none absolute -bottom-32 left-1/3 h-72 w-72 rounded-full bg-coral-400/10" />
        <div className="container-x relative grid items-center gap-10 py-12 lg:grid-cols-2 lg:py-20">
          <div className="animate-fade-up">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-brand-100 ring-1 ring-white/20">
              <Icon name="clock" className="h-3.5 w-3.5" /> Trusted care, less waiting
            </span>
            <h1 className="mt-5 text-4xl leading-tight sm:text-5xl">Find the right doctor. <span className="text-coral-400">Book in a minute.</span></h1>
            <p className="mt-4 max-w-lg text-base text-brand-100 sm:text-lg">Compare specialists, see live free time slots and confirm your appointment online, with no phone calls and no queues.</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to="/book" className="btn bg-white text-brand-800 hover:bg-brand-50">Book an appointment</Link>
              <Link to="/doctors" className="btn border border-white/40 text-white hover:bg-white/10">Browse doctors</Link>
            </div>
            <dl className="mt-9 grid max-w-md grid-cols-3 gap-4 text-center">
              {[['7+', 'Departments'], ['30 min', 'Live slots'], ['24/7', 'Online booking']].map(([n, l]) => (
                <div key={l} className="rounded-xl bg-white/10 px-2 py-3 ring-1 ring-white/15"><dt className="text-lg font-extrabold">{n}</dt><dd className="text-xs text-brand-100">{l}</dd></div>
              ))}
            </dl>
          </div>
          <div className="animate-fade-up text-ink [animation-delay:120ms]"><SymptomChecker /></div>
        </div>
      </section>

      {/* Services */}
      <section id="services" className="container-x py-14">
        <h2 className="text-center text-2xl sm:text-3xl">Our services</h2>
        <p className="mx-auto mt-2 max-w-xl text-center text-slate-500">Specialised departments, one simple booking system.</p>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {SERVICES.map((s) => (
            <div key={s.title} className="card p-5 transition hover:-translate-y-0.5 hover:shadow-pop">
              <span className="grid h-12 w-12 place-items-center rounded-xl bg-brand-50 text-brand-700"><Icon name={s.icon} className="h-6 w-6" /></span>
              <h3 className="mt-4 text-base">{s.title}</h3>
              <p className="mt-1 text-sm text-slate-500">{s.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Doctors */}
      <section id="doctors" className="bg-white py-14">
        <div className="container-x">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-2xl sm:text-3xl">Top rated doctors</h2>
              <p className="mt-1 text-slate-500">Experienced specialists, available for online booking.</p>
            </div>
            <Link to="/doctors" className="btn-outline btn-sm">View all doctors</Link>
          </div>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {loading && Array.from({ length: 3 }, (_, i) => <DoctorCardSkeleton key={i} />)}
            {!loading && !error && doctors.map((d) => <DoctorCard key={d.id} doctor={d} />)}
          </div>
          {error && <ErrorState error={error} onRetry={reload} />}
          {!loading && !error && !doctors.length && <p className="mt-6 text-center text-slate-500">No doctors have been added yet.</p>}
        </div>
      </section>

      {/* How it works */}
      <section className="container-x py-14">
        <h2 className="text-center text-2xl sm:text-3xl">How it works</h2>
        <ol className="mt-8 grid gap-5 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s.title} className="card relative p-6">
              <span className="absolute right-5 top-4 text-5xl font-extrabold text-brand-50">{i + 1}</span>
              <span className="relative grid h-12 w-12 place-items-center rounded-xl bg-brand-700 text-white"><Icon name={s.icon} className="h-6 w-6" /></span>
              <h3 className="relative mt-4 text-lg">{s.title}</h3>
              <p className="relative mt-1 text-sm text-slate-500">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Blog */}
      <section id="blog" className="bg-white py-14">
        <div className="container-x">
          <h2 className="text-2xl sm:text-3xl">Health blog</h2>
          <p className="mt-1 text-slate-500">Simple tips for a healthier life.</p>
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {BLOGS.map((b) => (
              <article key={b.title} className="card overflow-hidden">
                <div className="h-28 bg-gradient-to-br from-brand-100 to-brand-300" />
                <div className="p-5">
                  <span className="rounded-full bg-coral-400/15 px-2.5 py-0.5 text-xs font-semibold text-coral-600">{b.tag}</span>
                  <h3 className="mt-3 text-base">{b.title}</h3>
                  <p className="mt-1 text-sm text-slate-500">{b.text}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* CTA (conditional on login state) */}
      <section className="container-x py-14">
        <div className="rounded-3xl bg-gradient-to-r from-brand-800 to-brand-600 px-6 py-10 text-center text-white sm:px-12">
          <h2 className="text-2xl sm:text-3xl">Ready to see a doctor?</h2>
          <p className="mx-auto mt-2 max-w-md text-brand-100">{user ? `Welcome back, ${user.name.split(' ')[0]}.` : 'Create a free account and book your slot in under a minute.'}</p>
          <Link to={user ? homePathFor(user.role) : '/register'} className="btn mt-6 bg-white text-brand-800 hover:bg-brand-50">{user ? 'Go to my dashboard' : 'Create account'}</Link>
        </div>
      </section>
    </>
  );
}
