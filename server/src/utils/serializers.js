/** Helpers that shape Mongoose documents into the flat JSON the React client uses. */

export const appointmentPopulate = [
  { path: 'doctor', populate: [{ path: 'user', select: 'name phone' }, { path: 'specialization', select: 'name' }] },
  { path: 'patient', populate: { path: 'user', select: 'name phone email' } },
];

export function serializeAppointment(a) {
  const doc = a.doctor;
  const pat = a.patient;
  return {
    id: a._id,
    reference: a.reference,
    date: a.date,
    time: a.time,
    reason: a.reason,
    status: a.status,
    rating: a.rating || null,
    feedback: a.feedback || '',
    createdAt: a.createdAt,
    doctor: doc && {
      id: doc._id,
      name: doc.user?.name || 'Unknown doctor',
      specialization: doc.specialization?.name || '',
      consultationFee: doc.consultationFee,
    },
    patient: pat && {
      id: pat._id,
      name: pat.user?.name || 'Unknown patient',
      phone: pat.user?.phone || '',
      email: pat.user?.email || '',
      gender: pat.gender,
    },
  };
}

export function serializeDoctor(d, { includePrivate = false } = {}) {
  const u = d.user;
  return {
    id: d._id,
    userId: u?._id,
    name: u?.name || '',
    ...(includePrivate ? { email: u?.email, phone: u?.phone, accountStatus: u?.status } : {}),
    specialization: d.specialization && { id: d.specialization._id, name: d.specialization.name },
    qualification: d.qualification,
    experienceYears: d.experienceYears,
    consultationFee: d.consultationFee,
    photo: d.photo,
    bio: d.bio,
    availableFrom: d.availableFrom,
    availableTo: d.availableTo,
    workingDays: d.workingDays,
    ratingAvg: d.ratingAvg,
    ratingCount: d.ratingCount,
  };
}

export const doctorPopulate = [
  { path: 'user', select: 'name email phone status' },
  { path: 'specialization', select: 'name' },
];

export function pageMeta(total, page, limit) {
  return { total, page, limit, pages: Math.max(1, Math.ceil(total / limit)) };
}

export function parsePaging(query, defaultLimit = 10) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(query.limit, 10) || defaultLimit));
  return { page, limit, skip: (page - 1) * limit };
}

/** Escapes user input before it is used inside a RegExp (prevents regex injection). */
export const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
