import { Link, useNavigate } from 'react-router-dom';
import { Trash2, ShoppingBag, ArrowRight } from 'lucide-react';
import { useCart } from '../../context/CartContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { getApiError } from '../../api/client.js';
import SafeImage from '../../components/SafeImage.jsx';
import { formatRupiah } from '../../utils/format.js';

export default function CartPage() {
  const { items, summary, updateItem, removeItem, loading } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const handleQty = async (item, nextQty) => {
    if (nextQty < 1) return;
    try {
      await updateItem(item._id, { quantity: nextQty });
    } catch (err) {
      showToast(getApiError(err), 'error');
    }
  };

  const handleToggleSelect = async (item) => {
    try {
      await updateItem(item._id, { selected: !item.selected });
    } catch (err) {
      showToast(getApiError(err), 'error');
    }
  };

  const handleRemove = async (id) => {
    try {
      await removeItem(id);
      showToast('Produk dihapus dari keranjang.');
    } catch (err) {
      showToast(getApiError(err), 'error');
    }
  };

  if (loading && items.length === 0) {
    return (
      <div className="container section-tight">
        <div className="skeleton" style={{ height: 240 }} />
      </div>
    );
  }

  return (
    <div className="container section-tight">
      <div style={{ marginBottom: 18 }}>
        <h1 style={{ fontSize: 22, fontWeight: 800 }}>Keranjang Belanja</h1>
        <p style={{ fontSize: 13, color: 'var(--ink-muted)' }}>
          {summary.itemCount} barang di keranjang Anda
        </p>
      </div>

      {items.length === 0 ? (
        <div className="empty-state">
          <ShoppingBag size={36} color="var(--ink-muted)" style={{ margin: '0 auto 12px' }} />
          <h2 style={{ fontSize: 18, marginBottom: 6 }}>Keranjang masih kosong</h2>
          <p style={{ fontSize: 13, color: 'var(--ink-muted)', marginBottom: 16 }}>
            Temukan produk pilihan Anda dan tambahkan ke keranjang untuk checkout.
          </p>
          <Link to="/products" className="btn btn-primary btn-sm">
            Jelajahi Produk
          </Link>
        </div>
      ) : (
        <div className="split-layout">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {items.map((item) => (
              <div key={item._id} className="panel" style={{ padding: 14, display: 'flex', gap: 14, alignItems: 'flex-start' }}>
                <input
                  type="checkbox"
                  checked={item.selected}
                  onChange={() => handleToggleSelect(item)}
                  style={{ marginTop: 6, accentColor: 'var(--accent)', width: 16, height: 16 }}
                  aria-label={`Pilih ${item.title}`}
                />
                <Link to={`/products/${item.productId}`} style={{ width: 82, height: 82, flexShrink: 0, borderRadius: 8, overflow: 'hidden', border: '1px solid var(--border)' }}>
                  <SafeImage src={item.mainImg} alt={item.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </Link>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <Link to={`/products/${item.productId}`} style={{ fontWeight: 600, fontSize: 14, display: 'block' }}>
                    {item.title}
                  </Link>
                  <div style={{ fontSize: 12, color: 'var(--ink-muted)', marginTop: 2 }}>
                    Varian: {item.size} · Stok: {item.stock}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginTop: 6, flexWrap: 'wrap' }}>
                    <strong style={{ fontSize: 15, fontFamily: 'var(--font-display)' }}>
                      {formatRupiah(item.finalUnitPrice)}
                    </strong>
                    {item.discount > 0 && (
                      <>
                        <span style={{ fontSize: 12, color: 'var(--ink-muted)', textDecoration: 'line-through' }}>
                          {formatRupiah(item.price)}
                        </span>
                        <span className="badge badge-accent">-{item.discount}%</span>
                      </>
                    )}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 10, gap: 10, flexWrap: 'wrap' }}>
                    <div className="qty-control">
                      <button type="button" onClick={() => handleQty(item, item.quantity - 1)} disabled={item.quantity <= 1}>
                        -
                      </button>
                      <span>{item.quantity}</span>
                      <button type="button" onClick={() => handleQty(item, item.quantity + 1)} disabled={item.quantity >= item.stock}>
                        +
                      </button>
                    </div>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => handleRemove(item._id)} style={{ color: 'var(--danger)' }}>
                      <Trash2 size={14} /> Hapus
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <aside className="panel" style={{ position: 'sticky', top: 84 }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, marginBottom: 12 }}>Ringkasan Harga</h2>

            {summary.remainingForFreeShipping > 0 && summary.subtotal > 0 && (
              <div className="alert alert-info" style={{ marginBottom: 12, fontSize: 12 }}>
                Tambah belanja {formatRupiah(summary.remainingForFreeShipping)} lagi untuk gratis ongkir.
              </div>
            )}

            <div className="summary-row">
              <span>Total Harga Asli ({summary.selectedCount} item)</span>
              <span>{formatRupiah(summary.totalMrp)}</span>
            </div>
            <div className="summary-row">
              <span>Diskon Produk</span>
              <span style={{ color: 'var(--success)', fontWeight: 600 }}>- {formatRupiah(summary.discountAmount)}</span>
            </div>
            <div className="summary-row">
              <span>Estimasi Ongkos Kirim</span>
              <span>{summary.shippingFee === 0 && summary.subtotal > 0 ? 'Gratis' : formatRupiah(summary.shippingFee)}</span>
            </div>
            <div className="summary-row total">
              <span>Total Akhir</span>
              <span>{formatRupiah(summary.grandTotal)}</span>
            </div>

            <button
              type="button"
              className="btn btn-primary btn-lg btn-block"
              style={{ marginTop: 14 }}
              disabled={summary.selectedCount === 0}
              onClick={() => navigate('/checkout')}
            >
              Lanjut ke Checkout <ArrowRight size={16} />
            </button>
          </aside>
        </div>
      )}
    </div>
  );
}
