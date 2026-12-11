import { Link } from 'react-router-dom';

export default function Logo({ light = false }) {
  return (
    <Link to="/" className={`flex items-center gap-2 text-xl font-extrabold tracking-tight ${light ? 'text-white' : 'text-brand-800'}`} aria-label="Find+Doctor home">
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-white/95 text-brand-700 shadow-sm">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true"><path d="M10 3h4v7h7v4h-7v7h-4v-7H3v-4h7z" /></svg>
      </span>
      <span>Find<span className="text-coral-400">+</span>Doctor</span>
    </Link>
  );
}
