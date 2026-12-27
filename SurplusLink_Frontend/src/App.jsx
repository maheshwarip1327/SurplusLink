import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { PublicLayout } from './components/layout/PublicLayout';
import { WorkspaceLayout } from './components/layout/WorkspaceLayout';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { ScrollToTop } from './components/ui/ScrollToTop';

import { HomePage } from './pages/public/HomePage';
import { AboutPage } from './pages/public/AboutPage';
import { ImpactPage } from './pages/public/ImpactPage';
import { ContactPage } from './pages/public/ContactPage';
import { RegisterPage } from './pages/auth/RegisterPage';
import { LoginPage } from './pages/auth/LoginPage';
import { ResetPasswordPage } from './pages/auth/ResetPasswordPage';

import { DonorDashboard } from './pages/donor/DonorDashboard';
import { AddResourcePage } from './pages/donor/AddResourcePage';
import { MyResourcesPage } from './pages/donor/MyResourcesPage';
import { ReceivedRequestsPage } from './pages/donor/ReceivedRequestsPage';
import { DonationHistoryPage } from './pages/donor/DonationHistoryPage';

import { ReceiverDashboard } from './pages/receiver/ReceiverDashboard';
import { ExploreResourcesPage } from './pages/receiver/ExploreResourcesPage';
import { ResourceDetailPage } from './pages/receiver/ResourceDetailPage';
import { MyRequestsPage } from './pages/receiver/MyRequestsPage';
import { ReceivedResourcesPage } from './pages/receiver/ReceivedResourcesPage';

import { VolunteerDashboard } from './pages/volunteer/VolunteerDashboard';
import { AssignedRequestsPage } from './pages/volunteer/AssignedRequestsPage';
import { VolunteerRequestDetailPage } from './pages/volunteer/VolunteerRequestDetailPage';

import { AdminDashboard } from './pages/admin/AdminDashboard';
import { VerifyResourcesPage } from './pages/admin/VerifyResourcesPage';
import { ManageUsersPage } from './pages/admin/ManageUsersPage';
import { AssignVolunteersPage } from './pages/admin/AssignVolunteersPage';
import { ManageReportsPage } from './pages/admin/ManageReportsPage';

import { ProfilePage } from './pages/shared/ProfilePage';
import { NotificationsPage } from './pages/shared/NotificationsPage';

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <ScrollToTop />
          <Routes>
            {/* Public & Auth Routes */}
            <Route element={<PublicLayout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/impact" element={<ImpactPage />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
            </Route>

            {/* Shared Authenticated Routes */}
            <Route
              element={
                <ProtectedRoute>
                  <WorkspaceLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/notifications" element={<NotificationsPage />} />
            </Route>

            {/* Donor Routes */}
            <Route
              path="/donor"
              element={
                <ProtectedRoute allowedRoles={['Donor']}>
                  <WorkspaceLayout />
                </ProtectedRoute>
              }
            >
              <Route path="dashboard" element={<DonorDashboard />} />
              <Route path="add-resource" element={<AddResourcePage />} />
              <Route path="my-resources" element={<MyResourcesPage />} />
              <Route path="received-requests" element={<ReceivedRequestsPage />} />
              <Route path="history" element={<DonationHistoryPage />} />
            </Route>

            {/* Receiver Routes */}
            <Route
              path="/receiver"
              element={
                <ProtectedRoute allowedRoles={['Receiver']}>
                  <WorkspaceLayout />
                </ProtectedRoute>
              }
            >
              <Route path="dashboard" element={<ReceiverDashboard />} />
              <Route path="explore" element={<ExploreResourcesPage />} />
              <Route path="resource/:id" element={<ResourceDetailPage />} />
              <Route path="my-requests" element={<MyRequestsPage />} />
              <Route path="received" element={<ReceivedResourcesPage />} />
            </Route>

            {/* Volunteer Routes */}
            <Route
              path="/volunteer"
              element={
                <ProtectedRoute allowedRoles={['Volunteer']}>
                  <WorkspaceLayout />
                </ProtectedRoute>
              }
            >
              <Route path="dashboard" element={<VolunteerDashboard />} />
              <Route path="assigned" element={<AssignedRequestsPage />} />
              <Route path="request/:id" element={<VolunteerRequestDetailPage />} />
            </Route>

            {/* Admin Routes */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={['Admin']}>
                  <WorkspaceLayout />
                </ProtectedRoute>
              }
            >
              <Route path="dashboard" element={<AdminDashboard />} />
              <Route path="verify-resources" element={<VerifyResourcesPage />} />
              <Route path="manage-users" element={<ManageUsersPage />} />
              <Route path="assign-volunteers" element={<AssignVolunteersPage />} />
              <Route path="manage-reports" element={<ManageReportsPage />} />
            </Route>

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}
