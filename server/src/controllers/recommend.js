import Specialization from '../models/Specialization.js';
import Doctor from '../models/Doctor.js';
import { asyncHandler, ApiError } from '../utils/ApiError.js';
import { doctorPopulate, serializeDoctor } from '../utils/serializers.js';

const tokenize = (text) => text.toLowerCase().replace(/[^a-z\s]/g, ' ').split(/\s+/).filter(Boolean);

/**
 * GET /api/recommend?symptoms=cough fever
 * Smart doctor finder: scores every specialization by how many of its symptom keywords appear in the
 * text the patient typed, then returns the best matches with their top-rated doctors.
 * This is guidance for choosing a department, NOT a diagnosis.
 */
export const recommend = asyncHandler(async (req, res) => {
  const text = String(req.query.symptoms || '').trim();
  if (text.length < 3) throw ApiError.badRequest('Describe your symptoms in a few words (for example: "cough and chest pain").');
  if (text.length > 300) throw ApiError.badRequest('Please keep the description under 300 characters.');

  const words = tokenize(text);
  const phrase = ` ${words.join(' ')} `;
  const specs = await Specialization.find();

  const scored = specs
    .map((s) => {
      const matched = s.keywords.filter((k) => {
        const kw = k.toLowerCase();
        return kw.includes(' ') ? phrase.includes(` ${kw} `) : words.includes(kw) || words.includes(`${kw}s`);
      });
      return { spec: s, matched };
    })
    .filter((x) => x.matched.length)
    .sort((a, b) => b.matched.length - a.matched.length)
    .slice(0, 3);

  // Fall back to a General Physician when nothing matches
  let results = scored;
  if (!results.length) {
    const gp = specs.find((s) => /general/i.test(s.name));
    results = gp ? [{ spec: gp, matched: [] }] : [];
  }

  const data = [];
  for (const { spec, matched } of results) {
    const docs = await Doctor.find({ specialization: spec._id }).populate(doctorPopulate);
    const active = docs
      .filter((d) => d.user?.status === 'active')
      .sort((a, b) => b.ratingAvg - a.ratingAvg || b.experienceYears - a.experienceYears)
      .slice(0, 3);
    data.push({
      specialization: { id: spec._id, name: spec.name, description: spec.description },
      matched,
      doctors: active.map((d) => serializeDoctor(d)),
    });
  }

  res.json({
    success: true,
    fallback: !scored.length,
    data,
    disclaimer: 'This is a guide to choosing a department, not a medical diagnosis. In an emergency call 112 immediately.',
  });
});
