import { Navigate } from 'react-router-dom';
import { useAuthStore } from '../../features/auth/store/authStore';
import { getDashboardPath } from '../utils/getDashboardPath';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requireAdmin?: boolean;
  requireTeacher?: boolean;
}

export const ProtectedRoute = ({ children, requireAdmin = false, requireTeacher = false }: ProtectedRouteProps) => {
  const { isAuthenticated, user } = useAuthStore();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // Normalize role to uppercase for comparison
  const userRole = user?.role?.toUpperCase();

  if (requireAdmin && userRole !== 'ADMIN') {
    return <Navigate to="/dashboard" replace />;
  }

  if (requireTeacher && userRole !== 'TEACHER') {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
};

export const PublicOnlyRoute = ({ children }: { children: React.ReactNode }) => {
  const { isAuthenticated, user } = useAuthStore();

  if (isAuthenticated) {
    return <Navigate to={getDashboardPath(user?.role)} replace />;
  }

  return <>{children}</>;
};
