import Appointment from '../models/Appointment.js';
import { isValidDate, nowInZone, toHHMM, toMinutes, weekdayOf, addDays } from './time.js';

export const SLOT_MINUTES = 30;
export const MAX_ADVANCE_DAYS = 60;

/**
 * Free 30-minute slots for a doctor on a date.
 * Returns { open, reason, slots[] } so the UI can explain *why* there are no slots.
 */
export async function getFreeSlots(doctor, date) {
  if (!isValidDate(date)) return { open: false, reason: 'invalid-date', slots: [] };

  const now = nowInZone();
  if (date < now.date) return { open: false, reason: 'past', slots: [] };
  if (date > addDays(now.date, MAX_ADVANCE_DAYS)) return { open: false, reason: 'too-far', slots: [] };
  if (!doctor.workingDays.includes(weekdayOf(date))) return { open: false, reason: 'day-off', slots: [] };

  const booked = new Set(await Appointment.distinct('time', { doctor: doctor._id, date, status: { $ne: 'cancelled' } }));

  const slots = [];
  const end = toMinutes(doctor.availableTo);
  for (let t = toMinutes(doctor.availableFrom); t + SLOT_MINUTES <= end; t += SLOT_MINUTES) {
    const hm = toHHMM(t);
    if (booked.has(hm)) continue;
    if (date === now.date && hm <= now.time) continue; // no slots in the past
    slots.push(hm);
  }
  return { open: true, reason: slots.length ? null : 'full', slots };
}
