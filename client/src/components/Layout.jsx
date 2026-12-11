import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Navbar from './Navbar.jsx';
import Footer from './Footer.jsx';
import { useToast } from '../context/ToastContext.jsx';

/** Shared page frame. Also tells the user when a protected route bounced them. */
export default function Layout() {
  const location = useLocation();
  const toast = useToast();

  useEffect(() => {
    window.scrollTo(0, 0);
    if (location.state?.denied) toast.error('You do not have access to that page.');
  }, [location.pathname, location.state, toast]);

  return (
    <div className="flex min-h-screen flex-col">
      <a href="#content" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-[70] focus:rounded focus:bg-white focus:px-3 focus:py-2">Skip to content</a>
      <Navbar />
      <main id="content" className="flex-1"><Outlet /></main>
      <Footer />
    </div>
  );
}
