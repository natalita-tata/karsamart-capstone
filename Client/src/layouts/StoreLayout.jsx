import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Search,
  ShoppingBag,
  Heart,
  User,
  Home,
  LayoutGrid,
  ShieldCheck,
  LogOut,
  Zap,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';

const TRENDING_TAGS = ['Sunscreen', 'Tumbler', 'Kipas Turbo', 'Mic Wireless', 'Cardigan', 'Matcha'];

export default function StoreLayout() {
  const [searchText, setSearchText] = useState('');
  const navigate = useNavigate();
  const { isAuthenticated, isAdmin, isCustomer, user, logout } = useAuth();
  const { summary, wishlistIds } = useCart();

  const handleSearch = (e) => {
    e.preventDefault();
    const q = searchText.trim();
    navigate(q ? `/products?search=${encodeURIComponent(q)}` : '/products');
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Top Announcement Strip */}
      <div className="top-promo-strip">
        <div className="container top-promo-inner">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Zap size={12} color="#ff7a59" />
            <span>Gratis Ongkir min. Rp 150.000 · Pakai voucher <strong>LIVE30</strong> · Jaminan 100% Ori</span>
          </div>
          <div className="top-promo-links">
            <Link to="/products?sort=discount">Flash Sale</Link>
            <Link to="/admin/login">Portal Pengelola</Link>
            <span>Bantuan</span>
          </div>
        </div>
      </div>

      <header className="site-header">
        <div className="container header-inner">
          <Link to="/" className="brand-mark">
            <span className="brand-logo-box">K</span>
            <span>Karsa<span style={{ color: 'var(--accent)' }}>Mart</span></span>
          </Link>

          <div className="header-search-wrap">
            <form className="header-search" onSubmit={handleSearch}>
              <input
                type="search"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Cari produk viral, skincare, setup meja, atau OOTD..."
                aria-label="Cari produk"
              />
              <button type="submit" className="header-search-btn">
                <Search size={14} />
                Cari
              </button>
            </form>
            <div className="header-trending">
              {TRENDING_TAGS.map((tag) => (
                <Link key={tag} to={`/products?search=${encodeURIComponent(tag)}`}>
                  {tag}
                </Link>
              ))}
            </div>
          </div>

          <nav className="header-nav">
            <NavLink to="/products" className={({ isActive }) => `nav-link hide-mobile ${isActive ? 'active' : ''}`}>
              Katalog
            </NavLink>

            {isAdmin && (
              <Link to="/admin" className="btn btn-dark btn-sm hide-mobile">
                <ShieldCheck size={14} />
                Panel Admin
              </Link>
            )}

            {isCustomer && (
              <>
                <Link to="/wishlist" className="icon-btn hide-mobile" aria-label="Favorit">
                  <Heart size={19} />
                  {wishlistIds.length > 0 && <span className="cart-badge">{wishlistIds.length}</span>}
                </Link>
                <Link to="/cart" className="icon-btn" aria-label="Keranjang">
                  <ShoppingBag size={19} />
                  {summary.itemCount > 0 && <span className="cart-badge">{summary.itemCount}</span>}
                </Link>
                <Link to="/profile" className="btn btn-ghost btn-sm hide-mobile">
                  <User size={15} />
                  {user?.username?.split(' ')[0]}
                </Link>
                <button type="button" className="icon-btn hide-mobile" onClick={handleLogout} aria-label="Keluar" title="Keluar">
                  <LogOut size={17} />
                </button>
              </>
            )}

            {!isAuthenticated && (
              <>
                <Link to="/cart" className="icon-btn" aria-label="Keranjang">
                  <ShoppingBag size={19} />
                </Link>
                <Link to="/login" className="btn btn-primary btn-sm">
                  Masuk
                </Link>
                <Link to="/register" className="btn btn-dark btn-sm hide-mobile">
                  Daftar
                </Link>
              </>
            )}
          </nav>
        </div>

        <div className="mobile-search-bar">
          <form className="header-search" onSubmit={handleSearch}>
            <input
              type="search"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Cari produk viral atau promo..."
              aria-label="Cari produk"
            />
            <button type="submit" className="header-search-btn">
              <Search size={13} />
            </button>
          </form>
        </div>
      </header>

      <main className="store-main" style={{ flex: 1 }}>
        <Outlet />
      </main>

      <footer className="site-footer">
        <div className="container">
          <div className="footer-grid">
            <div>
              <div className="brand-mark" style={{ marginBottom: 10 }}>
                <span className="brand-logo-box">K</span>
                <span>Karsa<span style={{ color: 'var(--accent)' }}>Mart</span></span>
              </div>
              <p style={{ fontSize: 13, color: 'var(--ink-secondary)', maxWidth: 300 }}>
                Marketplace kurasi bergaya social commerce untuk belanja kebutuhan harian, skincare, gadget kreator, dan OOTD dengan harga terbaik.
              </p>
            </div>

            <div>
              <h4 className="footer-title">Kategori Populer</h4>
              <ul className="footer-list">
                <li><Link to="/products?category=Kecantikan+%26+Skincare">Kecantikan &amp; Skincare</Link></li>
                <li><Link to="/products?category=Rumah+%26+Living">Rumah &amp; Living</Link></li>
                <li><Link to="/products?category=Gadget+%26+Setup">Gadget &amp; Setup</Link></li>
                <li><Link to="/products?category=Fashion+%26+OOTD">Fashion &amp; OOTD</Link></li>
              </ul>
            </div>

            <div>
              <h4 className="footer-title">Layanan Pembeli</h4>
              <ul className="footer-list">
                <li><Link to="/products?sort=discount">Flash Sale</Link></li>
                <li><Link to="/products">Semua Produk</Link></li>
                <li><Link to="/cart">Keranjang Belanja</Link></li>
                <li><Link to="/profile">Lacak Pesanan</Link></li>
              </ul>
            </div>

            <div>
              <h4 className="footer-title">Akses Akun</h4>
              <ul className="footer-list">
                <li><Link to="/login">Masuk Pelanggan</Link></li>
                <li><Link to="/register">Daftar Akun Baru</Link></li>
                <li><Link to="/admin/login">Portal Pengelola</Link></li>
                <li style={{ color: 'var(--ink-muted)' }}>bantuan@karsamart.id</li>
              </ul>
            </div>
          </div>

          <div className="footer-bottom">
            <span>&copy; 2026 KarsaMart. Seluruh hak cipta dilindungi.</span>
            <span>Pembayaran: QRIS · Transfer VA · E-Wallet · COD</span>
          </div>
        </div>
      </footer>

      <nav className="bottom-nav" aria-label="Navigasi utama seluler">
        <NavLink to="/" end className={({ isActive }) => `bottom-nav-item ${isActive ? 'active' : ''}`}>
          <Home size={19} />
          <span>Beranda</span>
        </NavLink>
        <NavLink to="/products" className={({ isActive }) => `bottom-nav-item ${isActive ? 'active' : ''}`}>
          <LayoutGrid size={19} />
          <span>Katalog</span>
        </NavLink>
        <NavLink to="/wishlist" className={({ isActive }) => `bottom-nav-item ${isActive ? 'active' : ''}`}>
          <Heart size={19} />
          <span>Favorit</span>
        </NavLink>
        <NavLink to="/cart" className={({ isActive }) => `bottom-nav-item ${isActive ? 'active' : ''}`}>
          <ShoppingBag size={19} />
          <span>Keranjang</span>
          {summary.itemCount > 0 && <span className="bottom-nav-dot">{summary.itemCount}</span>}
        </NavLink>
        <NavLink
          to={isAdmin ? '/admin' : isCustomer ? '/profile' : '/login'}
          className={({ isActive }) => `bottom-nav-item ${isActive ? 'active' : ''}`}
        >
          <User size={19} />
          <span>{isAuthenticated ? 'Akun' : 'Masuk'}</span>
        </NavLink>
      </nav>
    </div>
  );
}
