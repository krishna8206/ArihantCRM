import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { Loader } from '../components/common/Loader';

export function ProtectedRoute({ module = null, permission = 'View' }) {
  const { isAuthenticated, loading, can } = useAuth();

  if (loading) {
    return <Loader fullScreen text="Verifying session..." />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (module && !can(module, permission)) {
    return (
      <div className="card">
        <h2 className="page-title">Access Denied</h2>
        <p className="page-subtitle">
          You do not have &apos;{permission}&apos; permission for the &apos;{module}&apos; module.
        </p>
      </div>
    );
  }

  return <Outlet />;
}
