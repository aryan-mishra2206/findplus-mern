import Icon from './Icon.jsx';

const TONES = {
  brand: 'bg-brand-50 text-brand-700',
  amber: 'bg-amber-50 text-amber-600',
  emerald: 'bg-emerald-50 text-emerald-600',
  coral: 'bg-red-50 text-coral-500',
};

export default function StatCard({ label, value, icon, tone = 'brand' }) {
  return (
    <div className="card flex items-center gap-4 p-4 sm:p-5">
      <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl ${TONES[tone]}`}>
        <Icon name={icon} className="h-6 w-6" />
      </span>
      <div>
        <p className="text-2xl font-extrabold leading-none">{value ?? '-'}</p>
        <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
      </div>
    </div>
  );
}
