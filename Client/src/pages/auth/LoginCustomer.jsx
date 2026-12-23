import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { getApiError } from '../../api/client.js';

export default function LoginCustomer() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { loginCustomer } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || '/';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await loginCustomer({ email, password });
      showToast('Berhasil masuk.', 'success');
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(getApiError(err, 'Gagal masuk. Periksa kembali email dan kata sandi.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <Link to="/" className="brand-mark" style={{ marginBottom: 20 }}>
          <span className="brand-logo-box">K</span>
          <span>KarsaMart</span>
        </Link>

        <h1 className="auth-title">Masuk ke Akun</h1>
        <p className="auth-sub">Lanjutkan belanja dan pantau pesanan Anda.</p>

        {error && (
          <div className="alert alert-error" style={{ marginBottom: 14 }}>
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="field">
            <label htmlFor="login-email">Email</label>
            <input
              id="login-email"
              className="input"
              type="email"
              autoComplete="email"
              placeholder="nama@domain.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="login-password">Kata Sandi</label>
            <input
              id="login-password"
              className="input"
              type="password"
              autoComplete="current-password"
              placeholder="Masukkan kata sandi"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button type="submit" className="btn btn-primary btn-block" disabled={submitting} style={{ marginTop: 4 }}>
            {submitting ? 'Memproses...' : 'Masuk'}
          </button>
        </form>

        <div style={{ marginTop: 20, fontSize: 13, color: 'var(--ink-secondary)', textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 8 }}>
          <span>
            Belum punya akun?{' '}
            <Link to="/register" style={{ color: 'var(--accent)', fontWeight: 600 }}>
              Daftar sekarang
            </Link>
          </span>
          <Link to="/admin/login" style={{ color: 'var(--ink-muted)', fontSize: 12.5 }}>
            Masuk sebagai Pengelola
          </Link>
        </div>
      </div>
    </div>
  );
}
