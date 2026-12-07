import React, { useCallback, useEffect, useState } from 'react';
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { ToastBanner, ToastMessage } from '@/components/common/ToastBanner';
import { AppLayout } from '@/components/layout/AppLayout';
import { useAuth } from '@/contexts/AuthContext';
import { DashboardPage } from '@/pages/DashboardPage';
import { KanbanPage } from '@/pages/KanbanPage';
import { LoginPage } from '@/pages/LoginPage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { ProjectDetailsPage } from '@/pages/ProjectDetailsPage';
import { ProjectsPage } from '@/pages/ProjectsPage';
import { RegisterPage } from '@/pages/RegisterPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { TasksPage } from '@/pages/TasksPage';
import { ProtectedRoute } from '@/routes/ProtectedRoute';

export function AppRouter(): React.JSX.Element {
  const { isAuthenticated, clearSession } = useAuth();
  const navigate = useNavigate();
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const notify = useCallback((type: 'success' | 'error', message: string) => {
    setToast({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      type,
      message,
    });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => {
      setToast(null);
    }, 3500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    const handleUnauthorized = () => {
      clearSession();
      navigate('/login', { replace: true });
    };
    window.addEventListener('taskflow:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('taskflow:unauthorized', handleUnauthorized);
  }, [clearSession, navigate]);

  return (
    <>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route
          path="/login"
          element={isAuthenticated ? <Navigate to="/dashboard" replace /> : <LoginPage />}
        />
        <Route
          path="/register"
          element={isAuthenticated ? <Navigate to="/dashboard" replace /> : <RegisterPage />}
        />

        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route path="/dashboard" element={<DashboardPage onNotify={notify} />} />
            <Route path="/projects" element={<ProjectsPage onNotify={notify} />} />
            <Route path="/projects/:id" element={<ProjectDetailsPage onNotify={notify} />} />
            <Route path="/tasks" element={<TasksPage onNotify={notify} />} />
            <Route path="/kanban" element={<KanbanPage onNotify={notify} />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Route>
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>

      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
    </>
  );
}