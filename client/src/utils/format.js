const pad = (n) => String(n).padStart(2, '0');

/** Today as "YYYY-MM-DD" in the browser's local time. */
export const todayStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

export const addDaysStr = (dateStr, n) => {
  const d = new Date(`${dateStr}T00:00:00`);
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

export const formatDate = (s, opts = { day: '2-digit', month: 'short', year: 'numeric' }) =>
  s ? new Date(`${s}T00:00:00`).toLocaleDateString('en-IN', opts) : '-';

export const formatWeekday = (s) => formatDate(s, { weekday: 'short', day: 'numeric', month: 'short' });

export const formatTime = (hhmm) => {
  if (!hhmm) return '-';
  const [h, m] = hhmm.split(':').map(Number);
  return `${h % 12 || 12}:${pad(m)} ${h >= 12 ? 'PM' : 'AM'}`;
};

export const formatMoney = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

export const initials = (name = '') =>
  name.replace(/^Dr\.?\s+/i, '').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');

export const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const formatDays = (days = []) => {
  if (days.length === 7) return 'Every day';
  if (days.join() === '1,2,3,4,5,6') return 'Mon - Sat';
  if (days.join() === '1,2,3,4,5') return 'Mon - Fri';
  return days.map((d) => DAY_NAMES[d]).join(', ');
};

/** True when the appointment is today or later and can still be cancelled. */
export const isUpcoming = (a) => a.date >= todayStr() && ['pending', 'confirmed'].includes(a.status);
