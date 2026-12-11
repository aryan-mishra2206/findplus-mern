import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import { GuestRoute, ProtectedRoute } from './components/ProtectedRoute.jsx';
import Spinner from './components/Spinner.jsx';
import Home from './pages/Home.jsx';
import Doctors from './pages/Doctors.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import NotFound from './pages/NotFound.jsx';

// Role-specific areas are code-split: a patient never downloads the admin code
const PatientDashboard = lazy(() => import('./pages/patient/PatientDashboard.jsx'));
const BookAppointment = lazy(() => import('./pages/patient/BookAppointment.jsx'));
const DoctorDashboard = lazy(() => import('./pages/doctor/DoctorDashboard.jsx'));
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard.jsx'));
const ManageDoctors = lazy(() => import('./pages/admin/ManageDoctors.jsx'));
const ManagePatients = lazy(() => import('./pages/admin/ManagePatients.jsx'));
const ManageAppointments = lazy(() => import('./pages/admin/ManageAppointments.jsx'));

export default function App() {
  return (
    <Suspense fallback={<Spinner className="min-h-[60vh]" />}>
      <Routes>
        <Route element={<Layout />}>
          {/* Public */}
          <Route index element={<Home />} />
          <Route path="doctors" element={<Doctors />} />

          {/* Guests only */}
          <Route element={<GuestRoute />}>
            <Route path="login" element={<Login />} />
            <Route path="register" element={<Register />} />
          </Route>

          {/* Protected: patient */}
          <Route element={<ProtectedRoute roles={['patient']} />}>
            <Route path="patient" element={<PatientDashboard />} />
            <Route path="book" element={<BookAppointment />} />
          </Route>

          {/* Protected: doctor */}
          <Route element={<ProtectedRoute roles={['doctor']} />}>
            <Route path="doctor" element={<DoctorDashboard />} />
          </Route>

          {/* Protected: admin */}
          <Route element={<ProtectedRoute roles={['admin']} />}>
            <Route path="admin" element={<AdminDashboard />} />
            <Route path="admin/doctors" element={<ManageDoctors />} />
            <Route path="admin/patients" element={<ManagePatients />} />
            <Route path="admin/appointments" element={<ManageAppointments />} />
          </Route>

          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
