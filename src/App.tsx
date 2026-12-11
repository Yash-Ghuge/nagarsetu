import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './auth/AuthContext';
import { DashboardLayout } from './components/DashboardLayout';
import { ProtectedRoute, RequirePermission } from './components/ProtectedRoute';
import { DashboardHome } from './pages/DashboardHome';
import { DepartmentsPage } from './pages/DepartmentsPage';
import { IssueDetailPage } from './pages/IssueDetailPage';
import { LoginPage } from './pages/LoginPage';
import { OfficersPage } from './pages/OfficersPage';
import { SystemOverviewPage } from './pages/SystemOverviewPage';

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />

          <Route element={<ProtectedRoute />}>
            <Route path="/dashboard" element={<DashboardLayout />}>
              <Route index element={<DashboardHome />} />
              <Route path="issues/:docId" element={<IssueDetailPage />} />
              <Route
                path="departments"
                element={
                  <RequirePermission permission="departments:view_all">
                    <DepartmentsPage />
                  </RequirePermission>
                }
              />
              <Route
                path="officers"
                element={
                  <RequirePermission permission="officers:manage">
                    <OfficersPage />
                  </RequirePermission>
                }
              />
              <Route
                path="system"
                element={
                  <RequirePermission permission="system:overview">
                    <SystemOverviewPage />
                  </RequirePermission>
                }
              />
            </Route>
          </Route>

          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
