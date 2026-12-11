import { Link } from 'react-router-dom';
import useDocumentTitle from '../hooks/useDocumentTitle.js';

export default function NotFound() {
  useDocumentTitle('Page not found');
  return (
    <div className="container-x grid min-h-[60vh] place-items-center py-16 text-center">
      <div>
        <p className="text-7xl font-extrabold text-brand-200">404</p>
        <h1 className="mt-2 text-2xl">We could not find that page</h1>
        <p className="mt-2 text-slate-500">The link may be broken or the page may have moved.</p>
        <Link to="/" className="btn-primary mt-6">Back to home</Link>
      </div>
    </div>
  );
}
