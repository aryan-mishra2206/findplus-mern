import mongoose from 'mongoose';

const specializationSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true, trim: true },
  description: { type: String, default: '' },
  // Symptom words used by the "Find the right doctor" recommender.
  keywords: { type: [String], default: [] },
});

export default mongoose.model('Specialization', specializationSchema);
