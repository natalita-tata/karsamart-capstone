import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Zap,
  Truck,
  Sparkles,
  Laptop,
  Home,
  Cookie,
  Ticket,
  Flame,
  Play,
  BadgeCheck,
} from 'lucide-react';
import { api } from '../../api/client.js';
import SafeImage from '../../components/SafeImage.jsx';
import ProductCard from '../../components/ProductCard.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { formatRupiah } from '../../utils/format.js';

const SHORTCUTS = [
  { label: 'Flash Sale', to: '/products?sort=discount', icon: Zap, tone: '' },
  { label: 'Gratis Ongkir', to: '/products?minPrice=150000', icon: Truck, tone: 'teal' },
  { label: 'Skincare Hub', to: '/products?category=Kecantikan+%26+Skincare', icon: Sparkles, tone: 'pink' },
  { label: 'Setup Kreator', to: '/products?category=Gadget+%26+Setup', icon: Laptop, tone: 'dark' },
  { label: 'Rumah Estetik', to: '/products?category=Rumah+%26+Living', icon: Home, tone: '' },
  { label: 'Camilan Viral', to: '/products?category=Dapur+%26+Camilan', icon: Cookie, tone: 'teal' },
  { label: 'Mall Ori', to: '/products?featured=true', icon: BadgeCheck, tone: 'dark' },
  { label: 'Terlaris', to: '/products?sort=popular', icon: Flame, tone: 'pink' },
];

export default function LandingPage() {
  const [config, setConfig] = useState(null);
  const [allProducts, setAllProducts] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [slideIdx, setSlideIdx] = useState(0);
  const [activeTab, setActiveTab] = useState('Semua');
  const [loading, setLoading] = useState(true);
  const [secondsLeft, setSecondsLeft] = useState(2 * 3600 + 43 * 60 + 18);
  const { showToast } = useToast();

  useEffect(() => {
    const t = window.setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 3600 * 3));
    }, 1000);
    return () => window.clearInterval(t);
  }, []);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [cfgRes, prodRes, cpnRes] = await Promise.all([
          api.get('/store/config'),
          api.get('/products?sort=popular&limit=24'),
          api.get('/coupons/available'),
        ]);
        if (!active) return;
        setConfig(cfgRes.data.config);
        setAllProducts(prodRes.data.products || []);
        setCoupons((cpnRes.data.coupons || []).slice(0, 4));
      } catch {
        // fallback empty
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const banners = config?.banners?.filter((b) => b.isActive) || [];

  useEffect(() => {
    if (banners.length <= 1) return;
    const timer = window.setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % banners.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [banners.length]);

  const currentBanner = banners[slideIdx % Math.max(banners.length, 1)] || {
    title: 'Mega Flash Sale 12.12',
    subtitle: 'Diskon hingga 55% + voucher LIVE30 dan gratis ongkir.',
    imageUrl: '',
    ctaLabel: 'Serbu Promo',
    ctaLink: '/products?sort=discount',
  };

  const hh = String(Math.floor(secondsLeft / 3600)).padStart(2, '0');
  const mm = String(Math.floor((secondsLeft % 3600) / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');

  const flashProducts = useMemo(
    () => [...allProducts].sort((a, b) => (b.discount || 0) - (a.discount || 0)).slice(0, 5),
    [allProducts]
  );

  const reelProducts = useMemo(
    () => allProducts.filter((p) => p.isFeatured).slice(0, 5),
    [allProducts]
  );

  const categories = useMemo(() => {
    const list = config?.categories?.length
      ? config.categories
      : Array.from(new Set(allProducts.map((p) => p.category)));
    return ['Semua', ...list];
  }, [config, allProducts]);

  const feedProducts = useMemo(() => {
    if (activeTab === 'Semua') return allProducts.slice(0, 15);
    return allProducts.filter((p) => p.category === activeTab).slice(0, 10);
  }, [allProducts, activeTab]);

  const copyCoupon = (code) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    showToast(`Voucher ${code} disalin!`, 'success');
  };

  return (
    <div className="container">
      {/* Bento Hero Split (Shopee x Aroen — proporsional & tidak melar) */}
      <section className="bento-hero">
        <div className="bento-main">
          <SafeImage src={currentBanner.imageUrl} alt={currentBanner.title} className="bento-main-img" loading="eager" />
          <div className="bento-scrim">
            <span className="bento-eyebrow">Pilihan Hari Ini</span>
            <h1 className="bento-title">{currentBanner.title}</h1>
            <p className="bento-sub">{currentBanner.subtitle}</p>
            <div>
              <Link to={currentBanner.ctaLink || '/products'} className="btn btn-primary">
                {currentBanner.ctaLabel || 'Lihat Promo'}
                <ArrowRight size={14} />
              </Link>
            </div>
          </div>
          {banners.length > 1 && (
            <div className="hero-dots">
              {banners.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  className={`hero-dot ${idx === slideIdx ? 'active' : ''}`}
                  onClick={() => setSlideIdx(idx)}
                  aria-label={`Banner ${idx + 1}`}
                />
              ))}
            </div>
          )}
        </div>

        <div className="bento-side">
          <Link to="/products?category=Kecantikan+%26+Skincare" className="bento-tile">
            <SafeImage
              src="https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=800&q=80"
              alt="Skincare Viral"
            />
            <div className="bento-tile-scrim">
              <span className="bento-tile-kicker">Diskon s/d 40%</span>
              <div className="bento-tile-title">Skincare &amp; Lip Tint</div>
            </div>
          </Link>

          <Link to="/products?category=Gadget+%26+Setup" className="bento-tile">
            <SafeImage
              src="https://images.unsplash.com/photo-1593640408182-31c70c8268f5?auto=format&fit=crop&w=800&q=80"
              alt="Gadget Kreator"
            />
            <div className="bento-tile-scrim">
              <span className="bento-tile-kicker">Setup Kreator</span>
              <div className="bento-tile-title">Mic &amp; Desk Setup</div>
            </div>
          </Link>
        </div>
      </section>

      {/* 8 Shortcut Icon Strip (Shopee Style) */}
      <section className="shortcut-bar">
        {SHORTCUTS.map(({ label, to, icon: Icon, tone }) => (
          <Link key={label} to={to} className="shortcut-item">
            <span className={`shortcut-icon ${tone}`}>
              <Icon size={19} />
            </span>
            <span className="shortcut-label">{label}</span>
          </Link>
        ))}
      </section>

      {/* Flash Sale Countdown Panel */}
      <section className="flash-panel">
        <div className="flash-head">
          <div className="flash-title-row">
            <span className="flash-wordmark">
              <Zap size={18} fill="currentColor" /> FLASH SALE
            </span>
            <div className="countdown-group" aria-label="Hitung mundur promo">
              <span className="countdown-box">{hh}</span>
              <span>:</span>
              <span className="countdown-box">{mm}</span>
              <span>:</span>
              <span className="countdown-box">{ss}</span>
            </div>
          </div>
          <Link to="/products?sort=discount" className="section-link">
            Lihat Semua <ArrowRight size={14} />
          </Link>
        </div>

        {loading ? (
          <div className="flash-scroll">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="skeleton" style={{ height: 270 }} />
            ))}
          </div>
        ) : (
          <div className="flash-scroll">
            {flashProducts.map((p) => (
              <div key={p._id} className="flash-card-wrap">
                <ProductCard product={p} flashMode />
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Voucher Klaim Cepat */}
      {coupons.length > 0 && (
        <section className="section-card">
          <div className="section-head">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Ticket size={18} color="var(--accent)" />
              <h2 className="section-title">Voucher Ekstra Hari Ini</h2>
            </div>
          </div>
          <div className="coupon-grid">
            {coupons.map((c) => (
              <div key={c.code} className="coupon-card">
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 800, fontSize: 14, color: 'var(--accent)' }}>{c.code}</div>
                  <div style={{ fontSize: 12, fontWeight: 600 }}>{c.title}</div>
                  <div style={{ fontSize: 10.5, color: 'var(--ink-muted)' }}>Min. {formatRupiah(c.minPurchase)}</div>
                </div>
                <button type="button" className="btn btn-primary btn-sm" onClick={() => copyCoupon(c.code)}>
                  Klaim
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Sorotan Video & Live Shopping (TikTok Shop Style) */}
      {reelProducts.length > 0 && (
        <section className="section-card">
          <div className="section-head">
            <div>
              <h2 className="section-title">Sorotan Live &amp; Review</h2>
              <p className="section-sub">Intip produk yang paling sering di-checkout dari ulasan kreator.</p>
            </div>
            <Link to="/products?featured=true" className="section-link">
              Jelajahi <ArrowRight size={14} />
            </Link>
          </div>
          <div className="reels-grid">
            {reelProducts.map((p, idx) => (
              <Link key={p._id} to={`/products/${p._id}`} className="reel-card">
                <SafeImage src={p.mainImg} alt={p.title} />
                <div className="reel-play-btn" aria-hidden="true">
                  <Play size={16} fill="#fff" />
                </div>
                <div className="reel-overlay">
                  <span className="reel-live-pill" style={idx > 1 ? { background: 'rgba(18,19,22,0.72)' } : undefined}>
                    {idx <= 1 ? 'LIVE · ' : ''}{(p.soldCount || 0) + 120} ditonton
                  </span>
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 700, lineHeight: 1.25, marginBottom: 3 }}>{p.title}</div>
                    <div style={{ fontSize: 11.5, color: '#ff9c87', fontWeight: 800 }}>
                      {formatRupiah(Math.round(p.price * (1 - (p.discount || 0) / 100)))}
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Feed Rekomendasi Dengan Filter Tab Sticky */}
      <section className="section-card">
        <div className="section-head">
          <div>
            <h2 className="section-title">Rekomendasi Untuk Kamu</h2>
            <p className="section-sub">Produk pilihan terpopuler dengan promo gratis ongkir &amp; COD.</p>
          </div>
          <Link to="/products" className="section-link">
            Semua Katalog <ArrowRight size={14} />
          </Link>
        </div>

        <div className="feed-tabs">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`feed-tab ${activeTab === cat ? 'active' : ''}`}
              onClick={() => setActiveTab(cat)}
            >
              {cat}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="product-grid">
            {Array.from({ length: 10 }).map((_, i) => (
              <div key={i} className="skeleton" style={{ height: 290 }} />
            ))}
          </div>
        ) : (
          <div className="product-grid">
            {feedProducts.map((p) => (
              <ProductCard key={p._id} product={p} />
            ))}
          </div>
        )}

        <div style={{ textAlign: 'center', marginTop: 22 }}>
          <Link
            to={activeTab === 'Semua' ? '/products' : `/products?category=${encodeURIComponent(activeTab)}`}
            className="btn btn-outline btn-lg"
          >
            Muat Lebih Banyak Produk <ArrowRight size={15} />
          </Link>
        </div>
      </section>
    </div>
  );
}
