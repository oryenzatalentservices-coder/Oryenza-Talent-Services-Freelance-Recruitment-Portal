import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { DataProvider } from './context/DataContext';
import ToastContainer from './components/common/ToastContainer';

// Public pages
import Jobs from './pages/Jobs';
import JobDetail from './pages/JobDetail';
import Login from './pages/Login';
import CandidateForm from './pages/CandidateForm';

// Protected Talent Partner pages (PRS v1.0)
import DashboardLayout from './layouts/DashboardLayout';
import Dashboard from './pages/tp/Dashboard';
import JobsFeed from './pages/tp/Jobs';
import Candidates from './pages/tp/Candidates';
import Applications from './pages/tp/Applications';
import ReferClient from './pages/tp/ReferClient';
import AccountProfile from './pages/tp/Account';
import MyMoney from './pages/tp/MyMoney';
import LoginSecurity from './pages/tp/LoginSecurity';

// Admin Console pages (Super Admin PRD v1.0 — 13 Modules)
import AdminLayout from './layouts/AdminLayout';
import AdminLogin from './pages/admin/AdminLogin';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminUsers from './pages/admin/AdminUsers';
import AdminCandidates from './pages/admin/AdminCandidates';
import AdminJobs from './pages/admin/AdminJobs';
import AdminApplications from './pages/admin/AdminApplications';
import AdminEarnings from './pages/admin/AdminEarnings';
import AdminRewards from './pages/admin/AdminRewards';
import AdminReferrals from './pages/admin/AdminReferrals';
import AdminSupport from './pages/admin/AdminSupport';
import AdminNotifications from './pages/admin/AdminNotifications';
import AdminReports from './pages/admin/AdminReports';
import AdminSettings from './pages/admin/AdminSettings';
import AdminActivityLogs from './pages/admin/AdminActivityLogs';
import SheryScrollEffects from './components/common/SheryScrollEffects';

export default function App() {
  return (
    <AuthProvider>
      <DataProvider>
        <BrowserRouter>
          <SheryScrollEffects />
          <ToastContainer />
          <Routes>
            {/* Public Routes - Direct login entry; no home or public signup page */}
            <Route path="/" element={<Login />} />
            <Route path="/home" element={<Navigate to="/login" replace />} />
            <Route path="/jobs" element={<Jobs />} />
            <Route path="/job/:id" element={<JobDetail />} />
            <Route path="/login" element={<Login />} />
            <Route path="/candidate-form" element={<CandidateForm />} />
            <Route path="/submit-candidate" element={<CandidateForm />} />
            <Route path="/signup" element={<Navigate to="/login" replace />} />
            <Route path="/register" element={<Navigate to="/login" replace />} />

            {/* Separate Admin Authentication */}
            <Route path="/admin/login" element={<AdminLogin />} />

            {/* Admin Console Routes (Super Admin PRD v1.0 — 13 Modules) */}
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<Navigate to="/admin/dashboard" replace />} />
              <Route path="dashboard" element={<AdminDashboard />} />
              <Route path="users" element={<AdminUsers />} />
              <Route path="partners" element={<AdminUsers />} />
              <Route path="candidates" element={<AdminCandidates />} />
              <Route path="jobs" element={<AdminJobs />} />
              <Route path="applications" element={<AdminApplications />} />
              <Route path="earnings" element={<AdminEarnings />} />
              <Route path="finance" element={<AdminEarnings />} />
              <Route path="rewards" element={<AdminRewards />} />
              <Route path="referrals" element={<AdminReferrals />} />
              <Route path="support" element={<AdminSupport />} />
              <Route path="notifications" element={<AdminNotifications />} />
              <Route path="reports" element={<AdminReports />} />
              <Route path="settings" element={<AdminSettings />} />
              <Route path="activity-logs" element={<AdminActivityLogs />} />
            </Route>

            {/* Talent Partner Portal Routes (PRS 1.0 Specification) */}
            <Route path="/tp" element={<DashboardLayout />}>
              <Route index element={<Navigate to="/tp/dashboard" replace />} />
              {/* Page 01: Dashboard */}
              <Route path="dashboard" element={<Dashboard />} />
              {/* Page 02: Jobs / Opportunities */}
              <Route path="jobs" element={<JobsFeed />} />
              {/* Page 03: Candidate Database & Profiles */}
              <Route path="candidates" element={<Candidates />} />
              <Route path="candidate" element={<Candidates />} />
              {/* Page 04: My Applications */}
              <Route path="applications" element={<Applications />} />
              {/* Page 05: Refer Client */}
              <Route path="refer-client" element={<ReferClient />} />
              <Route path="leads" element={<ReferClient />} />
              {/* Page 06: Account - My Profile */}
              <Route path="account" element={<AccountProfile />} />
              {/* Page 07: Account - My Money */}
              <Route path="money/mymoney" element={<MyMoney />} />
              <Route path="money" element={<MyMoney />} />
              {/* Page 08: Account - Login & Security */}
              <Route path="account/security" element={<LoginSecurity />} />
            </Route>

            {/* Direct Talent Partner route aliases matching TalentXO URLs */}
            <Route path="/talent-partner" element={<DashboardLayout />}>
              <Route index element={<Navigate to="/tp/dashboard" replace />} />
              <Route path="candidate" element={<Candidates />} />
              <Route path="candidates" element={<Candidates />} />
            </Route>

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/tp/dashboard" replace />} />
          </Routes>
        </BrowserRouter>
      </DataProvider>
    </AuthProvider>
  );
}
