import { useState } from 'react';
import { initials } from '../utils/format.js';

const SIZES = { sm: 'h-9 w-9 text-xs', md: 'h-14 w-14 text-base', lg: 'h-20 w-20 text-xl' };

/** Doctor photo with automatic fallback to coloured initials (also if the image URL is broken). */
export default function Avatar({ name, src, size = 'md' }) {
  const [failed, setFailed] = useState(false);
  if (src && !failed) {
    return <img src={src} alt={name} onError={() => setFailed(true)} loading="lazy" className={`${SIZES[size]} shrink-0 rounded-2xl object-cover`} />;
  }
  return (
    <span aria-hidden="true" className={`${SIZES[size]} grid shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-brand-500 to-brand-800 font-bold text-white`}>
      {initials(name)}
    </span>
  );
}
