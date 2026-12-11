import Appointment from '../models/Appointment.js';
import Doctor from '../models/Doctor.js';
import { ApiError, asyncHandler } from '../utils/ApiError.js';
import { appointmentPopulate, serializeAppointment } from '../utils/serializers.js';
import { getFreeSlots } from '../utils/slots.js';
import { nowInZone } from '../utils/time.js';

/** Allowed status changes. Completed and cancelled are final. */
const TRANSITIONS = {
  pending: ['confirmed', 'completed', 'cancelled'],
  confirmed: ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
};

const load = (id) => Appointment.findById(id).populate(appointmentPopulate);

/** POST /api/appointments (patient) */
export const book = asyncHandler(async (req, res) => {
  const { doctorId, date, time, reason } = req.body;

  const doctor = await Doctor.findById(doctorId).populate('user', 'status');
  if (!doctor || doctor.user?.status !== 'active') throw ApiError.notFound('Doctor not found.');

  // Re-check on the server that the slot really is free (never trust the client)
  const { slots, reason: why } = await getFreeSlots(doctor, date);
  if (!slots.includes(time)) {
    const msg =
      why === 'day-off' ? 'The doctor does not work on that day.' : 'That time slot is no longer available. Please pick another.';
    throw ApiError.conflict(msg, { time: msg });
  }

  // A patient cannot hold two active appointments at the same moment
  const clash = await Appointment.exists({ patient: req.patientProfile._id, date, time, status: { $ne: 'cancelled' } });
  if (clash) throw ApiError.conflict('You already have an appointment at that time.', { time: 'You already have an appointment at that time.' });

  // The unique "slotKey" index guarantees no double booking even under concurrent requests (E11000 -> 409).
  const appt = await Appointment.create({ patient: req.patientProfile._id, doctor: doctor._id, date, time, reason });
  res.status(201).json({ success: true, data: serializeAppointment(await load(appt._id)) });
});

/** GET /api/appointments/mine (patient) - a patient only ever sees their OWN appointments */
export const mine = asyncHandler(async (req, res) => {
  const list = await Appointment.find({ patient: req.patientProfile._id })
    .sort({ date: -1, time: -1 })
    .limit(200)
    .populate(appointmentPopulate);
  res.json({ success: true, data: list.map(serializeAppointment) });
});

/**
 * PATCH /api/appointments/:id/status
 *  - patient: may only cancel their own upcoming appointment
 *  - doctor : may update only appointments booked with them
 *  - admin  : may update any appointment
 */
export const updateStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const appt = await Appointment.findById(req.params.id);
  if (!appt) throw ApiError.notFound('Appointment not found.');

  const { user } = req;
  if (user.role === 'patient') {
    if (String(appt.patient) !== String(req.patientProfile._id)) throw ApiError.forbidden();
    if (status !== 'cancelled') throw ApiError.forbidden('Patients can only cancel appointments.');
    if (appt.date < nowInZone().date) throw ApiError.badRequest('Past appointments cannot be cancelled.');
  } else if (user.role === 'doctor') {
    if (String(appt.doctor) !== String(req.doctorProfile._id)) throw ApiError.forbidden();
  }

  if (!TRANSITIONS[appt.status].includes(status)) {
    throw ApiError.badRequest(`A ${appt.status} appointment cannot be marked as ${status}.`);
  }

  appt.status = status;
  await appt.save(); // save() (not update) so the slotKey hook frees the slot on cancel
  res.json({ success: true, data: serializeAppointment(await load(appt._id)) });
});

/** POST /api/appointments/:id/review (patient, completed appointments only) */
export const review = asyncHandler(async (req, res) => {
  const appt = await Appointment.findById(req.params.id);
  if (!appt || String(appt.patient) !== String(req.patientProfile._id)) throw ApiError.notFound('Appointment not found.');
  if (appt.status !== 'completed') throw ApiError.badRequest('You can rate an appointment after it is completed.');
  if (appt.rating) throw ApiError.conflict('You have already rated this appointment.');

  appt.rating = req.body.rating;
  appt.feedback = req.body.feedback;
  await appt.save();

  // Refresh the doctor's average rating
  const rated = await Appointment.find({ doctor: appt.doctor, rating: { $gte: 1 } }).select('rating');
  const count = rated.length;
  const avg = count ? rated.reduce((s, r) => s + r.rating, 0) / count : 0;
  await Doctor.updateOne({ _id: appt.doctor }, { ratingAvg: Math.round(avg * 10) / 10, ratingCount: count });

  res.json({ success: true, data: serializeAppointment(await load(appt._id)) });
});
