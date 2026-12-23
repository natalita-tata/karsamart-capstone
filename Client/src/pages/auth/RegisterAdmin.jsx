import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { getApiError } from '../../api/client.js';
import { validatePasswordRule } from '../../utils/format.js';

export default function RegisterAdmin() {
  const [form, setForm] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
    inviteCode: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { registerAdmin } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const handleChange = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!validatePasswordRule(form.password)) {
      setError('Kata sandi minimal 8 karakter dengan kombinasi huruf dan angka.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Konfirmasi kata sandi tidak cocok.');
      return;
    }

    setSubmitting(true);
    try {
      await registerAdmin(form);
      showToast('Akun pengelola berhasil dibuat.', 'success');
      navigate('/admin', { replace: true });
    } catch (err) {
      setError(getApiError(err, 'Registrasi pengelola ditolak.'));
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

        <h1 className="auth-title">Registrasi Pengelola</h1>
        <p className="auth-sub">Diperlukan kode otorisasi internal untuk membuat akun admin.</p>

        {error && (
          <div className="alert alert-error" style={{ marginBottom: 14 }}>
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
          <div className="field">
            <label htmlFor="ar-name">Nama Lengkap</label>
            <input
              id="ar-name"
              className="input"
              type="text"
              placeholder="Nama lengkap"
              value={form.username}
              onChange={handleChange('username')}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="ar-email">Email</label>
            <input
              id="ar-email"
              className="input"
              type="email"
              autoComplete="email"
              placeholder="pengelola@domain.com"
              value={form.email}
              onChange={handleChange('email')}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="ar-invite">Kode Otorisasi</label>
            <input
              id="ar-invite"
              className="input"
              type="password"
              placeholder="Masukkan kode otorisasi server"
              value={form.inviteCode}
              onChange={handleChange('inviteCode')}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="ar-password">Kata Sandi</label>
            <input
              id="ar-password"
              className="input"
              type="password"
              autoComplete="new-password"
              placeholder="Minimal 8 karakter, huruf & angka"
              value={form.password}
              onChange={handleChange('password')}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="ar-confirm">Konfirmasi Kata Sandi</label>
            <input
              id="ar-confirm"
              className="input"
              type="password"
              autoComplete="new-password"
              placeholder="Ulangi kata sandi"
              value={form.confirmPassword}
              onChange={handleChange('confirmPassword')}
              required
            />
          </div>

          <button type="submit" className="btn btn-dark btn-block" disabled={submitting} style={{ marginTop: 4 }}>
            {submitting ? 'Memverifikasi...' : 'Daftar sebagai Admin'}
          </button>
        </form>

        <div style={{ marginTop: 18, fontSize: 13, color: 'var(--ink-secondary)', textAlign: 'center' }}>
          Sudah punya akun pengelola?{' '}
          <Link to="/admin/login" style={{ color: 'var(--accent)', fontWeight: 600 }}>
            Masuk
          </Link>
        </div>
      </div>
    </div>
  );
}
