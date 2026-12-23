import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export function RequireCustomer({ children }) {
  const { loading, isAuthenticated, isCustomer } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="container section">
        <div className="skeleton" style={{ height: 220 }} />
      </div>
    );
  }
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname + location.search }} replace />;
  }
  if (!isCustomer) {
    return <Navigate to="/admin" replace />;
  }
  return children;
}

export function RequireAdmin({ children }) {
  const { loading, isAuthenticated, isAdmin } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="container section">
        <div className="skeleton" style={{ height: 220 }} />
      </div>
    );
  }
  if (!isAuthenticated) {
    return <Navigate to="/admin/login" state={{ from: location.pathname }} replace />;
  }
  if (!isAdmin) {
    return (
      <div className="container section">
        <div className="empty-state">
          <h2 style={{ fontSize: 20, marginBottom: 8 }}>Akses Ditolak (403)</h2>
          <p style={{ color: 'var(--ink-muted)', marginBottom: 18 }}>
            Halaman ini hanya tersedia untuk akun Pengelola / Admin.
          </p>
          <a href="/" className="btn btn-primary">
            Kembali ke Beranda
          </a>
        </div>
      </div>
    );
  }
  return children;
}
