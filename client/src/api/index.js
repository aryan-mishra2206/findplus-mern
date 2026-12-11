import { http } from './client.js';

/** One function per REST endpoint, grouped by feature. */
export const authApi = {
  register: (data) => http.post('/auth/register', data),
  login: (data) => http.post('/auth/login', data),
  me: () => http.get('/auth/me'),
};

export const catalogApi = {
  specializations: () => http.get('/specializations'),
  doctors: (params, signal) => http.get('/doctors', params, signal),
  doctor: (id) => http.get(`/doctors/${id}`),
  slots: (id, date, signal) => http.get(`/doctors/${id}/slots`, { date }, signal),
  reviews: (id) => http.get(`/doctors/${id}/reviews`),
  recommend: (symptoms) => http.get('/recommend', { symptoms }),
};

export const appointmentApi = {
  book: (data) => http.post('/appointments', data),
  mine: () => http.get('/appointments/mine'),
  setStatus: (id, status) => http.patch(`/appointments/${id}/status`, { status }),
  review: (id, data) => http.post(`/appointments/${id}/review`, data),
};

export const doctorApi = {
  profile: () => http.get('/doctor/me'),
  updateProfile: (data) => http.put('/doctor/me', data),
  stats: () => http.get('/doctor/stats'),
  appointments: (params) => http.get('/doctor/appointments', params),
};

export const adminApi = {
  stats: () => http.get('/admin/stats'),
  doctors: () => http.get('/admin/doctors'),
  createDoctor: (data) => http.post('/admin/doctors', data),
  updateDoctor: (id, data) => http.put(`/admin/doctors/${id}`, data),
  toggleDoctor: (id) => http.patch(`/admin/doctors/${id}/toggle`),
  deleteDoctor: (id) => http.delete(`/admin/doctors/${id}`),
  patients: (params) => http.get('/admin/patients', params),
  togglePatient: (id) => http.patch(`/admin/patients/${id}/toggle`),
  appointments: (params) => http.get('/admin/appointments', params),
  deleteAppointment: (id) => http.delete(`/admin/appointments/${id}`),
};
