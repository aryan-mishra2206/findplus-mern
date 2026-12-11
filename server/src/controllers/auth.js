import User from '../models/User.js';
import Patient from '../models/Patient.js';
import { ApiError, asyncHandler } from '../utils/ApiError.js';
import { signToken } from '../middleware/auth.js';

/** POST /api/auth/register - public signup can only ever create a PATIENT account. */
export const register = asyncHandler(async (req, res) => {
  const { name, email, phone, gender, dateOfBirth, address, password } = req.body;

  if (await User.exists({ email })) throw ApiError.conflict('This email is already registered.', { email: 'This email is already registered.' });

  const user = await User.create({ name, email, phone, password, role: 'patient' });
  try {
    await Patient.create({ user: user._id, gender, dateOfBirth, address });
  } catch (err) {
    await User.deleteOne({ _id: user._id }); // keep data consistent if the profile could not be created
    throw err;
  }

  res.status(201).json({ success: true, token: signToken(user._id), user });
});

/** POST /api/auth/login */
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+password');

  // Same message for unknown email and wrong password (prevents account enumeration)
  if (!user || !(await user.comparePassword(password))) throw ApiError.unauthorized('Incorrect email or password.');
  if (user.status === 'blocked') throw ApiError.forbidden('Your account has been blocked. Contact the clinic.');

  res.json({ success: true, token: signToken(user._id), user });
});

/** GET /api/auth/me - used by the client to restore the session after a page refresh. */
export const me = asyncHandler(async (req, res) => {
  res.json({ success: true, user: req.user });
});
