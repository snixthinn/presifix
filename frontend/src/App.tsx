import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'motion/react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { AppShell } from './layouts/AppShell';
import { LandingAuthPage } from './pages/LandingAuthPage';
import { ReporterDashboard } from './pages/ReporterDashboard';
import { SubmitTicketPage } from './pages/SubmitTicketPage';
import { TicketDetailPage } from './pages/TicketDetailPage';
import { MaintenanceDashboard } from './pages/MaintenanceDashboard';
import { AdminDashboard } from './pages/AdminDashboard';
import { AdminManagePage } from './pages/AdminManagePage';
import { CampusDirectoryPage } from './pages/CampusDirectoryPage';
import { LoadingState } from './components/ui/States';
import type { UserRole } from './types';

function defaultRouteFor(role: UserRole) {
  if (role === 'admin') return '/admin';
  if (role === 'maintenance_staff') return '/maintenance';
  return '/reporter';
}

function ProtectedRoute({
  allowedRoles,
  children,
}: {
  allowedRoles?: UserRole[];
  children: React.ReactNode;
}) {
  const { user, loading } = useAuth();
  if (loading) return <LoadingState label="Restoring session..." />;
  if (!user) return <Navigate to="/" replace />;
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={defaultRouteFor(user.role)} replace />;
  }
  return <AppShell>{children}</AppShell>;
}

function PublicEntryRoute() {
  const { user, loading } = useAuth();
  if (loading) return <LoadingState label="Checking session..." />;
  if (user) return <Navigate to={defaultRouteFor(user.role)} replace />;
  return <LandingAuthPage />;
}

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <ToastProvider>
          <AuthProvider>
            <Routes>
              <Route path="/" element={<PublicEntryRoute />} />

              <Route
                path="/reporter"
                element={
                  <ProtectedRoute allowedRoles={['student', 'lecturer']}>
                    <ReporterDashboard />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/submit"
                element={
                  <ProtectedRoute allowedRoles={['student', 'lecturer', 'admin']}>
                    <SubmitTicketPage />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/maintenance"
                element={
                  <ProtectedRoute allowedRoles={['maintenance_staff']}>
                    <MaintenanceDashboard />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/admin"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <AdminDashboard />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/admin/manage"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <AdminManagePage />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/campus"
                element={
                  <ProtectedRoute>
                    <CampusDirectoryPage />
                  </ProtectedRoute>
                }
              />

              <Route
                path="/tickets/:id"
                element={
                  <ProtectedRoute>
                    <TicketDetailPage />
                  </ProtectedRoute>
                }
              />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </AuthProvider>
        </ToastProvider>
      </BrowserRouter>
    </MotionConfig>
  );
}

export default App;
