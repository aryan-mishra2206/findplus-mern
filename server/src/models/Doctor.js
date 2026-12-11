import mongoose from 'mongoose';

const hhmm = /^([01]\d|2[0-3]):[0-5]\d$/;

const doctorSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    specialization: { type: mongoose.Schema.Types.ObjectId, ref: 'Specialization', required: true, index: true },
    qualification: { type: String, default: '', maxlength: 120 },
    experienceYears: { type: Number, default: 0, min: 0, max: 70 },
    consultationFee: { type: Number, default: 0, min: 0 },
    photo: { type: String, default: '' }, // optional image URL; the UI falls back to initials
    bio: { type: String, default: '', maxlength: 500 },
    availableFrom: { type: String, default: '09:00', match: hhmm },
    availableTo: { type: String, default: '17:00', match: hhmm },
    workingDays: { type: [Number], default: [1, 2, 3, 4, 5, 6] }, // 0 = Sunday
    ratingAvg: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export default mongoose.model('Doctor', doctorSchema);
