import { useState } from 'react';
import { Link } from 'react-router-dom';
import { catalogApi } from '../api/index.js';
import Alert from './Alert.jsx';
import Avatar from './Avatar.jsx';
import Icon from './Icon.jsx';
import StarRating from './StarRating.jsx';

const QUICK = ['Cough and chest pain', 'Fever and body ache', 'Toothache', 'Back pain', 'Acidity and bloating', 'Want to lose weight'];

/**
 * "Smart doctor finder": the patient describes symptoms in plain words and the API suggests the
 * right department plus its top rated doctors. (Guidance only - not a diagnosis.)
 */
export default function SymptomChecker() {
  const [text, setText] = useState('');
  const [state, setState] = useState({ status: 'idle', result: null, error: '' });

  const run = async (symptoms) => {
    if (symptoms.trim().length < 3) {
      setState({ status: 'error', result: null, error: 'Describe your symptoms in a few words, for example "cough and chest pain".' });
      return;
    }
    setState({ status: 'loading', result: null, error: '' });
    try {
      const result = await catalogApi.recommend(symptoms.trim());
      setState({ status: 'done', result, error: '' });
    } catch (err) {
      setState({ status: 'error', result: null, error: err.message });
    }
  };

  const { status, result, error } = state;

  return (
    <section aria-labelledby="symptom-title" className="card p-5 sm:p-6">
      <div className="flex items-center gap-2 text-brand-700">
        <Icon name="sparkles" className="h-5 w-5" />
        <h2 id="symptom-title" className="text-lg">Not sure who to see?</h2>
      </div>
      <p className="mt-1 text-sm text-slate-500">Describe how you feel and we will suggest the right department.</p>

      <form onSubmit={(e) => { e.preventDefault(); run(text); }} className="mt-4 flex flex-col gap-2 sm:flex-row">
        <label htmlFor="symptoms" className="sr-only">Your symptoms</label>
        <input id="symptoms" className="input" value={text} maxLength={300} onChange={(e) => setText(e.target.value)} placeholder="e.g. cough, fever and chest pain" />
        <button className="btn-primary shrink-0" disabled={status === 'loading'}>
          <Icon name="search" className="h-4 w-4" /> {status === 'loading' ? 'Checking...' : 'Suggest'}
        </button>
      </form>

      <div className="mt-3 flex flex-wrap gap-2">
        {QUICK.map((q) => (
          <button key={q} type="button" onClick={() => { setText(q); run(q); }} className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-600 transition hover:border-brand-400 hover:bg-brand-50 hover:text-brand-800">
            {q}
          </button>
        ))}
      </div>

      {status === 'error' && <Alert className="mt-4">{error}</Alert>}

      {status === 'done' && (
        <div className="mt-5 space-y-4" aria-live="polite">
          {result.fallback && <Alert type="info">We could not match those words to a specialty, so we suggest starting with a general physician.</Alert>}
          {result.data.map(({ specialization, matched, doctors }) => (
            <div key={specialization.id} className="rounded-xl border border-brand-100 bg-brand-50/60 p-4">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base text-brand-800">{specialization.name}</h3>
                {matched.map((m) => <span key={m} className="rounded-full bg-white px-2 py-0.5 text-xs font-medium text-brand-700 ring-1 ring-brand-200">{m}</span>)}
              </div>
              <p className="mt-0.5 text-xs text-slate-500">{specialization.description}</p>
              <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                {doctors.map((d) => (
                  <li key={d.id} className="flex items-center gap-3 rounded-xl bg-white p-3 shadow-sm">
                    <Avatar name={d.name} src={d.photo} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{d.name}</p>
                      <StarRating value={d.ratingAvg} count={d.ratingCount} />
                    </div>
                    <Link to={`/book?doctor=${d.id}`} className="btn-primary btn-sm">Book</Link>
                  </li>
                ))}
                {!doctors.length && <li className="text-sm text-slate-500">No doctors available in this department yet.</li>}
              </ul>
            </div>
          ))}
          <p className="flex items-start gap-1.5 text-xs text-slate-500"><Icon name="info" className="mt-0.5 h-3.5 w-3.5 shrink-0" />{result.disclaimer}</p>
        </div>
      )}
    </section>
  );
}
