import mongoose from 'mongoose';

const patientSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    gender: { type: String, enum: ['male', 'female', 'other'], default: 'other' },
    dateOfBirth: { type: String, default: '' }, // YYYY-MM-DD
    address: { type: String, default: '', maxlength: 255 },
  },
  { timestamps: true }
);

export default mongoose.model('Patient', patientSchema);
