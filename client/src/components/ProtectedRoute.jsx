import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth, homePathFor } from '../context/AuthContext.jsx';
import Spinner from './Spinner.jsx';

/**
 * Route guard.
 *  - not logged in            -> /login (and come back here after login)
 *  - logged in, wrong role    -> own dashboard (a patient can never open /doctor or /admin)
 */
export function ProtectedRoute({ roles }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <Spinner label="Checking your session..." className="min-h-[50vh]" />;
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;
  if (roles && !roles.includes(user.role)) return <Navigate to={homePathFor(user.role)} replace state={{ denied: true }} />;
  return <Outlet />;
}

/** Login / signup pages are for guests only; logged in users are sent to their dashboard. */
export function GuestRoute() {
  const { user, loading } = useAuth();
  if (loading) return <Spinner label="Checking your session..." className="min-h-[50vh]" />;
  if (user) return <Navigate to={homePathFor(user.role)} replace />;
  return <Outlet />;
}
