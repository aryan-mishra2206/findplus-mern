import Appointment from '../models/Appointment.js';
import Patient from '../models/Patient.js';
import User from '../models/User.js';
import { asyncHandler, ApiError } from '../utils/ApiError.js';
import { appointmentPopulate, serializeAppointment, serializeDoctor, doctorPopulate, pageMeta, parsePaging, escapeRegex } from '../utils/serializers.js';
import { isValidDate, nowInZone } from '../utils/time.js';

/** GET /api/doctor/me - the logged-in doctor's own profile */
export const profile = asyncHandler(async (req, res) => {
  const doc = await req.doctorProfile.populate(doctorPopulate);
  res.json({ success: true, data: serializeDoctor(doc, { includePrivate: true }) });
});

/** PUT /api/doctor/me - doctor edits own bio and availability */
export const updateProfile = asyncHandler(async (req, res) => {
  const { bio, availableFrom, availableTo, workingDays } = req.body;
  Object.assign(req.doctorProfile, { bio, availableFrom, availableTo, workingDays });
  await req.doctorProfile.save();
  const doc = await req.doctorProfile.populate(doctorPopulate);
  res.json({ success: true, data: serializeDoctor(doc, { includePrivate: true }) });
});

/** GET /api/doctor/stats */
export const stats = asyncHandler(async (req, res) => {
  const doctor = req.doctorProfile._id;
  const today = nowInZone().date;
  const [todayCount, pending, upcoming, completed] = await Promise.all([
    Appointment.countDocuments({ doctor, date: today, status: { $ne: 'cancelled' } }),
    Appointment.countDocuments({ doctor, status: 'pending' }),
    Appointment.countDocuments({ doctor, date: { $gte: today }, status: { $in: ['pending', 'confirmed'] } }),
    Appointment.countDocuments({ doctor, status: 'completed' }),
  ]);
  res.json({ success: true, data: { today: todayCount, pending, upcoming, completed } });
});

/** GET /api/doctor/appointments?date=&q=&status=&page= - ONLY this doctor's appointments */
export const appointments = asyncHandler(async (req, res) => {
  const { date, q, status } = req.query;
  const filter = { doctor: req.doctorProfile._id };

  if (date) {
    if (!isValidDate(date)) throw ApiError.badRequest('Invalid date.');
    filter.date = date;
  }
  if (status) filter.status = status;

  if (q && q.trim()) {
    const users = await User.find({ role: 'patient', name: new RegExp(escapeRegex(q.trim()), 'i') }).select('_id');
    const patients = await Patient.find({ user: { $in: users.map((u) => u._id) } }).select('_id');
    filter.patient = { $in: patients.map((p) => p._id) };
  }

  const { page, limit, skip } = parsePaging(req.query);
  const [total, list] = await Promise.all([
    Appointment.countDocuments(filter),
    Appointment.find(filter).sort({ date: 1, time: 1 }).skip(skip).limit(limit).populate(appointmentPopulate),
  ]);
  res.json({ success: true, data: list.map(serializeAppointment), meta: pageMeta(total, page, limit) });
});
