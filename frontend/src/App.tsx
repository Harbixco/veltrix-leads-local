import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'sonner';
import { AuthProvider } from './context/AuthContext';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { AppLayout } from './components/layout/AppLayout';

import { LoginPage } from './pages/auth/LoginPage';
import { DashboardPage } from './pages/dashboard/DashboardPage';
import { DiscoveryPage } from './pages/discovery/DiscoveryPage';
import { LeadsListPage } from './pages/leads/LeadsListPage';
import { OutreachStudioPage } from './pages/outreach/OutreachStudioPage';
import { FollowUpsPage } from './pages/followups/FollowUpsPage';
import { CampaignsPage } from './pages/campaigns/CampaignsPage';
import { DemoLibraryPage } from './pages/demos/DemoLibraryPage';
import { AnalyticsPage } from './pages/analytics/AnalyticsPage';
import { SettingsPage } from './pages/settings/SettingsPage';

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Toaster position="top-right" richColors />
        <Routes>
          {/* Public Authentication Route */}
          <Route path="/login" element={<LoginPage />} />

          {/* Protected Application Routes */}
          <Route element={<ProtectedRoute />}>
            <Route element={<AppLayout />}>
              <Route path="/" element={<DashboardPage />} />
              <Route path="/discovery" element={<DiscoveryPage />} />
              <Route path="/leads" element={<LeadsListPage />} />
              <Route path="/outreach" element={<OutreachStudioPage />} />
              <Route path="/follow-ups" element={<FollowUpsPage />} />
              <Route path="/whatsapp-follow-up" element={<FollowUpsPage defaultTab="whatsapp" />} />
              <Route path="/campaigns" element={<CampaignsPage />} />
              <Route path="/demos" element={<DemoLibraryPage />} />
              <Route path="/analytics" element={<AnalyticsPage />} />
              <Route path="/settings" element={<SettingsPage />} />
            </Route>
          </Route>

          {/* Catch-all redirect */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
};

export default App;
