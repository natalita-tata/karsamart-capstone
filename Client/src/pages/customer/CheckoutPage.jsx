import { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ShieldCheck, Ticket } from 'lucide-react';
import { api, getApiError } from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useCart } from '../../context/CartContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import SafeImage from '../../components/SafeImage.jsx';
import { formatRupiah, calcFinalPrice } from '../../utils/format.js';

const PAYMENT_OPTIONS = [
  { value: 'QRIS', title: 'QRIS', desc: 'Scan cepat dari semua aplikasi bank dan e-wallet.' },
  { value: 'Transfer Bank (VA)', title: 'Transfer Bank (VA)', desc: 'Virtual Account BCA, Mandiri, BNI, dan BRI.' },
  { value: 'E-Wallet', title: 'E-Wallet', desc: 'GoPay, OVO, atau DANA.' },
  { value: 'COD', title: 'Bayar di Tempat (COD)', desc: 'Bayar tunai saat pesanan tiba di alamat Anda.' },
];

export default function CheckoutPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, refreshMe } = useAuth();
  const { items: cartItems, summary: cartSummary, fetchCart } = useCart();
  const { showToast } = useToast();

  const mode = searchParams.get('mode') === 'buyNow' ? 'buyNow' : 'cart';
  const directProductId = searchParams.get('productId');
  const directSize = searchParams.get('size') || '';
  const directQty = Math.max(1, Number(searchParams.get('qty') || 1));

  const [directProduct, setDirectProduct] = useState(null);
  const [storeConfig, setStoreConfig] = useState(null);
  const [loadingDirect, setLoadingDirect] = useState(mode === 'buyNow');

  const [form, setForm] = useState({
    name: user?.defaultAddress?.recipientName || user?.username || '',
    email: user?.email || '',
    mobile: user?.defaultAddress?.mobile || user?.phone || '',
    address: user?.defaultAddress?.address || '',
    pincode: user?.defaultAddress?.pincode || '',
    paymentMethod: 'QRIS',
    notes: '',
    saveAddress: true,
  });

  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponMsg, setCouponMsg] = useState({ type: '', text: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api.get('/store/config').then(({ data }) => setStoreConfig(data.config)).catch(() => {});
  }, []);

  useEffect(() => {
    if (mode !== 'buyNow' || !directProductId) {
      setLoadingDirect(false);
      return;
    }
    setLoadingDirect(true);
    api
      .get(`/products/${directProductId}`)
      .then(({ data }) => setDirectProduct(data.product))
      .catch(() => setDirectProduct(null))
      .finally(() => setLoadingDirect(false));
  }, [mode, directProductId]);

  const checkoutLines =
    mode === 'buyNow' && directProduct
      ? [
          {
            key: directProduct._id,
            title: directProduct.title,
            mainImg: directProduct.mainImg,
            size: directSize || directProduct.sizes?.[0] || 'All Size',
            quantity: directQty,
            finalUnitPrice: calcFinalPrice(directProduct.price, directProduct.discount),
            lineTotal: calcFinalPrice(directProduct.price, directProduct.discount) * directQty,
          },
        ]
      : cartItems
          .filter((i) => i.selected)
          .map((i) => ({
            key: i._id,
            title: i.title,
            mainImg: i.mainImg,
            size: i.size,
            quantity: i.quantity,
            finalUnitPrice: i.finalUnitPrice,
            lineTotal: i.lineTotal,
          }));

  const subtotal = checkoutLines.reduce((acc, l) => acc + l.lineTotal, 0);
  const freeThreshold = Number(storeConfig?.storeSettings?.freeShippingThreshold ?? 150000);
  const flatFee = Number(storeConfig?.storeSettings?.flatShippingFee ?? 12000);
  const shippingFee = subtotal <= 0 ? 0 : subtotal >= freeThreshold ? 0 : flatFee;
  const couponDiscount = appliedCoupon?.discountAmount || 0;
  const grandTotal = Math.max(0, subtotal - couponDiscount + shippingFee);

  const handleApplyCoupon = async () => {
    setCouponMsg({ type: '', text: '' });
    if (!couponInput.trim()) return;
    try {
      const { data } = await api.post('/coupons/validate', { code: couponInput.trim(), subtotal });
      setAppliedCoupon({ code: data.coupon.code, title: data.coupon.title, discountAmount: data.discountAmount });
      setCouponMsg({ type: 'success', text: `Voucher ${data.coupon.code} diterapkan (-${formatRupiah(data.discountAmount)}).` });
    } catch (err) {
      setAppliedCoupon(null);
      setCouponMsg({ type: 'error', text: getApiError(err, 'Voucher tidak dapat digunakan.') });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const payload = {
        ...form,
        couponCode: appliedCoupon?.code || '',
        mode,
        directItem:
          mode === 'buyNow' && directProduct
            ? {
                productId: directProduct._id,
                size: directSize || directProduct.sizes?.[0] || 'All Size',
                quantity: directQty,
              }
            : null,
      };
      const { data } = await api.post('/orders/checkout', payload);
      await fetchCart();
      if (form.saveAddress) {
        await refreshMe();
      }
      showToast('Pesanan berhasil dibuat.', 'success');
      navigate('/order-success', { state: { orders: data.orders, summary: data.summary } });
    } catch (err) {
      setError(getApiError(err, 'Checkout gagal diproses.'));
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingDirect) {
    return (
      <div className="container section-tight">
        <div className="skeleton" style={{ height: 320 }} />
      </div>
    );
  }

  if (checkoutLines.length === 0) {
    return (
      <div className="container section">
        <div className="empty-state">
          <h2 style={{ fontSize: 18, marginBottom: 6 }}>Belum ada produk untuk di-checkout</h2>
          <p style={{ fontSize: 13, color: 'var(--ink-muted)', marginBottom: 16 }}>
            Pilih produk terlebih dahulu dari katalog atau keranjang Anda.
          </p>
          <Link to="/products" className="btn btn-primary btn-sm">
            Kembali Belanja
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container section-tight">
      <div style={{ marginBottom: 18 }}>
        <h1 style={{ fontSize: 22, fontWeight: 800 }}>Detail Pengiriman &amp; Pembayaran</h1>
        <p style={{ fontSize: 13, color: 'var(--ink-muted)' }}>
          Pastikan alamat dan nomor penerima sudah benar sebelum menyelesaikan pesanan.
        </p>
      </div>

      {error && (
        <div className="alert alert-error" style={{ marginBottom: 16 }}>
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="split-layout">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <h2 style={{ fontSize: 15, fontWeight: 700 }}>Alamat Penerima</h2>
            <div className="form-grid-2">
              <div className="field">
                <label htmlFor="co-name">Nama Penerima</label>
                <input
                  id="co-name"
                  className="input"
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="co-mobile">Nomor HP</label>
                <input
                  id="co-mobile"
                  className="input"
                  value={form.mobile}
                  onChange={(e) => setForm((f) => ({ ...f, mobile: e.target.value }))}
                  required
                />
              </div>
            </div>

            <div className="form-grid-2">
              <div className="field">
                <label htmlFor="co-email">Email Konfirmasi</label>
                <input
                  id="co-email"
                  className="input"
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="co-pin">Kode Pos</label>
                <input
                  id="co-pin"
                  className="input"
                  inputMode="numeric"
                  placeholder="5 digit kode pos"
                  value={form.pincode}
                  onChange={(e) => setForm((f) => ({ ...f, pincode: e.target.value }))}
                  required
                />
              </div>
            </div>

            <div className="field">
              <label htmlFor="co-addr">Alamat Lengkap</label>
              <textarea
                id="co-addr"
                className="textarea"
                placeholder="Nama jalan, nomor rumah, RT/RW, kecamatan, kota"
                value={form.address}
                onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="co-notes">Catatan Pesanan (Opsional)</label>
              <input
                id="co-notes"
                className="input"
                placeholder="Permintaan khusus atau pesan kado"
                value={form.notes}
                onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
              />
            </div>

            <label className="filter-check">
              <input
                type="checkbox"
                checked={form.saveAddress}
                onChange={(e) => setForm((f) => ({ ...f, saveAddress: e.target.checked }))}
              />
              <span>Simpan sebagai alamat pengiriman utama</span>
            </label>
          </div>

          <div className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <h2 style={{ fontSize: 15, fontWeight: 700 }}>Metode Pembayaran</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
              {PAYMENT_OPTIONS.map((opt) => {
                const active = form.paymentMethod === opt.value;
                return (
                  <label
                    key={opt.value}
                    style={{
                      display: 'flex',
                      gap: 10,
                      padding: 13,
                      borderRadius: 'var(--radius-sm)',
                      border: `1.5px solid ${active ? 'var(--accent)' : 'var(--border)'}`,
                      background: active ? 'var(--accent-soft)' : '#fff',
                      cursor: 'pointer',
                    }}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value={opt.value}
                      checked={active}
                      onChange={() => setForm((f) => ({ ...f, paymentMethod: opt.value }))}
                      style={{ accentColor: 'var(--accent)', marginTop: 2 }}
                    />
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 13.5 }}>{opt.title}</div>
                      <div style={{ fontSize: 11.5, color: 'var(--ink-secondary)', marginTop: 2 }}>{opt.desc}</div>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>
        </div>

        {/* Summary Column */}
        <aside className="panel" style={{ position: 'sticky', top: 84, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700 }}>Ringkasan Pesanan</h2>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxHeight: 260, overflowY: 'auto' }}>
            {checkoutLines.map((l) => (
              <div key={l.key} style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <SafeImage
                  src={l.mainImg}
                  alt={l.title}
                  style={{ width: 52, height: 52, borderRadius: 6, objectFit: 'cover', border: '1px solid var(--border)', flexShrink: 0 }}
                />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 12.5, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {l.title}
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>
                    {l.size} · {l.quantity}x {formatRupiah(l.finalUnitPrice)}
                  </div>
                </div>
                <strong style={{ fontSize: 12.5 }}>{formatRupiah(l.lineTotal)}</strong>
              </div>
            ))}
          </div>

          <div style={{ borderTop: '1px solid var(--border)', paddingTop: 12 }}>
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                className="input"
                placeholder="Kode voucher"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
              />
              <button type="button" className="btn btn-outline" onClick={handleApplyCoupon}>
                <Ticket size={15} /> Pakai
              </button>
            </div>
            {couponMsg.text && (
              <div
                style={{
                  fontSize: 12,
                  marginTop: 6,
                  color: couponMsg.type === 'success' ? 'var(--success)' : 'var(--danger)',
                }}
              >
                {couponMsg.text}
              </div>
            )}
          </div>

          <div style={{ borderTop: '1px solid var(--border)', paddingTop: 8 }}>
            <div className="summary-row">
              <span>Subtotal Produk</span>
              <span>{formatRupiah(subtotal)}</span>
            </div>
            {couponDiscount > 0 && (
              <div className="summary-row">
                <span>Potongan Voucher</span>
                <span style={{ color: 'var(--success)', fontWeight: 600 }}>- {formatRupiah(couponDiscount)}</span>
              </div>
            )}
            <div className="summary-row">
              <span>Ongkos Kirim</span>
              <span>{shippingFee === 0 ? 'Gratis' : formatRupiah(shippingFee)}</span>
            </div>
            <div className="summary-row total">
              <span>Total Bayar</span>
              <span>{formatRupiah(grandTotal)}</span>
            </div>
          </div>

          <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={submitting}>
            {submitting ? 'Memproses Pesanan...' : 'Buat Pesanan Sekarang'}
          </button>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, fontSize: 11.5, color: 'var(--ink-muted)' }}>
            <ShieldCheck size={14} color="var(--accent)" />
            <span>Total dihitung &amp; diverifikasi oleh server</span>
          </div>
        </aside>
      </form>
    </div>
  );
}
