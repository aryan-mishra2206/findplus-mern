import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth, homePathFor } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import Icon from './Icon.jsx';
import Logo from './Logo.jsx';

const linkCls = ({ isActive }) =>
  `rounded-lg px-3 py-2 text-sm font-semibold transition ${isActive ? 'bg-white/15 text-white' : 'text-brand-50/90 hover:bg-white/10 hover:text-white'}`;

export default function Navbar() {
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);

  useEffect(() => setOpen(false), [location.pathname]); // close the mobile menu after navigating

  const handleLogout = () => {
    logout();
    toast.success('You have been logged out.');
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 bg-brand-700 shadow-md">
      <div className="container-x flex h-16 items-center justify-between">
        <Logo light />

        <button className="rounded-lg p-2 text-white md:hidden" aria-label="Toggle menu" aria-expanded={open} aria-controls="main-menu" onClick={() => setOpen((o) => !o)}>
          <Icon name={open ? 'x' : 'menu'} className="h-6 w-6" />
        </button>

        <nav id="main-menu" aria-label="Main" className={`${open ? 'flex' : 'hidden'} absolute inset-x-0 top-16 flex-col gap-1 border-t border-white/10 bg-brand-700 p-4 shadow-lg md:static md:flex md:flex-row md:items-center md:border-0 md:bg-transparent md:p-0 md:shadow-none`}>
          <NavLink to="/" end className={linkCls}>Home</NavLink>
          <NavLink to="/doctors" className={linkCls}>Find doctors</NavLink>
          {user?.role === 'patient' && <NavLink to="/book" className={linkCls}>Book</NavLink>}
          {user && <NavLink to={homePathFor(user.role)} end={false} className={linkCls}>Dashboard</NavLink>}

          <div className="mt-2 flex items-center gap-2 border-t border-white/10 pt-3 md:ml-3 md:mt-0 md:border-0 md:pt-0">
            {user ? (
              <>
                <span className="mr-1 hidden text-right text-xs leading-tight text-brand-100 lg:block">
                  <b className="block text-sm text-white">{user.name}</b>
                  <span className="capitalize">{user.role}</span>
                </span>
                <button onClick={handleLogout} className="btn bg-white/10 text-white hover:bg-white/20">
                  <Icon name="logout" className="h-4 w-4" /> Logout
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn text-white hover:bg-white/10">Login</Link>
                <Link to="/register" className="btn bg-white text-brand-800 hover:bg-brand-50">Sign up</Link>
              </>
            )}
          </div>
        </nav>
      </div>
    </header>
  );
}
