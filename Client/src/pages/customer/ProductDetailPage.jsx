import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Heart, ShoppingBag, Star, ShieldCheck, Truck, ChevronRight } from 'lucide-react';
import { api, getApiError } from '../../api/client.js';
import SafeImage from '../../components/SafeImage.jsx';
import ProductCard from '../../components/ProductCard.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useCart } from '../../context/CartContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { formatRupiah, calcFinalPrice, formatDateId } from '../../utils/format.js';

export default function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isCustomer } = useAuth();
  const { addItem, wishlistIds, toggleWishlist } = useCart();
  const { showToast } = useToast();

  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [activeImg, setActiveImg] = useState('');
  const [selectedSize, setSelectedSize] = useState('');
  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);

  const [reviewForm, setReviewForm] = useState({ rating: 5, comment: '' });
  const [reviewMsg, setReviewMsg] = useState({ type: '', text: '' });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [prodRes, revRes] = await Promise.all([
        api.get(`/products/${id}`),
        api.get(`/products/${id}/reviews`),
      ]);
      const p = prodRes.data.product;
      setProduct(p);
      setRelated(prodRes.data.related || []);
      setReviews(revRes.data.reviews || []);
      setActiveImg(p.mainImg);
      setSelectedSize(Array.isArray(p.sizes) && p.sizes.length > 0 ? p.sizes[0] : 'All Size');
      setQty(1);
    } catch {
      setProduct(null);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadData();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [loadData]);

  if (loading) {
    return (
      <div className="container section-tight">
        <div className="pdp-grid">
          <div className="skeleton" style={{ aspectRatio: '1/1' }} />
          <div className="skeleton" style={{ height: 380 }} />
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="container section">
        <div className="empty-state">
          <h2 style={{ fontSize: 20, marginBottom: 8 }}>Produk tidak ditemukan</h2>
          <Link to="/products" className="btn btn-primary btn-sm">
            Kembali ke Katalog
          </Link>
        </div>
      </div>
    );
  }

  const gallery = Array.from(new Set([product.mainImg, ...(product.carousel || [])].filter(Boolean)));
  const finalPrice = calcFinalPrice(product.price, product.discount);
  const outOfStock = Number(product.stock) < 1;
  const isSaved = wishlistIds.includes(String(product._id));

  const handleAddToCart = async () => {
    if (!isCustomer) {
      navigate('/login', { state: { from: `/products/${id}` } });
      return;
    }
    setAdding(true);
    try {
      await addItem({ productId: product._id, size: selectedSize, quantity: qty });
      showToast('Produk ditambahkan ke keranjang.', 'success');
    } catch (err) {
      showToast(getApiError(err), 'error');
    } finally {
      setAdding(false);
    }
  };

  const handleBuyNow = () => {
    navigate(
      `/checkout?mode=buyNow&productId=${product._id}&size=${encodeURIComponent(selectedSize)}&qty=${qty}`
    );
  };

  const handleWishlist = async () => {
    if (!isCustomer) {
      navigate('/login', { state: { from: `/products/${id}` } });
      return;
    }
    try {
      const res = await toggleWishlist(product._id);
      showToast(res.message, 'success');
    } catch (err) {
      showToast(getApiError(err), 'error');
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    setReviewMsg({ type: '', text: '' });
    try {
      await api.post(`/products/${product._id}/reviews`, reviewForm);
      setReviewMsg({ type: 'success', text: 'Ulasan berhasil dikirim.' });
      setReviewForm({ rating: 5, comment: '' });
      loadData();
    } catch (err) {
      setReviewMsg({ type: 'error', text: getApiError(err, 'Gagal mengirim ulasan.') });
    }
  };

  return (
    <div className="container section-tight">
      {/* Breadcrumb */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5, color: 'var(--ink-muted)', marginBottom: 18, flexWrap: 'wrap' }}>
        <Link to="/">Beranda</Link>
        <ChevronRight size={13} />
        <Link to={`/products?category=${encodeURIComponent(product.category)}`}>{product.category}</Link>
        <ChevronRight size={13} />
        <span style={{ color: 'var(--ink)' }}>{product.title}</span>
      </div>

      <div className="pdp-grid">
        {/* Gallery */}
        <div>
          <SafeImage src={activeImg} alt={product.title} className="pdp-main-img" loading="eager" />
          {gallery.length > 1 && (
            <div className="pdp-thumbs">
              {gallery.map((url) => (
                <button
                  key={url}
                  type="button"
                  className={`pdp-thumb ${activeImg === url ? 'active' : ''}`}
                  onClick={() => setActiveImg(url)}
                >
                  <SafeImage src={url} alt={product.title} />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Info & Purchase */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
              <span className="badge badge-neutral">{product.brand || product.category}</span>
              <span className="badge badge-neutral">{product.gender}</span>
              {product.discount > 0 && <span className="badge badge-accent">Hemat {product.discount}%</span>}
            </div>
            <h1 style={{ fontSize: 25, fontWeight: 800, lineHeight: 1.2 }}>{product.title}</h1>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 8, fontSize: 13, color: 'var(--ink-secondary)' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontWeight: 600, color: 'var(--ink)' }}>
                <Star size={14} fill="#b45309" color="#b45309" />
                {Number(product.ratingAvg || 0).toFixed(1)}
              </span>
              <span>· {product.reviewCount || 0} ulasan</span>
              <span>· {product.soldCount || 0} terjual</span>
            </div>
          </div>

          <div style={{ padding: '14px 16px', background: 'var(--bg-subtle)', borderRadius: 'var(--radius)', border: '1px solid var(--border)' }}>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 28, fontWeight: 800, fontFamily: 'var(--font-display)' }}>
                {formatRupiah(finalPrice)}
              </span>
              {product.discount > 0 && (
                <span style={{ fontSize: 15, color: 'var(--ink-muted)', textDecoration: 'line-through' }}>
                  {formatRupiah(product.price)}
                </span>
              )}
            </div>
            <div style={{ fontSize: 12.5, color: outOfStock ? 'var(--danger)' : 'var(--success)', fontWeight: 600, marginTop: 4 }}>
              {outOfStock ? 'Stok sementara habis' : `Stok tersedia: ${product.stock} unit`}
            </div>
          </div>

          {Array.isArray(product.sizes) && product.sizes.length > 0 && (
            <div>
              <div style={{ fontSize: 12.5, fontWeight: 700, marginBottom: 8 }}>Pilih Varian / Ukuran</div>
              <div className="size-grid">
                {product.sizes.map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    className={`size-pill ${selectedSize === sz ? 'active' : ''}`}
                    onClick={() => setSelectedSize(sz)}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <span style={{ fontSize: 12.5, fontWeight: 700 }}>Jumlah</span>
            <div className="qty-control">
              <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))}>-</button>
              <span>{qty}</span>
              <button
                type="button"
                onClick={() => setQty((q) => Math.min(Math.max(1, product.stock), q + 1))}
              >
                +
              </button>
            </div>
            <span style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>
              Subtotal: <strong style={{ color: 'var(--ink)' }}>{formatRupiah(finalPrice * qty)}</strong>
            </span>
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-primary btn-lg"
              style={{ flex: 1, minWidth: 160 }}
              onClick={handleBuyNow}
              disabled={outOfStock}
            >
              Beli Sekarang
            </button>
            <button
              type="button"
              className="btn btn-outline btn-lg"
              style={{ flex: 1, minWidth: 160 }}
              onClick={handleAddToCart}
              disabled={outOfStock || adding}
            >
              <ShoppingBag size={16} />
              {adding ? 'Menyimpan...' : 'Tambah Keranjang'}
            </button>
            <button
              type="button"
              className="btn btn-outline btn-lg"
              onClick={handleWishlist}
              aria-label="Favorit"
              style={{ padding: '0 14px' }}
            >
              <Heart size={18} color={isSaved ? '#b91c1c' : 'currentColor'} fill={isSaved ? '#b91c1c' : 'none'} />
            </button>
          </div>

          <div style={{ borderTop: '1px solid var(--border)', paddingTop: 14, display: 'flex', flexDirection: 'column', gap: 8, fontSize: 12.5, color: 'var(--ink-secondary)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Truck size={15} color="var(--accent)" />
              <span>Estimasi pengiriman 2–4 hari kerja dengan pelacakan resi otomatis.</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <ShieldCheck size={15} color="var(--accent)" />
              <span>Perhitungan harga, diskon, dan stok dijamin langsung oleh server.</span>
            </div>
          </div>

          <div style={{ borderTop: '1px solid var(--border)', paddingTop: 16 }}>
            <h2 style={{ fontSize: 15, fontWeight: 700, marginBottom: 8 }}>Deskripsi Produk</h2>
            <p style={{ fontSize: 13.5, color: 'var(--ink-secondary)', lineHeight: 1.65 }}>{product.description}</p>
          </div>
        </div>
      </div>

      {/* Reviews Section */}
      <section className="section" style={{ borderTop: '1px solid var(--border)', marginTop: 36 }}>
        <div className="split-layout">
          <div>
            <h2 className="section-title" style={{ marginBottom: 14 }}>
              Ulasan Pembeli ({reviews.length})
            </h2>
            {reviews.length === 0 ? (
              <div className="empty-state" style={{ padding: 28 }}>
                <p style={{ color: 'var(--ink-muted)', fontSize: 13 }}>
                  Belum ada ulasan untuk produk ini.
                </p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {reviews.map((r) => (
                  <div key={r._id} className="panel" style={{ padding: 16 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <strong style={{ fontSize: 13.5 }}>{r.userName}</strong>
                        {r.verifiedPurchase && <span className="badge badge-success">Pembeli Terverifikasi</span>}
                      </div>
                      <span style={{ fontSize: 12, color: 'var(--ink-muted)' }}>{formatDateId(r.createdAt)}</span>
                    </div>
                    <div style={{ display: 'flex', gap: 2, marginBottom: 6 }}>
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          size={13}
                          fill={i < r.rating ? '#b45309' : 'none'}
                          color={i < r.rating ? '#b45309' : '#d4d4d8'}
                        />
                      ))}
                    </div>
                    <p style={{ fontSize: 13.5, color: 'var(--ink-secondary)' }}>{r.comment}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="panel">
            <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 6 }}>Tulis Ulasan</h3>
            <p style={{ fontSize: 12.5, color: 'var(--ink-muted)', marginBottom: 14 }}>
              Khusus pelanggan yang telah menerima produk ini.
            </p>
            {reviewMsg.text && (
              <div className={`alert ${reviewMsg.type === 'success' ? 'alert-success' : 'alert-error'}`} style={{ marginBottom: 12 }}>
                {reviewMsg.text}
              </div>
            )}
            {isCustomer ? (
              <form onSubmit={handleReviewSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div className="field">
                  <label htmlFor="rev-rating">Penilaian</label>
                  <select
                    id="rev-rating"
                    className="select"
                    value={reviewForm.rating}
                    onChange={(e) => setReviewForm((f) => ({ ...f, rating: Number(e.target.value) }))}
                  >
                    <option value={5}>5 Bintang — Sangat Baik</option>
                    <option value={4}>4 Bintang — Baik</option>
                    <option value={3}>3 Bintang — Cukup</option>
                    <option value={2}>2 Bintang — Kurang</option>
                    <option value={1}>1 Bintang — Buruk</option>
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="rev-comment">Komentar</label>
                  <textarea
                    id="rev-comment"
                    className="textarea"
                    placeholder="Bagikan pengalaman Anda menggunakan produk ini"
                    value={reviewForm.comment}
                    onChange={(e) => setReviewForm((f) => ({ ...f, comment: e.target.value }))}
                    required
                  />
                </div>
                <button type="submit" className="btn btn-primary btn-block">
                  Kirim Ulasan
                </button>
              </form>
            ) : (
              <Link to="/login" className="btn btn-outline btn-block">
                Masuk untuk Menulis Ulasan
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="section">
          <div className="section-head">
            <h2 className="section-title">Produk Serupa</h2>
          </div>
          <div className="product-grid">
            {related.map((p) => (
              <ProductCard key={p._id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
