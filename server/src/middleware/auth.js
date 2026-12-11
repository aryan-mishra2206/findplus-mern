import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import User from '../models/User.js';
import Doctor from '../models/Doctor.js';
import Patient from '../models/Patient.js';
import { ApiError, asyncHandler } from '../utils/ApiError.js';

export const signToken = (userId) => jwt.sign({ id: userId }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });

/** Requires a valid "Authorization: Bearer <token>" header and loads req.user. */
export const protect = asyncHandler(async (req, _res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) throw ApiError.unauthorized();

  const payload = jwt.verify(token, env.jwtSecret); // JsonWebTokenError handled centrally
  const user = await User.findById(payload.id);
  if (!user) throw ApiError.unauthorized('This account no longer exists.');
  if (user.status === 'blocked') throw ApiError.forbidden('Your account has been blocked. Contact the clinic.');

  req.user = user;
  next();
});

/** Role based access control: restrictTo('admin') / restrictTo('doctor', 'admin'). */
export const restrictTo =
  (...roles) =>
  (req, _res, next) => {
    if (!roles.includes(req.user.role)) return next(ApiError.forbidden());
    next();
  };

/** Loads the Doctor profile belonging to the logged-in doctor user. */
export const loadDoctorProfile = asyncHandler(async (req, _res, next) => {
  const profile = await Doctor.findOne({ user: req.user._id });
  if (!profile) throw ApiError.notFound('Doctor profile not found.');
  req.doctorProfile = profile;
  next();
});

/** Loads the Patient profile belonging to the logged-in patient user. */
export const loadPatientProfile = asyncHandler(async (req, _res, next) => {
  const profile = await Patient.findOne({ user: req.user._id });
  if (!profile) throw ApiError.notFound('Patient profile not found.');
  req.patientProfile = profile;
  next();
});

/** Loads whichever profile matches the user's role (admins have none). */
export const loadRoleProfile = asyncHandler(async (req, _res, next) => {
  if (req.user.role === 'doctor') req.doctorProfile = await Doctor.findOne({ user: req.user._id });
  if (req.user.role === 'patient') req.patientProfile = await Patient.findOne({ user: req.user._id });
  if (req.user.role !== 'admin' && !req.doctorProfile && !req.patientProfile) throw ApiError.notFound('Profile not found.');
  next();
});
