import { Route, Routes } from 'react-router-dom';
import { useAuth } from './context/useAuth';
import { ApplicationDetailPage } from './features/applications/pages/ApplicationDetailPage';
import { ApplicationFormPage } from './features/applications/pages/ApplicationFormPage';
import { ApplicationsPage } from './features/applications/pages/ApplicationsPage';
import { BoardPage } from './features/applications/pages/BoardPage';
import { ProtectedRoute } from './features/auth/components/ProtectedRoute';
import { PublicOnlyRoute } from './features/auth/components/PublicOnlyRoute';
import { LoginPage } from './features/auth/pages/LoginPage';
import { RegisterPage } from './features/auth/pages/RegisterPage';
import { DashboardPage } from './features/dashboard/pages/DashboardPage';
import { UiShowcasePage } from './features/dev/UiShowcasePage';
import { NotFoundPage } from './features/not-found/NotFoundPage';
import { useGlobalShortcuts } from './hooks/useGlobalShortcuts';
import { AppLayout } from './layouts/AppLayout';

function AuthenticatedLayout({ maxWidth = 'wide' }: { maxWidth?: 'narrow' | 'wide' }) {
  const { user, logout } = useAuth();
  useGlobalShortcuts(true);
  return <AppLayout user={user} onLogout={logout} maxWidth={maxWidth} />;
}

function NotFoundRoute() {
  const { isAuthenticated, user, logout } = useAuth();
  useGlobalShortcuts(isAuthenticated);

  if (isAuthenticated) {
    return (
      <AppLayout user={user} onLogout={logout} maxWidth="narrow">
        <NotFoundPage />
      </AppLayout>
    );
  }

  return (
    <main style={{ padding: '48px 24px' }}>
      <NotFoundPage />
    </main>
  );
}

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<PublicOnlyRoute />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route element={<AuthenticatedLayout maxWidth="wide" />}>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/applications" element={<ApplicationsPage />} />
          <Route path="/board" element={<BoardPage />} />
        </Route>

        <Route element={<AuthenticatedLayout maxWidth="narrow" />}>
          <Route path="/applications/new" element={<ApplicationFormPage />} />
          <Route path="/applications/:id" element={<ApplicationDetailPage />} />
          <Route path="/applications/:id/edit" element={<ApplicationFormPage />} />
        </Route>
      </Route>

      {import.meta.env.DEV && (
        <Route
          path="/dev/ui"
          element={
            <AppLayout maxWidth="narrow">
              <UiShowcasePage />
            </AppLayout>
          }
        />
      )}

      <Route path="*" element={<NotFoundRoute />} />
    </Routes>
  );
}
