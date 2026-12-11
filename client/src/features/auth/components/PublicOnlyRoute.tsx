import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../../context/useAuth';
import { getRedirectPath } from '../redirect';

export function PublicOnlyRoute() {
  const { isAuthenticated } = useAuth();
  const location = useLocation();

  if (isAuthenticated) {
    return <Navigate to={getRedirectPath(location)} replace />;
  }

  return <Outlet />;
}
