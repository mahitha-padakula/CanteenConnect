import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/src/contexts/AuthContext';
import type { UserRole } from '@/src/types/database';
import { PageLoader } from '@/src/components/common/LoadingState';

interface ProtectedRouteProps {
  allowedRole: UserRole;
  children: ReactNode;
}

export function ProtectedRoute({ allowedRole, children }: ProtectedRouteProps) {
  const { user, profile, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF8FD]">
        <PageLoader label="Verifying your session..." />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (!profile) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  const verifiedRole: UserRole = profile.role === 'staff' ? 'staff' : 'student';

  if (verifiedRole !== allowedRole) {
    return <Navigate to={verifiedRole === 'staff' ? '/staff' : '/student'} replace />;
  }

  return <>{children}</>;
}
