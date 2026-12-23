import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogOut, Package, User as UserIcon, Lock } from 'lucide-react';
import { api, getApiError } from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import SafeImage from '../../components/SafeImage.jsx';
import { formatRupiah, orderStatusMeta, paymentStatusMeta, validatePasswordRule } from '../../utils/format.js';

export default function ProfilePage() {
  const { user, logout, setUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [tab, setTab] = useState('orders');
  const [orders, setOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(true);

  const [profileForm, setProfileForm] = useState({
    username: user?.username || '',
    phone: user?.phone || '',
    recipientName: user?.defaultAddress?.recipientName || '',
    mobile: user?.defaultAddress?.mobile || '',
    address: user?.defaultAddress?.address || '',
    city: user?.defaultAddress?.city || '',
    province: user?.defaultAddress?.province || '',
    pincode: user?.defaultAddress?.pincode || '',
  });

  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });

  const loadOrders = useCallback(async () => {
    setLoadingOrders(true);
    try {
      const { data } = await api.get('/orders/my');
      setOrders(data.orders || []);
    } catch {
      setOrders([]);
    } finally {
      setLoadingOrders(false);
    }
  }, []);

  useEffect(() => {
    if (!user) return;
    setProfileForm({
      username: user.username || '',
      phone: user.phone || '',
      recipientName: user.defaultAddress?.recipientName || '',
      mobile: user.defaultAddress?.mobile || '',
      address: user.defaultAddress?.address || '',
      city: user.defaultAddress?.city || '',
      province: user.defaultAddress?.province || '',
      pincode: user.defaultAddress?.pincode || '',
    });
  }, [user]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const handleCancelOrder = async (orderId) => {
    if (!window.confirm('Yakin ingin membatalkan pesanan ini?')) return;
    try {
      const { data } = await api.patch(`/orders/${orderId}/cancel`, { reason: 'Dibatalkan oleh pembeli.' });
      showToast(data.message, 'success');
      loadOrders();
    } catch (err) {
      showToast(getApiError(err), 'error');
    }
  };

  const handleConfirmPay = async (orderId) => {
    try {
      const { data } = await api.patch(`/orders/${orderId}/confirm-payment`);
      showToast(data.message, 'success');
      loadOrders();
    } catch (err) {
      showToast(getApiError(err), 'error');
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.put('/auth/profile', {
        username: profileForm.username,
        phone: profileForm.phone,
        defaultAddress: {
          recipientName: profileForm.recipientName,
          mobile: profileForm.mobile,
          address: profileForm.address,
          city: profileForm.city,
          province: profileForm.province,
          pincode: profileForm.pincode,
        },
      });
      setUser(data.user);
      showToast('Profil berhasil diperbarui.', 'success');
    } catch (err) {
      showToast(getApiError(err), 'error');
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (!validatePasswordRule(pwForm.newPassword)) {
      showToast('Kata sandi baru minimal 8 karakter dengan huruf dan angka.', 'error');
      return;
    }
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      showToast('Konfirmasi kata sandi baru tidak cocok.', 'error');
      return;
    }
    try {
      await api.put('/auth/password', pwForm);
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      showToast('Kata sandi berhasil diganti.', 'success');
    } catch (err) {
      showToast(getApiError(err), 'error');
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <div className="container section-tight">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 20 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 800 }}>Akun Saya</h1>
          <p style={{ fontSize: 13, color: 'var(--ink-muted)' }}>
            {user?.username} · {user?.email}
          </p>
        </div>
        <button type="button" className="btn btn-danger-outline btn-sm" onClick={handleLogout}>
          <LogOut size={14} /> Keluar
        </button>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 20, overflowX: 'auto' }}>
        <button type="button" className={`chip ${tab === 'orders' ? 'active' : ''}`} onClick={() => setTab('orders')}>
          <Package size={14} /> Pesanan ({orders.length})
        </button>
        <button type="button" className={`chip ${tab === 'profile' ? 'active' : ''}`} onClick={() => setTab('profile')}>
          <UserIcon size={14} /> Profil &amp; Alamat
        </button>
        <button type="button" className={`chip ${tab === 'password' ? 'active' : ''}`} onClick={() => setTab('password')}>
          <Lock size={14} /> Kata Sandi
        </button>
      </div>

      {tab === 'orders' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {loadingOrders ? (
            <div className="skeleton" style={{ height: 180 }} />
          ) : orders.length === 0 ? (
            <div className="empty-state">
              <h3 style={{ fontSize: 17, marginBottom: 6 }}>Belum ada riwayat pesanan</h3>
              <Link to="/products" className="btn btn-primary btn-sm">
                Mulai Belanja
              </Link>
            </div>
          ) : (
            orders.map((o) => {
              const st = orderStatusMeta(o.orderStatus);
              const pay = paymentStatusMeta(o.paymentStatus);
              return (
                <div key={o._id} className="panel" style={{ padding: 16 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, paddingBottom: 10, borderBottom: '1px solid var(--border)' }}>
                    <div style={{ fontSize: 12.5, color: 'var(--ink-secondary)' }}>
                      <strong style={{ color: 'var(--ink)' }}>{o.orderCode || o._id.slice(-8)}</strong> · {o.orderDate}
                    </div>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      <span className={`badge ${st.badge}`}>{st.label}</span>
                      <span className={`badge ${pay.badge}`}>{pay.label}</span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 14, marginTop: 12, alignItems: 'flex-start' }}>
                    <SafeImage
                      src={o.mainImg}
                      alt={o.title}
                      style={{ width: 72, height: 72, borderRadius: 8, objectFit: 'cover', border: '1px solid var(--border)', flexShrink: 0 }}
                    />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 600, fontSize: 14 }}>{o.title}</div>
                      <div style={{ fontSize: 12.5, color: 'var(--ink-muted)', marginTop: 2 }}>
                        Varian: {o.size} · Jumlah: {o.quantity} · Metode: {o.paymentMethod}
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--ink-muted)', marginTop: 3 }}>
                        Alamat: {o.address}, {o.pincode}
                      </div>
                      {o.trackingNumber && (
                        <div style={{ fontSize: 12, color: 'var(--accent)', fontWeight: 600, marginTop: 4 }}>
                          Nomor Resi: {o.trackingNumber}
                        </div>
                      )}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 10, flexWrap: 'wrap', gap: 8 }}>
                        <strong style={{ fontSize: 15, fontFamily: 'var(--font-display)' }}>
                          {formatRupiah(o.totalAmount)}
                        </strong>
                        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                          {o.orderStatus === 'delivered' && o.productId && (
                            <Link to={`/products/${o.productId}`} className="btn btn-outline btn-sm">
                              Beri Ulasan
                            </Link>
                          )}
                          {o.orderStatus !== 'cancelled' && o.paymentStatus === 'unpaid' && o.paymentMethod !== 'COD' && (
                            <button type="button" className="btn btn-primary btn-sm" onClick={() => handleConfirmPay(o._id)}>
                              Konfirmasi Bayar
                            </button>
                          )}
                          {['order placed', 'in-transit'].includes(o.orderStatus) && (
                            <button type="button" className="btn btn-danger-outline btn-sm" onClick={() => handleCancelOrder(o._id)}>
                              Batalkan
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {tab === 'profile' && (
        <form onSubmit={handleSaveProfile} className="panel" style={{ maxWidth: 680, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700 }}>Data Diri &amp; Alamat Utama</h2>
          <div className="form-grid-2">
            <div className="field">
              <label>Nama Lengkap</label>
              <input className="input" value={profileForm.username} onChange={(e) => setProfileForm((f) => ({ ...f, username: e.target.value }))} required />
            </div>
            <div className="field">
              <label>Nomor HP</label>
              <input className="input" value={profileForm.phone} onChange={(e) => setProfileForm((f) => ({ ...f, phone: e.target.value }))} />
            </div>
          </div>
          <div className="form-grid-2">
            <div className="field">
              <label>Nama Penerima Default</label>
              <input className="input" value={profileForm.recipientName} onChange={(e) => setProfileForm((f) => ({ ...f, recipientName: e.target.value }))} />
            </div>
            <div className="field">
              <label>No. HP Penerima</label>
              <input className="input" value={profileForm.mobile} onChange={(e) => setProfileForm((f) => ({ ...f, mobile: e.target.value }))} />
            </div>
          </div>
          <div className="field">
            <label>Alamat Lengkap</label>
            <textarea className="textarea" value={profileForm.address} onChange={(e) => setProfileForm((f) => ({ ...f, address: e.target.value }))} />
          </div>
          <div className="form-grid-2">
            <div className="field">
              <label>Kota / Kabupaten</label>
              <input className="input" value={profileForm.city} onChange={(e) => setProfileForm((f) => ({ ...f, city: e.target.value }))} />
            </div>
            <div className="field">
              <label>Kode Pos</label>
              <input className="input" value={profileForm.pincode} onChange={(e) => setProfileForm((f) => ({ ...f, pincode: e.target.value }))} />
            </div>
          </div>
          <button type="submit" className="btn btn-primary" style={{ alignSelf: 'flex-start' }}>
            Simpan Perubahan
          </button>
        </form>
      )}

      {tab === 'password' && (
        <form onSubmit={handleChangePassword} className="panel" style={{ maxWidth: 460, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700 }}>Ganti Kata Sandi</h2>
          <div className="field">
            <label>Kata Sandi Saat Ini</label>
            <input type="password" className="input" value={pwForm.currentPassword} onChange={(e) => setPwForm((f) => ({ ...f, currentPassword: e.target.value }))} required />
          </div>
          <div className="field">
            <label>Kata Sandi Baru</label>
            <input type="password" className="input" value={pwForm.newPassword} onChange={(e) => setPwForm((f) => ({ ...f, newPassword: e.target.value }))} required />
          </div>
          <div className="field">
            <label>Konfirmasi Kata Sandi Baru</label>
            <input type="password" className="input" value={pwForm.confirmPassword} onChange={(e) => setPwForm((f) => ({ ...f, confirmPassword: e.target.value }))} required />
          </div>
          <button type="submit" className="btn btn-primary" style={{ alignSelf: 'flex-start' }}>
            Perbarui Kata Sandi
          </button>
        </form>
      )}
    </div>
  );
}
