/**
 * Seeds the database with specializations, an admin, six doctors and a demo patient.
 * Usage:  npm run seed          (adds/updates demo data, keeps other data)
 *         npm run seed -- --reset   (wipes all collections first)
 */
import { env } from '../config/env.js';
import { connectDB, disconnectDB } from '../config/db.js';
import User from '../models/User.js';
import Doctor from '../models/Doctor.js';
import Patient from '../models/Patient.js';
import Specialization from '../models/Specialization.js';
import Appointment from '../models/Appointment.js';
import { addDays, nowInZone, weekdayOf } from '../utils/time.js';

const ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD || 'Admin@123';
const DOCTOR_PASSWORD = process.env.SEED_DOCTOR_PASSWORD || 'Doctor@123';
const PATIENT_PASSWORD = process.env.SEED_PATIENT_PASSWORD || 'Patient@123';

const specializations = [
  { name: 'Chest & Respiratory', description: 'Lungs, breathing and asthma care.', keywords: ['cough', 'breathing', 'breathless', 'asthma', 'wheezing', 'chest pain', 'chest', 'lungs', 'shortness of breath', 'phlegm'] },
  { name: 'Dentist', description: 'Teeth, gums and oral health.', keywords: ['tooth', 'teeth', 'toothache', 'gum', 'gums', 'cavity', 'dental', 'jaw', 'mouth', 'bleeding gums'] },
  { name: 'Stomach & Digestive', description: 'Stomach, liver and digestion.', keywords: ['stomach', 'acidity', 'vomiting', 'nausea', 'diarrhea', 'constipation', 'gas', 'bloating', 'abdominal', 'indigestion', 'stomach pain'] },
  { name: 'Infection & Viral', description: 'Fever, viral and seasonal infections.', keywords: ['fever', 'cold', 'flu', 'viral', 'infection', 'sore throat', 'throat', 'chills', 'body ache', 'dengue', 'malaria'] },
  { name: 'Physiotherapy', description: 'Muscle, joint and mobility recovery.', keywords: ['back pain', 'joint', 'knee', 'shoulder', 'neck', 'muscle', 'sprain', 'stiffness', 'posture', 'arthritis', 'spine'] },
  { name: 'Nutrition', description: 'Diet, weight and nutrition plans.', keywords: ['diet', 'weight', 'obesity', 'nutrition', 'underweight', 'cholesterol', 'diabetes', 'vitamin', 'deficiency', 'appetite'] },
  { name: 'General Physician', description: 'First point of care for any health concern.', keywords: ['headache', 'weakness', 'tired', 'fatigue', 'dizziness', 'checkup', 'blood pressure', 'sleep', 'general'] },
];

const doctors = [
  { name: 'Dr. Rohan Verma', email: 'doctor1@findplus.com', phone: '9000000001', spec: 'Chest & Respiratory', q: 'MBBS, MD (Pulmonology)', exp: 12, fee: 600, bio: 'Pulmonologist focused on asthma, COPD and long-term cough.' },
  { name: 'Dr. Priya Sharma', email: 'doctor2@findplus.com', phone: '9000000002', spec: 'Dentist', q: 'BDS, MDS', exp: 8, fee: 500, bio: 'Cosmetic and preventive dentistry for the whole family.' },
  { name: 'Dr. Amit Singh', email: 'doctor3@findplus.com', phone: '9000000003', spec: 'Stomach & Digestive', q: 'MBBS, DM (Gastro)', exp: 15, fee: 700, bio: 'Gastroenterologist treating acidity, liver and gut disorders.' },
  { name: 'Dr. Neha Gupta', email: 'doctor4@findplus.com', phone: '9000000004', spec: 'Infection & Viral', q: 'MBBS, MD (Medicine)', exp: 9, fee: 500, bio: 'Internal medicine specialist for fevers and seasonal infections.' },
  { name: 'Dr. Sanjay Mishra', email: 'doctor5@findplus.com', phone: '9000000005', spec: 'Physiotherapy', q: 'BPT, MPT', exp: 6, fee: 400, bio: 'Rehabilitation for back, neck and sports injuries.' },
  { name: 'Dr. Kavita Rao', email: 'doctor6@findplus.com', phone: '9000000006', spec: 'Nutrition', q: 'MSc Nutrition, RD', exp: 7, fee: 400, bio: 'Clinical dietitian creating practical, sustainable meal plans.' },
  { name: 'Dr. Arjun Nair', email: 'doctor7@findplus.com', phone: '9000000007', spec: 'General Physician', q: 'MBBS, MD (Family Medicine)', exp: 10, fee: 350, bio: 'Your first stop for check-ups and everyday health concerns.' },
];

async function seed() {
  const reset = process.argv.includes('--reset');
  await connectDB();

  if (env.isProd && !process.argv.includes('--force')) {
    console.error('[seed] Refusing to run in production without --force.');
    await disconnectDB();
    process.exit(1);
  }

  if (reset) {
    await Promise.all([User, Doctor, Patient, Specialization, Appointment].map((m) => m.deleteMany({})));
    console.log('[seed] Collections cleared.');
  }
  // Make sure indexes (unique email, unique slotKey) exist before inserting
  await Promise.all([User, Doctor, Patient, Specialization, Appointment].map((m) => m.syncIndexes()));

  const specByName = {};
  for (const s of specializations) {
    specByName[s.name] = await Specialization.findOneAndUpdate({ name: s.name }, s, { upsert: true, new: true, setDefaultsOnInsert: true });
  }

  const ensureUser = async (data) => {
    const existing = await User.findOne({ email: data.email });
    return existing || User.create(data);
  };

  await ensureUser({ name: 'Site Admin', email: 'admin@findplus.com', phone: '9000000000', password: ADMIN_PASSWORD, role: 'admin' });

  const docProfiles = [];
  for (const d of doctors) {
    const user = await ensureUser({ name: d.name, email: d.email, phone: d.phone, password: DOCTOR_PASSWORD, role: 'doctor' });
    let profile = await Doctor.findOne({ user: user._id });
    if (!profile) {
      profile = await Doctor.create({
        user: user._id, specialization: specByName[d.spec]._id, qualification: d.q, experienceYears: d.exp,
        consultationFee: d.fee, bio: d.bio,
      });
    }
    docProfiles.push(profile);
  }

  const patientUser = await ensureUser({ name: 'Demo Patient', email: 'patient@findplus.com', phone: '9111111111', password: PATIENT_PASSWORD, role: 'patient' });
  let patient = await Patient.findOne({ user: patientUser._id });
  if (!patient) patient = await Patient.create({ user: patientUser._id, gender: 'female', dateOfBirth: '1998-05-14', address: 'Lucknow, Uttar Pradesh' });

  // A few sample appointments so dashboards are not empty (skipped if any already exist)
  if (!(await Appointment.countDocuments())) {
    const today = nowInZone().date;
    const nextWorkday = (offset) => {
      let d = addDays(today, offset);
      while (weekdayOf(d) === 0) d = addDays(d, 1); // skip Sunday
      return d;
    };
    const samples = [
      { doctor: docProfiles[0], date: nextWorkday(1), time: '10:00', status: 'confirmed', reason: 'Cough for 5 days' },
      { doctor: docProfiles[3], date: nextWorkday(2), time: '11:30', status: 'pending', reason: 'Fever and body ache' },
      { doctor: docProfiles[1], date: nextWorkday(3), time: '15:00', status: 'pending', reason: 'Tooth cleaning' },
      { doctor: docProfiles[2], date: addDays(today, -6), time: '10:30', status: 'completed', reason: 'Acidity' },
    ];
    for (const s of samples) {
      await Appointment.create({ patient: patient._id, doctor: s.doctor._id, date: s.date, time: s.time, status: s.status, reason: s.reason });
    }
  }

  console.log('\n[seed] Done. Demo logins:');
  console.log(`   Admin   admin@findplus.com    / ${ADMIN_PASSWORD}`);
  console.log(`   Doctor  doctor1@findplus.com  / ${DOCTOR_PASSWORD}   (doctor1 ... doctor7)`);
  console.log(`   Patient patient@findplus.com  / ${PATIENT_PASSWORD}`);
  console.log('   Change these passwords before deploying anywhere public.\n');
  await disconnectDB();
}

seed().catch(async (err) => {
  console.error('[seed] Failed:', err);
  await disconnectDB().catch(() => {});
  process.exit(1);
});
