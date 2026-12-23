import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  BarChart3,
  Package,
  ClipboardList,
  Users,
  Image as ImageIcon,
  Ticket,
  ShieldAlert,
  LogOut,
  Menu,
  X,
  ExternalLink,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

const NAV_ITEMS = [
  { to: '/admin', end: true, label: 'Ringkasan', icon: LayoutDashboard },
  { to: '/admin/analytics', label: 'Analitik', icon: BarChart3 },
  { to: '/admin/orders', label: 'Pesanan', icon: ClipboardList },
  { to: '/admin/products', label: 'Produk', icon: Package },
  { to: '/admin/users', label: 'Pelanggan', icon: Users },
  { to: '/admin/coupons', label: 'Voucher Promo', icon: Ticket },
  { to: '/admin/storefront', label: 'Banner & Toko', icon: ImageIcon },
  { to: '/admin/audit', label: 'Log Keamanan', icon: ShieldAlert },
];

export default function AdminLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login');
  };

  const renderLinks = (onSelect) =>
    NAV_ITEMS.map(({ to, end, label, icon: Icon }) => (
      <NavLink
        key={to}
        to={to}
        end={end}
        onClick={onSelect}
        className={({ isActive }) => `admin-nav-item ${isActive ? 'active' : ''}`}
      >
        <Icon size={17} />
        <span>{label}</span>
      </NavLink>
    ));

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <Link to="/admin" className="brand-mark" style={{ padding: '4px 8px 14px', borderBottom: '1px solid rgba(255,255,255,0.12)', marginBottom: 8, color: '#fff' }}>
          <span className="brand-logo-box">K</span>
          <div>
            <div style={{ fontSize: 16, lineHeight: 1.1, color: '#fff' }}>Karsa<span style={{ color: 'var(--accent)' }}>Mart</span></div>
            <div style={{ fontSize: 10.5, fontWeight: 600, color: 'rgba(255,255,255,0.6)' }}>Panel Pengelola</div>
          </div>
        </Link>

        {renderLinks()}

        <div style={{ marginTop: 'auto', paddingTop: 14, borderTop: '1px solid rgba(255,255,255,0.12)', display: 'flex', flexDirection: 'column', gap: 6 }}>
          <Link to="/" className="admin-nav-item">
            <ExternalLink size={16} />
            <span>Lihat Toko</span>
          </Link>
          <div style={{ padding: '6px 12px', fontSize: 12, color: 'rgba(255,255,255,0.65)' }}>
            <div style={{ fontWeight: 600, color: '#fff' }}>{user?.username}</div>
            <div>{user?.email}</div>
          </div>
          <button type="button" onClick={handleLogout} className="btn btn-primary btn-sm btn-block">
            <LogOut size={14} />
            Keluar
          </button>
        </div>
      </aside>

      <div style={{ minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        <div className="admin-topbar">
          <Link to="/admin" className="brand-mark" style={{ fontSize: 16, color: '#fff' }}>
            <span className="brand-logo-box" style={{ width: 26, height: 26, fontSize: 12 }}>K</span>
            <span>Karsa<span style={{ color: 'var(--accent)' }}>Mart</span> Admin</span>
          </Link>
          <button type="button" className="icon-btn" style={{ color: '#fff' }} onClick={() => setMenuOpen(true)} aria-label="Buka menu">
            <Menu size={20} />
          </button>
        </div>

        <main className="admin-content">
          <Outlet />
        </main>
      </div>

      {menuOpen && (
        <div className="drawer-backdrop" onClick={() => setMenuOpen(false)}>
          <div className="drawer-panel" onClick={(e) => e.stopPropagation()}>
            <div className="drawer-header">
              <strong>Menu Pengelola</strong>
              <button type="button" className="icon-btn" onClick={() => setMenuOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <div className="drawer-body" style={{ gap: 6 }}>
              {renderLinks(() => setMenuOpen(false))}
            </div>
            <div className="drawer-footer">
              <button type="button" onClick={handleLogout} className="btn btn-danger-outline btn-block">
                <LogOut size={15} /> Keluar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
