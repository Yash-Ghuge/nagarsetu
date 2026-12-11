import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './auth/AuthContext';
import { DashboardLayout } from './components/DashboardLayout';
import { ProtectedRoute, RequirePermission } from './components/ProtectedRoute';
import { CityUpdatesPage } from './pages/CityUpdatesPage';
import { DashboardHome } from './pages/DashboardHome';
import { DepartmentsPage } from './pages/DepartmentsPage';
import { IssueDetailPage } from './pages/IssueDetailPage';
import { LoginPage } from './pages/LoginPage';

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
                path="city-updates"
                element={
                  <RequirePermission permission="city_updates:manage">
                    <CityUpdatesPage />
                  </RequirePermission>
                }
              />
              <Route
                path="departments"
                element={
                  <RequirePermission permission="departments:view_all">
                    <DepartmentsPage />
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
