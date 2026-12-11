import Icon from './Icon.jsx';

/** Shown when a data request fails. `onRetry` re-runs the request. */
export default function ErrorState({ error, onRetry, className = '' }) {
  return (
    <div role="alert" className={`flex flex-col items-center gap-3 rounded-2xl border border-red-200 bg-red-50 px-6 py-10 text-center ${className}`}>
      <Icon name="alert" className="h-9 w-9 text-red-500" />
      <div>
        <p className="font-semibold text-red-900">We could not load this</p>
        <p className="mt-1 text-sm text-red-700">{error?.message || 'Something went wrong.'}</p>
      </div>
      {onRetry && (
        <button onClick={onRetry} className="btn-outline btn-sm">
          <Icon name="refresh" className="h-4 w-4" /> Try again
        </button>
      )}
    </div>
  );
}
