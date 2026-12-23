import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { getApiError } from '../../api/client.js';
import { validatePasswordRule } from '../../utils/format.js';

export default function RegisterCustomer() {
  const [form, setForm] = useState({
    username: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { registerCustomer } = useAuth();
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
      await registerCustomer(form);
      showToast('Akun berhasil dibuat.', 'success');
      navigate('/');
    } catch (err) {
      setError(getApiError(err, 'Pendaftaran gagal.'));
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

        <h1 className="auth-title">Buat Akun Baru</h1>
        <p className="auth-sub">Daftar untuk menyimpan alamat, favorit, dan riwayat belanja.</p>

        {error && (
          <div className="alert alert-error" style={{ marginBottom: 14 }}>
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
          <div className="field">
            <label htmlFor="reg-name">Nama Lengkap</label>
            <input
              id="reg-name"
              className="input"
              type="text"
              placeholder="Nama lengkap"
              value={form.username}
              onChange={handleChange('username')}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="reg-email">Email</label>
            <input
              id="reg-email"
              className="input"
              type="email"
              autoComplete="email"
              placeholder="nama@domain.com"
              value={form.email}
              onChange={handleChange('email')}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="reg-phone">Nomor HP</label>
            <input
              id="reg-phone"
              className="input"
              type="tel"
              placeholder="08xxxxxxxxxx"
              value={form.phone}
              onChange={handleChange('phone')}
            />
          </div>

          <div className="field">
            <label htmlFor="reg-password">Kata Sandi</label>
            <input
              id="reg-password"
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
            <label htmlFor="reg-confirm">Konfirmasi Kata Sandi</label>
            <input
              id="reg-confirm"
              className="input"
              type="password"
              autoComplete="new-password"
              placeholder="Ulangi kata sandi"
              value={form.confirmPassword}
              onChange={handleChange('confirmPassword')}
              required
            />
          </div>

          <button type="submit" className="btn btn-primary btn-block" disabled={submitting} style={{ marginTop: 4 }}>
            {submitting ? 'Mendaftarkan...' : 'Daftar Akun'}
          </button>
        </form>

        <div style={{ marginTop: 18, fontSize: 13, color: 'var(--ink-secondary)', textAlign: 'center' }}>
          Sudah punya akun?{' '}
          <Link to="/login" style={{ color: 'var(--accent)', fontWeight: 600 }}>
            Masuk
          </Link>
        </div>
      </div>
    </div>
  );
}
