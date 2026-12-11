/** Client-side form rules. They mirror the server (Zod) rules so users get instant feedback. */
export const rules = {
  name: (v) => (!v.trim() ? 'Full name is required' : v.trim().length < 2 ? 'Name must be at least 2 characters' : v.trim().length > 60 ? 'Name is too long' : ''),
  email: (v) => (!v.trim() ? 'Email is required' : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) ? 'Enter a valid email address' : ''),
  phone: (v) => (!v.trim() ? 'Phone number is required' : !/^[0-9]{10}$/.test(v.trim()) ? 'Phone number must be 10 digits' : ''),
  password: (v) =>
    !v ? 'Password is required'
      : v.length < 8 ? 'Password must be at least 8 characters'
      : !/[A-Za-z]/.test(v) ? 'Password needs at least one letter'
      : !/[0-9]/.test(v) ? 'Password needs at least one number' : '',
};

/** Compacts a { field: '' | 'message' } map into only the failing fields. */
export const compact = (obj) => Object.fromEntries(Object.entries(obj).filter(([, v]) => v));

export function passwordStrength(pw) {
  let score = 0;
  if (pw.length >= 8) score++;
  if (pw.length >= 12) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/[0-9]/.test(pw) && /[^A-Za-z0-9]/.test(pw)) score++;
  return Math.min(score, 4);
}
