import { z } from 'zod';
import { isValidDate } from '../utils/time.js';

const name = z.string().trim().min(2, 'Name must be at least 2 characters').max(60, 'Name is too long');
const email = z.string().trim().toLowerCase().email('Enter a valid email address');
const phone = z.string().trim().regex(/^[0-9]{10}$/, 'Phone number must be 10 digits');
const password = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .regex(/[A-Za-z]/, 'Password needs at least one letter')
  .regex(/[0-9]/, 'Password needs at least one number');
const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use HH:mm format');
const dateStr = z.string().refine(isValidDate, 'Enter a valid date (YYYY-MM-DD)');
const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');

export const registerSchema = z
  .object({
    name,
    email,
    phone,
    gender: z.enum(['male', 'female', 'other'], { errorMap: () => ({ message: 'Choose a gender' }) }),
    dateOfBirth: z.union([z.literal(''), dateStr]).optional().default(''),
    address: z.string().trim().max(255).optional().default(''),
    password,
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, { path: ['confirmPassword'], message: 'Passwords do not match' })
  .refine((d) => !d.dateOfBirth || d.dateOfBirth <= new Date().toISOString().slice(0, 10), {
    path: ['dateOfBirth'],
    message: 'Date of birth cannot be in the future',
  });

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Password is required'),
});

export const bookingSchema = z.object({
  doctorId: objectId,
  date: dateStr,
  time: hhmm,
  reason: z.string().trim().max(255, 'Reason is too long (max 255 characters)').optional().default(''),
});

export const statusSchema = z.object({
  status: z.enum(['confirmed', 'completed', 'cancelled'], {
    errorMap: () => ({ message: 'Status must be confirmed, completed or cancelled' }),
  }),
});

export const reviewSchema = z.object({
  rating: z.number().int().min(1, 'Choose a rating').max(5, 'Rating is at most 5'),
  feedback: z.string().trim().max(400, 'Feedback is too long (max 400 characters)').optional().default(''),
});

const workingDays = z
  .array(z.number().int().min(0).max(6))
  .min(1, 'Choose at least one working day')
  .transform((d) => [...new Set(d)].sort());

const availability = {
  availableFrom: hhmm,
  availableTo: hhmm,
  workingDays,
};
const timeOrder = (d) => d.availableFrom < d.availableTo;
const timeOrderMsg = { path: ['availableTo'], message: 'End time must be after start time' };

export const doctorCreateSchema = z
  .object({
    name,
    email,
    phone,
    password,
    specialization: objectId,
    qualification: z.string().trim().max(120).optional().default(''),
    experienceYears: z.coerce.number().int().min(0, 'Cannot be negative').max(70),
    consultationFee: z.coerce.number().min(0, 'Cannot be negative'),
    photo: z.union([z.literal(''), z.string().url('Enter a valid image URL')]).optional().default(''),
    bio: z.string().trim().max(500).optional().default(''),
    ...availability,
  })
  .refine(timeOrder, timeOrderMsg);

export const doctorUpdateSchema = z
  .object({
    name,
    phone,
    specialization: objectId,
    qualification: z.string().trim().max(120).optional().default(''),
    experienceYears: z.coerce.number().int().min(0).max(70),
    consultationFee: z.coerce.number().min(0),
    photo: z.union([z.literal(''), z.string().url('Enter a valid image URL')]).optional().default(''),
    bio: z.string().trim().max(500).optional().default(''),
    ...availability,
  })
  .refine(timeOrder, timeOrderMsg);

export const doctorSelfSchema = z
  .object({
    bio: z.string().trim().max(500).optional().default(''),
    ...availability,
  })
  .refine(timeOrder, timeOrderMsg);
