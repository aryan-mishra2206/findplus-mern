import mongoose from 'mongoose';
import crypto from 'crypto';

export const STATUSES = ['pending', 'confirmed', 'completed', 'cancelled'];

const appointmentSchema = new mongoose.Schema(
  {
    reference: { type: String, unique: true },
    patient: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', required: true, index: true },
    doctor: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor', required: true, index: true },
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/, index: true }, // YYYY-MM-DD
    time: { type: String, required: true, match: /^([01]\d|2[0-3]):[0-5]\d$/ }, // HH:mm
    reason: { type: String, default: '', maxlength: 255, trim: true },
    status: { type: String, enum: STATUSES, default: 'pending', index: true },
    // Patient feedback after a completed visit
    rating: { type: Number, min: 1, max: 5 },
    feedback: { type: String, maxlength: 400, trim: true },
    // Unique only while the appointment is active -> the database itself prevents double booking.
    slotKey: { type: String, unique: true, sparse: true },
  },
  { timestamps: true }
);

appointmentSchema.pre('validate', function setDerived(next) {
  if (!this.reference) this.reference = `FP-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
  this.slotKey = this.status === 'cancelled' ? undefined : `${this.doctor}_${this.date}_${this.time}`;
  next();
});

appointmentSchema.index({ doctor: 1, date: 1 });

export default mongoose.model('Appointment', appointmentSchema);
