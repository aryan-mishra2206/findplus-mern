import { Link } from 'react-router-dom';
import Logo from './Logo.jsx';

export default function Footer() {
  return (
    <footer className="mt-16 bg-ink text-slate-300">
      <div className="container-x grid gap-8 py-10 sm:grid-cols-3">
        <div>
          <Logo light />
          <p className="mt-3 max-w-xs text-sm text-slate-400">Find the right doctor and book your visit online. Less waiting, more care.</p>
        </div>
        <div>
          <h3 className="text-sm font-semibold text-white">Explore</h3>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link className="hover:text-white" to="/doctors">Find doctors</Link></li>
            <li><Link className="hover:text-white" to="/book">Book appointment</Link></li>
            <li><Link className="hover:text-white" to="/login">Login</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="text-sm font-semibold text-white">Emergency?</h3>
          <p className="mt-3 text-sm text-slate-400">Online booking is for planned visits. In an emergency call <b className="text-white">112</b> or go to the nearest hospital.</p>
        </div>
      </div>
      <div className="border-t border-white/10 py-4 text-center text-xs text-slate-500">&copy; {new Date().getFullYear()} Find+Doctor. Academic MERN project.</div>
    </footer>
  );
}
