import Doctor from '../models/Doctor.js';
import Specialization from '../models/Specialization.js';
import Appointment from '../models/Appointment.js';
import { ApiError, asyncHandler } from '../utils/ApiError.js';
import { doctorPopulate, serializeDoctor, escapeRegex } from '../utils/serializers.js';
import { getFreeSlots } from '../utils/slots.js';

/** GET /api/specializations */
export const listSpecializations = asyncHandler(async (_req, res) => {
  const list = await Specialization.find().sort('name').select('name description');
  res.json({ success: true, data: list.map((s) => ({ id: s._id, name: s.name, description: s.description })) });
});

/** GET /api/doctors?specialization=&q=&sort=rating|fee|experience */
export const listDoctors = asyncHandler(async (req, res) => {
  const { specialization, q, sort } = req.query;
  const filter = {};
  if (specialization) filter.specialization = specialization;

  let doctors = await Doctor.find(filter).populate(doctorPopulate);
  doctors = doctors.filter((d) => d.user && d.user.status === 'active'); // hide blocked doctors

  if (q) {
    const re = new RegExp(escapeRegex(q.trim()), 'i');
    doctors = doctors.filter((d) => re.test(d.user.name) || re.test(d.specialization?.name || '') || re.test(d.qualification));
  }

  const sorters = {
    rating: (a, b) => b.ratingAvg - a.ratingAvg || b.ratingCount - a.ratingCount,
    fee: (a, b) => a.consultationFee - b.consultationFee,
    experience: (a, b) => b.experienceYears - a.experienceYears,
  };
  doctors.sort(sorters[sort] || ((a, b) => a.user.name.localeCompare(b.user.name)));

  res.json({ success: true, data: doctors.map((d) => serializeDoctor(d)) });
});

/** GET /api/doctors/:id */
export const getDoctor = asyncHandler(async (req, res) => {
  const doctor = await Doctor.findById(req.params.id).populate(doctorPopulate);
  if (!doctor || doctor.user?.status !== 'active') throw ApiError.notFound('Doctor not found.');
  res.json({ success: true, data: serializeDoctor(doctor) });
});

/** GET /api/doctors/:id/slots?date=YYYY-MM-DD */
export const doctorSlots = asyncHandler(async (req, res) => {
  const doctor = await Doctor.findById(req.params.id).populate('user', 'status');
  if (!doctor || doctor.user?.status !== 'active') throw ApiError.notFound('Doctor not found.');
  const result = await getFreeSlots(doctor, String(req.query.date || ''));
  res.json({ success: true, ...result });
});

/** GET /api/doctors/:id/reviews - latest patient feedback for a doctor */
export const doctorReviews = asyncHandler(async (req, res) => {
  const reviews = await Appointment.find({ doctor: req.params.id, rating: { $gte: 1 } })
    .sort('-updatedAt')
    .limit(10)
    .populate({ path: 'patient', populate: { path: 'user', select: 'name' } });
  res.json({
    success: true,
    data: reviews.map((r) => ({
      id: r._id,
      rating: r.rating,
      feedback: r.feedback,
      patient: (r.patient?.user?.name || 'Patient').split(' ')[0], // first name only, for privacy
      date: r.date,
    })),
  });
});
