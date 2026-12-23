import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LoadingSpinner } from './components/common/LoadingSpinner';
import { AppLayout } from './components/layout/AppLayout';
import { LoginPage } from './pages/Login/LoginPage';
import { RegisterPage } from './pages/Register/RegisterPage';
import { ForgotPasswordPage } from './pages/Login/ForgotPasswordPage';
import { OnboardingPage } from './pages/Onboarding/OnboardingPage';
import { ProfilePage } from './pages/Profile/ProfilePage';
import { SettingsPage } from './pages/Settings/SettingsPage';
import { DashboardPage } from './pages/Dashboard/DashboardPage';
import { MyBabyPage } from './pages/MyBaby/MyBabyPage';
import { BabyVoicePage } from './pages/BabyVoice/BabyVoicePage';
import { BabyMovementsPage } from './pages/BabyMovements/BabyMovementsPage';
import { CareWellnessPage } from './pages/CareWellness/CareWellnessPage';
import { WhatShouldIDoPage } from './pages/WhatShouldIDo/WhatShouldIDoPage';
import { MyReportsPage } from './pages/Reports/MyReportsPage';
import { FamilyJourneyPage } from './pages/FamilyJourney/FamilyJourneyPage';
import { AppointmentsPage } from './pages/Appointments/AppointmentsPage';
import { LearningCentrePage } from './pages/LearningCentre/LearningCentrePage';

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, isLoading } = useAuth();
  if (isLoading) return <LoadingSpinner />;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <>{children}</>;
};

const PublicOnlyRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, isLoading, profile } = useAuth();
  if (isLoading) return <LoadingSpinner />;
  if (isAuthenticated) {
    return <Navigate to={profile?.onboarding_completed ? '/dashboard' : '/onboarding'} replace />;
  }
  return <>{children}</>;
};

function AppRoutes() {
  return (
    <Routes>
      <Route
        path="/login"
        element={
          <PublicOnlyRoute>
            <LoginPage />
          </PublicOnlyRoute>
        }
      />
      <Route
        path="/register"
        element={
          <PublicOnlyRoute>
            <RegisterPage />
          </PublicOnlyRoute>
        }
      />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />

      <Route
        path="/onboarding"
        element={
          <ProtectedRoute>
            <OnboardingPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/profile"
        element={
          <ProtectedRoute>
            <AppLayout>
              <ProfilePage />
            </AppLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/settings"
        element={
          <ProtectedRoute>
            <AppLayout>
              <SettingsPage />
            </AppLayout>
          </ProtectedRoute>
        }
      />

      {/* Phase 2 Modules: Dashboard & My Baby */}
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <AppLayout>
              <DashboardPage />
            </AppLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/my-baby"
        element={
          <ProtectedRoute>
            <AppLayout>
              <MyBabyPage />
            </AppLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/baby-voice"
        element={
          <ProtectedRoute>
            <AppLayout>
              <BabyVoicePage />
            </AppLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/baby-movements"
        element={
          <ProtectedRoute>
            <AppLayout>
              <BabyMovementsPage />
            </AppLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/what-should-i-do"
        element={
          <ProtectedRoute>
            <AppLayout>
              <WhatShouldIDoPage />
            </AppLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/care-wellness"
        element={
          <ProtectedRoute>
            <AppLayout>
              <CareWellnessPage />
            </AppLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/my-reports"
        element={
          <ProtectedRoute>
            <AppLayout>
              <MyReportsPage />
            </AppLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/family-journey"
        element={
          <ProtectedRoute>
            <AppLayout>
              <FamilyJourneyPage />
            </AppLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/appointments"
        element={
          <ProtectedRoute>
            <AppLayout>
              <AppointmentsPage />
            </AppLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/learning-centre"
        element={
          <ProtectedRoute>
            <AppLayout>
              <LearningCentrePage />
            </AppLayout>
          </ProtectedRoute>
        }
      />

      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
