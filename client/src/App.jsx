import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import ProtectedRoute from './components/ProtectedRoute';
import DashboardLayout from './layouts/DashboardLayout';

import LandingPage from './pages/LandingPage';
import RegisterPage from './pages/RegisterPage';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import ProfilePage from './pages/ProfilePage';
import CareersPage from './pages/CareersPage';
import SkillGapPage from './pages/SkillGapPage';
import GenerateRoadmapPage from './pages/GenerateRoadmapPage';
import RoadmapDetailPage from './pages/RoadmapDetailPage';
import TasksPage from './pages/TasksPage';
import InterviewPrepPage from './pages/InterviewPrepPage';
import InterviewResultsPage from './pages/InterviewResultsPage';
import RoadmapHistoryPage from './pages/RoadmapHistoryPage';
import NotFoundPage from './pages/NotFoundPage';

function PrivatePage({ children }) {
  return (
    <ProtectedRoute>
      <DashboardLayout>{children}</DashboardLayout>
    </ProtectedRoute>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <Routes>
            {/* Public routes */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/login" element={<LoginPage />} />

            {/* Protected dashboard routes */}
            <Route
              path="/dashboard"
              element={
                <PrivatePage>
                  <DashboardPage />
                </PrivatePage>
              }
            />
            <Route
              path="/profile/setup"
              element={
                <PrivatePage>
                  <ProfilePage mode="setup" />
                </PrivatePage>
              }
            />
            <Route
              path="/profile"
              element={
                <PrivatePage>
                  <ProfilePage mode="edit" />
                </PrivatePage>
              }
            />
            <Route
              path="/careers"
              element={
                <PrivatePage>
                  <CareersPage />
                </PrivatePage>
              }
            />
            <Route
              path="/skill-gap"
              element={
                <PrivatePage>
                  <SkillGapPage />
                </PrivatePage>
              }
            />
            <Route
              path="/roadmap/generate"
              element={
                <PrivatePage>
                  <GenerateRoadmapPage />
                </PrivatePage>
              }
            />
            <Route
              path="/roadmaps/:id"
              element={
                <PrivatePage>
                  <RoadmapDetailPage />
                </PrivatePage>
              }
            />
            <Route
              path="/tasks"
              element={
                <PrivatePage>
                  <TasksPage />
                </PrivatePage>
              }
            />
            <Route
              path="/interview"
              element={
                <PrivatePage>
                  <InterviewPrepPage />
                </PrivatePage>
              }
            />
            <Route
              path="/interview/results"
              element={
                <PrivatePage>
                  <InterviewResultsPage />
                </PrivatePage>
              }
            />
            <Route
              path="/interview/results/:attemptId"
              element={
                <PrivatePage>
                  <InterviewResultsPage />
                </PrivatePage>
              }
            />
            <Route
              path="/history"
              element={
                <PrivatePage>
                  <RoadmapHistoryPage />
                </PrivatePage>
              }
            />

            {/* Fallback 404 */}
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
