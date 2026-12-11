import Appointment from '../models/Appointment.js';
import Doctor from '../models/Doctor.js';
import Patient from '../models/Patient.js';
import Specialization from '../models/Specialization.js';
import User from '../models/User.js';
import { ApiError, asyncHandler } from '../utils/ApiError.js';
import {
  appointmentPopulate, doctorPopulate, escapeRegex, pageMeta, parsePaging, serializeAppointment, serializeDoctor,
} from '../utils/serializers.js';
import { addDays, isValidDate, nowInZone } from '../utils/time.js';

/* ------------------------------ Dashboard ------------------------------ */

/** GET /api/admin/stats */
export const stats = asyncHandler(async (_req, res) => {
  const today = nowInZone().date;
  const [doctors, patients, total, todayCount, pending, completed, cancelled, confirmed] = await Promise.all([
    Doctor.countDocuments(),
    Patient.countDocuments(),
    Appointment.countDocuments(),
    Appointment.countDocuments({ date: today, status: { $ne: 'cancelled' } }),
    Appointment.countDocuments({ status: 'pending' }),
    Appointment.countDocuments({ status: 'completed' }),
    Appointment.countDocuments({ status: 'cancelled' }),
    Appointment.countDocuments({ status: 'confirmed' }),
  ]);

  // Appointments per specialization (top 6)
  const perDoctor = await Appointment.aggregate([
    { $match: { status: { $ne: 'cancelled' } } },
    { $group: { _id: '$doctor', count: { $sum: 1 } } },
  ]);
  const doctorDocs = await Doctor.find().select('specialization');
  const specById = new Map(doctorDocs.map((d) => [String(d._id), String(d.specialization)]));
  const specs = await Specialization.find().select('name');
  const specName = new Map(specs.map((s) => [String(s._id), s.name]));
  const bySpec = {};
  for (const row of perDoctor) {
    const name = specName.get(specById.get(String(row._id))) || 'Other';
    bySpec[name] = (bySpec[name] || 0) + row.count;
  }
  const bySpecialization = Object.entries(bySpec)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  // Next 7 days workload
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i));
  const perDay = await Appointment.aggregate([
    { $match: { date: { $in: days }, status: { $ne: 'cancelled' } } },
    { $group: { _id: '$date', count: { $sum: 1 } } },
  ]);
  const dayMap = new Map(perDay.map((r) => [r._id, r.count]));
  const next7Days = days.map((date) => ({ date, count: dayMap.get(date) || 0 }));

  res.json({
    success: true,
    data: {
      doctors, patients, total, today: todayCount,
      byStatus: { pending, confirmed, completed, cancelled },
      bySpecialization, next7Days,
    },
  });
});

/* ------------------------------- Doctors ------------------------------- */

/** GET /api/admin/doctors */
export const listDoctors = asyncHandler(async (_req, res) => {
  const docs = await Doctor.find().populate(doctorPopulate);
  const data = docs
    .filter((d) => d.user)
    .sort((a, b) => a.user.name.localeCompare(b.user.name))
    .map((d) => serializeDoctor(d, { includePrivate: true }));
  res.json({ success: true, data });
});

/** POST /api/admin/doctors - creates the login (role doctor) and the profile */
export const createDoctor = asyncHandler(async (req, res) => {
  const { name, email, phone, password, specialization, ...profile } = req.body;
  if (!(await Specialization.exists({ _id: specialization }))) throw ApiError.badRequest('Choose a valid specialization.', { specialization: 'Choose a valid specialization' });
  if (await User.exists({ email })) throw ApiError.conflict('This email is already registered.', { email: 'This email is already registered.' });

  const user = await User.create({ name, email, phone, password, role: 'doctor' });
  try {
    const doc = await Doctor.create({ user: user._id, specialization, ...profile });
    await doc.populate(doctorPopulate);
    res.status(201).json({ success: true, data: serializeDoctor(doc, { includePrivate: true }) });
  } catch (err) {
    await User.deleteOne({ _id: user._id });
    throw err;
  }
});

/** PUT /api/admin/doctors/:id */
export const updateDoctor = asyncHandler(async (req, res) => {
  const doc = await Doctor.findById(req.params.id);
  if (!doc) throw ApiError.notFound('Doctor not found.');
  const { name, phone, specialization, ...profile } = req.body;
  if (!(await Specialization.exists({ _id: specialization }))) throw ApiError.badRequest('Choose a valid specialization.', { specialization: 'Choose a valid specialization' });

  await User.updateOne({ _id: doc.user }, { name, phone }, { runValidators: true });
  Object.assign(doc, { specialization, ...profile });
  await doc.save();
  await doc.populate(doctorPopulate);
  res.json({ success: true, data: serializeDoctor(doc, { includePrivate: true }) });
});

const toggleUser = async (userId, role) => {
  const user = await User.findOne({ _id: userId, role });
  if (!user) throw ApiError.notFound('Account not found.');
  user.status = user.status === 'active' ? 'blocked' : 'active';
  await user.save();
  return user;
};

/** PATCH /api/admin/doctors/:id/toggle - block / unblock */
export const toggleDoctor = asyncHandler(async (req, res) => {
  const doc = await Doctor.findById(req.params.id);
  if (!doc) throw ApiError.notFound('Doctor not found.');
  const user = await toggleUser(doc.user, 'doctor');
  res.json({ success: true, message: `Doctor ${user.status === 'active' ? 'activated' : 'blocked'}.`, status: user.status });
});

/** DELETE /api/admin/doctors/:id - also removes their appointments */
export const deleteDoctor = asyncHandler(async (req, res) => {
  const doc = await Doctor.findById(req.params.id);
  if (!doc) throw ApiError.notFound('Doctor not found.');
  await Appointment.deleteMany({ doctor: doc._id });
  await User.deleteOne({ _id: doc.user });
  await doc.deleteOne();
  res.json({ success: true, message: 'Doctor removed.' });
});

/* ------------------------------- Patients ------------------------------ */

/** GET /api/admin/patients?q= */
export const listPatients = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePaging(req.query, 10);
  const userFilter = { role: 'patient' };
  if (req.query.q?.trim()) {
    const re = new RegExp(escapeRegex(req.query.q.trim()), 'i');
    userFilter.$or = [{ name: re }, { email: re }];
  }
  const users = await User.find(userFilter).sort('-createdAt');
  const total = users.length;
  const pageUsers = users.slice(skip, skip + limit);

  const profiles = await Patient.find({ user: { $in: pageUsers.map((u) => u._id) } });
  const profileByUser = new Map(profiles.map((p) => [String(p.user), p]));
  const counts = await Appointment.aggregate([
    { $match: { patient: { $in: profiles.map((p) => p._id) } } },
    { $group: { _id: '$patient', count: { $sum: 1 } } },
  ]);
  const countByPatient = new Map(counts.map((c) => [String(c._id), c.count]));

  const data = pageUsers.map((u) => {
    const p = profileByUser.get(String(u._id));
    return {
      id: p?._id, userId: u._id, name: u.name, email: u.email, phone: u.phone, status: u.status,
      gender: p?.gender, dateOfBirth: p?.dateOfBirth, address: p?.address,
      appointments: p ? countByPatient.get(String(p._id)) || 0 : 0,
      joined: u.createdAt,
    };
  });
  res.json({ success: true, data, meta: pageMeta(total, page, limit) });
});

/** PATCH /api/admin/patients/:id/toggle */
export const togglePatient = asyncHandler(async (req, res) => {
  const p = await Patient.findById(req.params.id);
  if (!p) throw ApiError.notFound('Patient not found.');
  const user = await toggleUser(p.user, 'patient');
  res.json({ success: true, message: `Patient ${user.status === 'active' ? 'activated' : 'blocked'}.`, status: user.status });
});

/* ----------------------------- Appointments ---------------------------- */

/** GET /api/admin/appointments?date=&doctor=&status=&page= */
export const listAppointments = asyncHandler(async (req, res) => {
  const { date, doctor, status } = req.query;
  const filter = {};
  if (date) {
    if (!isValidDate(date)) throw ApiError.badRequest('Invalid date.');
    filter.date = date;
  }
  if (doctor) filter.doctor = doctor;
  if (status) filter.status = status;

  const { page, limit, skip } = parsePaging(req.query);
  const [total, list] = await Promise.all([
    Appointment.countDocuments(filter),
    Appointment.find(filter).sort({ date: -1, time: -1 }).skip(skip).limit(limit).populate(appointmentPopulate),
  ]);
  res.json({ success: true, data: list.map(serializeAppointment), meta: pageMeta(total, page, limit) });
});

/** DELETE /api/admin/appointments/:id */
export const deleteAppointment = asyncHandler(async (req, res) => {
  const result = await Appointment.deleteOne({ _id: req.params.id });
  if (!result.deletedCount) throw ApiError.notFound('Appointment not found.');
  res.json({ success: true, message: 'Appointment deleted.' });
});
