/**
 * API integration tests (Node's built-in test runner).
 * Needs MONGODB_URI_TEST pointing at a SEPARATE database - it is wiped before the run.
 *   MONGODB_URI_TEST=mongodb://127.0.0.1:27017/findplus_test npm test
 */
import { before, after, describe, it } from 'node:test';
import assert from 'node:assert/strict';

process.env.NODE_ENV = 'test';
process.env.MONGODB_URI = process.env.MONGODB_URI_TEST || process.env.MONGODB_URI || 'x';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret-test-secret-123';
process.env.AUTH_RATE_LIMIT = '1000';

const { connectDB, disconnectDB } = await import('../src/config/db.js');
const { createApp } = await import('../src/app.js');
const { default: User } = await import('../src/models/User.js');
const { default: Doctor } = await import('../src/models/Doctor.js');
const { default: Patient } = await import('../src/models/Patient.js');
const { default: Specialization } = await import('../src/models/Specialization.js');
const { default: Appointment } = await import('../src/models/Appointment.js');
const { addDays, nowInZone, weekdayOf } = await import('../src/utils/time.js');

let server;
let base;
const state = {};

const call = async (method, path, { token, body } = {}) => {
  const res = await fetch(`${base}/api${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, body: await res.json() };
};

/** Next working day (Mon-Sat) at least `min` days ahead */
function workday(min = 2) {
  let d = addDays(nowInZone().date, min);
  while (weekdayOf(d) === 0) d = addDays(d, 1);
  return d;
}

before(async () => {
  await connectDB(process.env.MONGODB_URI);
  await Promise.all([User, Doctor, Patient, Specialization, Appointment].map((m) => m.deleteMany({})));
  await Promise.all([User, Doctor, Patient, Specialization, Appointment].map((m) => m.syncIndexes()));

  const spec = await Specialization.create({ name: 'Dentist', keywords: ['tooth', 'toothache', 'gum'] });
  await Specialization.create({ name: 'General Physician', keywords: ['headache'] });
  await User.create({ name: 'Admin', email: 'admin@test.com', phone: '9000000000', password: 'Admin@1234', role: 'admin' });
  const dUser = await User.create({ name: 'Dr Test', email: 'doc@test.com', phone: '9000000001', password: 'Doctor@123', role: 'doctor' });
  const dUser2 = await User.create({ name: 'Dr Other', email: 'doc2@test.com', phone: '9000000002', password: 'Doctor@123', role: 'doctor' });
  state.doctor = await Doctor.create({ user: dUser._id, specialization: spec._id, consultationFee: 500 });
  state.doctor2 = await Doctor.create({ user: dUser2._id, specialization: spec._id, consultationFee: 300 });

  server = createApp().listen(0);
  base = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  server?.close();
  await disconnectDB();
});

describe('Auth & validation', () => {
  it('rejects an invalid signup with field errors (422)', async () => {
    const r = await call('POST', '/auth/register', { body: { name: 'A', email: 'bad', phone: '123', gender: 'male', password: 'short', confirmPassword: 'x' } });
    assert.equal(r.status, 422);
    assert.ok(r.body.errors.name && r.body.errors.email && r.body.errors.phone && r.body.errors.password);
  });

  it('registers a patient and logs in', async () => {
    const reg = await call('POST', '/auth/register', {
      body: { name: 'Pat One', email: 'pat@test.com', phone: '9111111111', gender: 'female', password: 'Patient@123', confirmPassword: 'Patient@123' },
    });
    assert.equal(reg.status, 201);
    assert.equal(reg.body.user.role, 'patient');
    assert.equal(reg.body.user.password, undefined, 'password hash must never be returned');

    const dup = await call('POST', '/auth/register', {
      body: { name: 'Pat One', email: 'PAT@test.com', phone: '9111111111', gender: 'female', password: 'Patient@123', confirmPassword: 'Patient@123' },
    });
    assert.equal(dup.status, 409);

    const login = await call('POST', '/auth/login', { body: { email: 'pat@test.com', password: 'Patient@123' } });
    assert.equal(login.status, 200);
    state.patient = login.body.token;

    const bad = await call('POST', '/auth/login', { body: { email: 'pat@test.com', password: 'wrong-pass1' } });
    assert.equal(bad.status, 401);
  });

  it('cannot self-register as admin (role in body is ignored)', async () => {
    const r = await call('POST', '/auth/register', {
      body: { name: 'Sneaky', email: 'sneaky@test.com', phone: '9222222222', gender: 'male', role: 'admin', password: 'Patient@123', confirmPassword: 'Patient@123' },
    });
    assert.equal(r.status, 201);
    assert.equal(r.body.user.role, 'patient');
  });

  it('logs in doctor and admin', async () => {
    state.docTok = (await call('POST', '/auth/login', { body: { email: 'doc@test.com', password: 'Doctor@123' } })).body.token;
    state.doc2Tok = (await call('POST', '/auth/login', { body: { email: 'doc2@test.com', password: 'Doctor@123' } })).body.token;
    state.admin = (await call('POST', '/auth/login', { body: { email: 'admin@test.com', password: 'Admin@1234' } })).body.token;
    assert.ok(state.docTok && state.doc2Tok && state.admin);
  });

  it('protects routes: 401 without token, 403 for wrong role', async () => {
    assert.equal((await call('GET', '/appointments/mine')).status, 401);
    assert.equal((await call('GET', '/admin/stats', { token: state.patient })).status, 403);
    assert.equal((await call('GET', '/admin/stats', { token: state.docTok })).status, 403);
    assert.equal((await call('GET', '/doctor/appointments', { token: state.patient })).status, 403);
    assert.equal((await call('GET', '/admin/stats', { token: 'garbage' })).status, 401);
  });
});

describe('Catalogue', () => {
  it('lists doctors and specializations publicly', async () => {
    const d = await call('GET', '/doctors');
    assert.equal(d.body.data.length, 2);
    assert.ok(d.body.data[0].specialization.name);
    const s = await call('GET', '/specializations');
    assert.equal(s.body.data.length, 2);
  });

  it('rejects a malformed id with 400', async () => {
    assert.equal((await call('GET', '/doctors/not-an-id')).status, 400);
  });

  it('recommends a specialization from symptoms', async () => {
    const r = await call('GET', '/recommend?symptoms=' + encodeURIComponent('bad toothache and gum bleeding'));
    assert.equal(r.status, 200);
    assert.equal(r.body.data[0].specialization.name, 'Dentist');
    assert.equal((await call('GET', '/recommend?symptoms=a')).status, 400);
  });
});

describe('Booking', () => {
  it('returns free slots and marks a day off', async () => {
    const date = workday(2);
    const r = await call('GET', `/doctors/${state.doctor._id}/slots?date=${date}`);
    assert.equal(r.body.open, true);
    assert.ok(r.body.slots.includes('09:00') && r.body.slots.includes('16:30'));
    assert.ok(!r.body.slots.includes('17:00'));

    let sunday = addDays(nowInZone().date, 1);
    while (weekdayOf(sunday) !== 0) sunday = addDays(sunday, 1);
    const off = await call('GET', `/doctors/${state.doctor._id}/slots?date=${sunday}`);
    assert.equal(off.body.reason, 'day-off');
  });

  it('books a slot, then blocks double booking', async () => {
    const date = workday(2);
    const ok = await call('POST', '/appointments', { token: state.patient, body: { doctorId: String(state.doctor._id), date, time: '10:00', reason: 'Toothache' } });
    assert.equal(ok.status, 201);
    assert.match(ok.body.data.reference, /^FP-[0-9A-F]{8}$/);
    state.appt = ok.body.data.id;

    const dup = await call('POST', '/appointments', { token: state.patient, body: { doctorId: String(state.doctor._id), date, time: '10:00' } });
    assert.equal(dup.status, 409);

    const slots = await call('GET', `/doctors/${state.doctor._id}/slots?date=${date}`);
    assert.ok(!slots.body.slots.includes('10:00'));
  });

  it('prevents double booking under concurrent requests', async () => {
    const date = workday(3);
    const payload = { doctorId: String(state.doctor2._id), date, time: '11:00' };
    // second patient
    await call('POST', '/auth/register', { body: { name: 'Pat Two', email: 'pat2@test.com', phone: '9333333333', gender: 'male', password: 'Patient@123', confirmPassword: 'Patient@123' } });
    const t2 = (await call('POST', '/auth/login', { body: { email: 'pat2@test.com', password: 'Patient@123' } })).body.token;
    const results = await Promise.all([
      call('POST', '/appointments', { token: state.patient, body: payload }),
      call('POST', '/appointments', { token: t2, body: payload }),
    ]);
    const codes = results.map((r) => r.status).sort();
    assert.deepEqual(codes, [201, 409]);
  });

  it('rejects past dates, off-grid times and non-patients', async () => {
    const past = await call('POST', '/appointments', { token: state.patient, body: { doctorId: String(state.doctor._id), date: '2020-01-01', time: '10:00' } });
    assert.equal(past.status, 409);
    const grid = await call('POST', '/appointments', { token: state.patient, body: { doctorId: String(state.doctor._id), date: workday(2), time: '10:15' } });
    assert.equal(grid.status, 409);
    const doc = await call('POST', '/appointments', { token: state.docTok, body: { doctorId: String(state.doctor._id), date: workday(2), time: '12:00' } });
    assert.equal(doc.status, 403);
    const invalid = await call('POST', '/appointments', { token: state.patient, body: { doctorId: 'x', date: 'nope', time: '25:00' } });
    assert.equal(invalid.status, 422);
  });

  it('patient sees only their own appointments', async () => {
    const mine = await call('GET', '/appointments/mine', { token: state.patient });
    assert.ok(mine.body.data.length >= 1);
    assert.ok(mine.body.data.every((a) => a.patient.email === 'pat@test.com'));
  });
});

describe('Roles & status flow', () => {
  it("a doctor cannot touch another doctor's appointment", async () => {
    const r = await call('PATCH', `/appointments/${state.appt}/status`, { token: state.doc2Tok, body: { status: 'confirmed' } });
    assert.equal(r.status, 403);
    const list = await call('GET', '/doctor/appointments', { token: state.doc2Tok });
    assert.ok(list.body.data.every((a) => String(a.doctor.id) === String(state.doctor2._id)));
  });

  it('doctor confirms and completes; patient then rates', async () => {
    const pat = await call('PATCH', `/appointments/${state.appt}/status`, { token: state.patient, body: { status: 'confirmed' } });
    assert.equal(pat.status, 403, 'patients can only cancel');

    assert.equal((await call('PATCH', `/appointments/${state.appt}/status`, { token: state.docTok, body: { status: 'confirmed' } })).body.data.status, 'confirmed');

    const early = await call('POST', `/appointments/${state.appt}/review`, { token: state.patient, body: { rating: 5 } });
    assert.equal(early.status, 400, 'cannot rate before completion');

    assert.equal((await call('PATCH', `/appointments/${state.appt}/status`, { token: state.docTok, body: { status: 'completed' } })).body.data.status, 'completed');
    assert.equal((await call('PATCH', `/appointments/${state.appt}/status`, { token: state.docTok, body: { status: 'cancelled' } })).status, 400, 'completed is final');

    const rev = await call('POST', `/appointments/${state.appt}/review`, { token: state.patient, body: { rating: 4, feedback: 'Great' } });
    assert.equal(rev.status, 200);
    assert.equal((await call('POST', `/appointments/${state.appt}/review`, { token: state.patient, body: { rating: 4 } })).status, 409);

    const d = await call('GET', `/doctors/${state.doctor._id}`);
    assert.equal(d.body.data.ratingAvg, 4);
    assert.equal(d.body.data.ratingCount, 1);
  });

  it('cancelling frees the slot for re-booking', async () => {
    const date = workday(4);
    const b = await call('POST', '/appointments', { token: state.patient, body: { doctorId: String(state.doctor._id), date, time: '14:00' } });
    const c = await call('PATCH', `/appointments/${b.body.data.id}/status`, { token: state.patient, body: { status: 'cancelled' } });
    assert.equal(c.body.data.status, 'cancelled');
    const again = await call('POST', '/appointments', { token: state.patient, body: { doctorId: String(state.doctor._id), date, time: '14:00' } });
    assert.equal(again.status, 201);
  });

  it('doctor stats and availability update', async () => {
    const s = await call('GET', '/doctor/stats', { token: state.docTok });
    assert.equal(s.status, 200);
    assert.equal(typeof s.body.data.pending, 'number');
    const bad = await call('PUT', '/doctor/me', { token: state.docTok, body: { availableFrom: '18:00', availableTo: '09:00', workingDays: [1] } });
    assert.equal(bad.status, 422);
    const ok = await call('PUT', '/doctor/me', { token: state.docTok, body: { availableFrom: '08:00', availableTo: '12:00', workingDays: [1, 2, 3, 4, 5, 6, 6], bio: 'Hi' } });
    assert.equal(ok.status, 200);
    assert.deepEqual(ok.body.data.workingDays, [1, 2, 3, 4, 5, 6]);
  });
});

describe('Admin', () => {
  it('returns dashboard stats', async () => {
    const r = await call('GET', '/admin/stats', { token: state.admin });
    assert.equal(r.status, 200);
    assert.equal(r.body.data.doctors, 2);
    assert.equal(r.body.data.next7Days.length, 7);
  });

  it('creates, edits, blocks and deletes a doctor', async () => {
    const spec = (await call('GET', '/specializations')).body.data[0].id;
    const body = {
      name: 'Dr New', email: 'new@test.com', phone: '9444444444', password: 'Doctor@123', specialization: spec,
      qualification: 'MBBS', experienceYears: 3, consultationFee: 250, availableFrom: '10:00', availableTo: '14:00', workingDays: [1, 2, 3],
    };
    const created = await call('POST', '/admin/doctors', { token: state.admin, body });
    assert.equal(created.status, 201);
    const id = created.body.data.id;

    assert.equal((await call('POST', '/admin/doctors', { token: state.admin, body })).status, 409);
    assert.equal((await call('POST', '/admin/doctors', { token: state.admin, body: { ...body, email: 'x@test.com', availableTo: '09:00' } })).status, 422);

    const upd = await call('PUT', `/admin/doctors/${id}`, { token: state.admin, body: { ...body, name: 'Dr Renamed', consultationFee: 300 } });
    assert.equal(upd.body.data.name, 'Dr Renamed');

    await call('PATCH', `/admin/doctors/${id}/toggle`, { token: state.admin });
    assert.equal((await call('GET', '/doctors')).body.data.length, 2, 'blocked doctor hidden from public list');
    const blockedLogin = await call('POST', '/auth/login', { body: { email: 'new@test.com', password: 'Doctor@123' } });
    assert.equal(blockedLogin.status, 403);

    assert.equal((await call('DELETE', `/admin/doctors/${id}`, { token: state.admin })).status, 200);
    assert.equal((await call('GET', '/admin/doctors', { token: state.admin })).body.data.length, 2);
  });

  it('lists patients and filtered appointments with pagination meta', async () => {
    const p = await call('GET', '/admin/patients', { token: state.admin });
    assert.ok(p.body.data.length >= 2 && p.body.meta.total >= 2);
    const a = await call('GET', '/admin/appointments?status=completed&limit=5', { token: state.admin });
    assert.ok(a.body.data.every((x) => x.status === 'completed'));
    assert.equal(a.body.meta.page, 1);
  });

  it('blocks a patient, whose token stops working immediately', async () => {
    const list = (await call('GET', '/admin/patients?q=Pat%20Two', { token: state.admin })).body.data;
    await call('PATCH', `/admin/patients/${list[0].id}/toggle`, { token: state.admin });
    const t2 = await call('POST', '/auth/login', { body: { email: 'pat2@test.com', password: 'Patient@123' } });
    assert.equal(t2.status, 403);
  });

  it('returns 404 JSON for unknown API routes', async () => {
    const r = await call('GET', '/nope');
    assert.equal(r.status, 404);
    assert.equal(r.body.success, false);
  });
});
