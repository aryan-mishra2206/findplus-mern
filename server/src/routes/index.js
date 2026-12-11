import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';
import { protect, restrictTo, loadDoctorProfile, loadPatientProfile, loadRoleProfile } from '../middleware/auth.js';
import { validate, validateObjectId } from '../middleware/validate.js';
import {
  registerSchema, loginSchema, bookingSchema, statusSchema, reviewSchema,
  doctorCreateSchema, doctorUpdateSchema, doctorSelfSchema,
} from '../validators/schemas.js';
import * as auth from '../controllers/auth.js';
import * as doctors from '../controllers/doctors.js';
import * as appts from '../controllers/appointments.js';
import * as portal from '../controllers/doctorPortal.js';
import * as admin from '../controllers/admin.js';
import { recommend } from '../controllers/recommend.js';

const router = Router();

router.get('/health', (_req, res) => res.json({ success: true, status: 'ok', time: new Date().toISOString() }));

/* ---------- Auth (rate limited against brute force) ---------- */
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: env.authRateLimit,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many attempts. Please try again in a few minutes.' },
});
router.post('/auth/register', authLimiter, validate(registerSchema), auth.register);
router.post('/auth/login', authLimiter, validate(loginSchema), auth.login);
router.get('/auth/me', protect, auth.me);

/* ---------- Public catalogue ---------- */
router.get('/specializations', doctors.listSpecializations);
router.get('/doctors', doctors.listDoctors);
router.get('/doctors/:id', validateObjectId('id'), doctors.getDoctor);
router.get('/doctors/:id/slots', validateObjectId('id'), doctors.doctorSlots);
router.get('/doctors/:id/reviews', validateObjectId('id'), doctors.doctorReviews);
router.get('/recommend', recommend);

/* ---------- Appointments ---------- */
router.post('/appointments', protect, restrictTo('patient'), loadPatientProfile, validate(bookingSchema), appts.book);
router.get('/appointments/mine', protect, restrictTo('patient'), loadPatientProfile, appts.mine);
router.patch(
  '/appointments/:id/status',
  protect, restrictTo('patient', 'doctor', 'admin'), validateObjectId('id'), loadRoleProfile, validate(statusSchema), appts.updateStatus
);
router.post(
  '/appointments/:id/review',
  protect, restrictTo('patient'), validateObjectId('id'), loadPatientProfile, validate(reviewSchema), appts.review
);

/* ---------- Doctor portal ---------- */
const doctorOnly = [protect, restrictTo('doctor'), loadDoctorProfile];
router.get('/doctor/me', ...doctorOnly, portal.profile);
router.put('/doctor/me', ...doctorOnly, validate(doctorSelfSchema), portal.updateProfile);
router.get('/doctor/stats', ...doctorOnly, portal.stats);
router.get('/doctor/appointments', ...doctorOnly, portal.appointments);

/* ---------- Admin ---------- */
const adminOnly = [protect, restrictTo('admin')];
router.get('/admin/stats', ...adminOnly, admin.stats);
router.get('/admin/doctors', ...adminOnly, admin.listDoctors);
router.post('/admin/doctors', ...adminOnly, validate(doctorCreateSchema), admin.createDoctor);
router.put('/admin/doctors/:id', ...adminOnly, validateObjectId('id'), validate(doctorUpdateSchema), admin.updateDoctor);
router.patch('/admin/doctors/:id/toggle', ...adminOnly, validateObjectId('id'), admin.toggleDoctor);
router.delete('/admin/doctors/:id', ...adminOnly, validateObjectId('id'), admin.deleteDoctor);
router.get('/admin/patients', ...adminOnly, admin.listPatients);
router.patch('/admin/patients/:id/toggle', ...adminOnly, validateObjectId('id'), admin.togglePatient);
router.get('/admin/appointments', ...adminOnly, admin.listAppointments);
router.delete('/admin/appointments/:id', ...adminOnly, validateObjectId('id'), admin.deleteAppointment);

export default router;
