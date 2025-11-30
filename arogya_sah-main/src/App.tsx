import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import { Layout } from './components/Layout';
import { Login } from './components/Auth/Login';
import { Signup } from './components/Auth/Signup';
import { DoctorLogin } from './components/Auth/DoctorLogin';
import { DoctorSignup } from './components/Auth/DoctorSignup';
import { Dashboard } from './components/Dashboard/Dashboard';
import { CarePartnerDashboard } from './components/CarePartner/CarePartnerDashboard';
import { CarePartnerLogin } from './components/Auth/CarePartnerLogin';
import { DoctorDashboard } from './components/Doctor/DoctorDashboard';
import { CalendarView } from './components/Calendar/CalendarView';
import { TracksView } from './components/Tracks/TracksView';
import { AddTrackView } from './components/AddTrack/AddTrackView';
import { ChatView } from './components/Chat/ChatView';
import { SettingsView } from './components/Settings/SettingsView';
import { DailyCheckInModal } from './components/Modals/DailyCheckInModal';
import { AddAppointmentView } from './components/Doctor/AddAppointmentView';
import { PatientListView } from './components/Doctor/PatientListView';
import { FollowUpVisitView } from './components/Doctor/FollowUpVisitView';
import { EditPrescriptionView } from './components/Doctor/EditPrescriptionView';
import { PatientDetailView } from './components/Doctor/PatientDetailView';

function ProtectedRoute({ children, isDoctorRoute = false, isCarePartnerRoute = false }: { children: React.ReactNode, isDoctorRoute?: boolean, isCarePartnerRoute?: boolean }) {
  const { state } = useApp();
  if (!state.isAuthenticated) {
    return <Navigate to="/login" />;
  }
  if (isDoctorRoute && state.user?.userType !== 'doctor') {
    return <Navigate to="/dashboard" />;
  }
  // Allow doctors to access general routes like /settings without being redirected
  // Keep patient-only routes guarded via isDoctorRoute flags elsewhere
  if (isCarePartnerRoute && state.user?.userType !== 'carePartner') {
    return <Navigate to="/care-partner/login" />;
  }
  if (!isDoctorRoute && !isCarePartnerRoute && state.user?.userType === 'carePartner') {
    return <Navigate to="/care-partner/dashboard" />;
  }
  return <Layout>{children}</Layout>;
}

function AppRoutes() {
  const { state } = useApp();

  return (
    <Router>
      <Routes>
        <Route
          path="/login"
          element={state.isAuthenticated ?
            (state.user?.userType === 'doctor' ? <Navigate to="/doctor/dashboard" /> : <Navigate to="/dashboard" />)
            : <Login />}
        />
        <Route
          path="/care-partner/login"
          element={state.isAuthenticated && state.user?.userType === 'carePartner' ? <Navigate to="/care-partner/dashboard" /> : <CarePartnerLogin />}
        />
        <Route
          path="/signup"
          element={state.isAuthenticated ? <Navigate to="/dashboard" /> : <Signup />}
        />
        <Route
          path="/doctor/login"
          element={state.isAuthenticated && state.user?.userType === 'doctor' ? <Navigate to="/doctor/dashboard" /> : <DoctorLogin />}
        />
        <Route
          path="/doctor/signup"
          element={state.isAuthenticated && state.user?.userType === 'doctor' ? <Navigate to="/doctor/dashboard" /> : <DoctorSignup />}
        />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/doctor/dashboard"
          element={
            <ProtectedRoute isDoctorRoute>
              <DoctorDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/care-partner/dashboard"
          element={
            <ProtectedRoute isCarePartnerRoute>
              <CarePartnerDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/doctor/visit/:appointmentId"
          element={
            <ProtectedRoute isDoctorRoute>
              <FollowUpVisitView />
            </ProtectedRoute>
          }
        />
        <Route
          path="/doctor/prescription/:trackId/edit"
          element={
            <ProtectedRoute isDoctorRoute>
              <EditPrescriptionView />
            </ProtectedRoute>
          }
        />
        <Route
          path="/doctor/patients"
          element={
            <ProtectedRoute isDoctorRoute>
              <PatientListView />
            </ProtectedRoute>
          }
        />
        <Route
          path="/doctor/patient/:patientId"
          element={
            <ProtectedRoute isDoctorRoute>
              <PatientDetailView />
            </ProtectedRoute>
          }
        />
        <Route
          path="/calendar"
          element={
            <ProtectedRoute>
              <CalendarView />
            </ProtectedRoute>
          }
        />
        <Route
          path="/tracks"
          element={
            <ProtectedRoute>
              <TracksView />
            </ProtectedRoute>
          }
        />
        <Route
          path="/add-track"
          element={
            <ProtectedRoute isDoctorRoute>
              <AddTrackView />
            </ProtectedRoute>
          }
        />
        <Route
          path="/doctor/add-appointment"
          element={
            <ProtectedRoute isDoctorRoute>
              <AddAppointmentView />
            </ProtectedRoute>
          }
        />
        <Route
          path="/chat"
          element={
            <ProtectedRoute>
              <ChatView />
            </ProtectedRoute>
          }
        />
        <Route
          path="/settings"
          element={
            <ProtectedRoute>
              <SettingsView />
            </ProtectedRoute>
          }
        />
        <Route
          path="/doctor/settings"
          element={
            <ProtectedRoute isDoctorRoute>
              <SettingsView />
            </ProtectedRoute>
          }
        />
        <Route
          path="/care-partner/settings"
          element={
            <ProtectedRoute isCarePartnerRoute>
              <SettingsView />
            </ProtectedRoute>
          }
        />
        <Route path="/" element={<Navigate to="/login" />} />
      </Routes>

      {state.isAuthenticated && state.user?.userType === 'patient' && <DailyCheckInModal />}
    </Router>
  );
}

function App() {
  return (
    <AppProvider>
      <AppRoutes />
    </AppProvider>
  );
}

export default App;
