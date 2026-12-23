import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { getApiError } from '../../api/client.js';

export default function LoginAdmin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { loginAdmin } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await loginAdmin({ email, password });
      showToast('Selamat datang di panel pengelola.', 'success');
      navigate('/admin', { replace: true });
    } catch (err) {
      setError(getApiError(err, 'Gagal masuk ke portal pengelola.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <Link to="/" className="brand-mark">
            <span className="brand-logo-box">K</span>
            <span>KarsaMart</span>
          </Link>
          <span className="badge badge-neutral">Pengelola</span>
        </div>

        <h1 className="auth-title">Portal Pengelola</h1>
        <p className="auth-sub">Kelola katalog, pesanan, inventaris, dan analitik toko.</p>

        {error && (
          <div className="alert alert-error" style={{ marginBottom: 14 }}>
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="field">
            <label htmlFor="admin-email">Email Pengelola</label>
            <input
              id="admin-email"
              className="input"
              type="email"
              autoComplete="email"
              placeholder="pengelola@domain.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="admin-password">Kata Sandi</label>
            <input
              id="admin-password"
              className="input"
              type="password"
              autoComplete="current-password"
              placeholder="Masukkan kata sandi"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button type="submit" className="btn btn-dark btn-block" disabled={submitting} style={{ marginTop: 4 }}>
            {submitting ? 'Memverifikasi...' : 'Masuk Panel Admin'}
          </button>
        </form>

        <div style={{ marginTop: 20, fontSize: 13, color: 'var(--ink-secondary)', textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 8 }}>
          <Link to="/admin/register" style={{ color: 'var(--accent)', fontWeight: 600 }}>
            Daftar akun pengelola baru
          </Link>
          <Link to="/login" style={{ color: 'var(--ink-muted)', fontSize: 12.5 }}>
            Kembali ke halaman masuk pelanggan
          </Link>
        </div>
      </div>
    </div>
  );
}
