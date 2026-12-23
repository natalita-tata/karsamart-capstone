import { Link, useLocation } from 'react-router-dom';
import { CheckCircle2, Printer } from 'lucide-react';
import { useState } from 'react';
import { api, getApiError } from '../../api/client.js';
import { useToast } from '../../context/ToastContext.jsx';
import { formatRupiah, paymentStatusMeta } from '../../utils/format.js';

export default function OrderSuccessPage() {
  const location = useLocation();
  const initialOrders = location.state?.orders || [];
  const summary = location.state?.summary;
  const [orders, setOrders] = useState(initialOrders);
  const { showToast } = useToast();

  const handleConfirmPay = async (orderId) => {
    try {
      const { data } = await api.patch(`/orders/${orderId}/confirm-payment`);
      setOrders((prev) => prev.map((o) => (o._id === orderId ? data.order : o)));
      showToast('Pembayaran berhasil dikonfirmasi.', 'success');
    } catch (err) {
      showToast(getApiError(err), 'error');
    }
  };

  if (orders.length === 0) {
    return (
      <div className="container section">
        <div className="empty-state">
          <h2 style={{ fontSize: 18, marginBottom: 8 }}>Tidak ada rincian pesanan terbaru</h2>
          <Link to="/profile" className="btn btn-primary btn-sm">
            Lihat Riwayat Pesanan
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container section-tight" style={{ maxWidth: 760 }}>
      <div className="panel" style={{ padding: 28, textAlign: 'center', marginBottom: 18 }}>
        <CheckCircle2 size={46} color="var(--success)" style={{ margin: '0 auto 10px' }} />
        <h1 style={{ fontSize: 23, fontWeight: 800, marginBottom: 6 }}>Pesanan Berhasil Dibuat</h1>
        <p style={{ fontSize: 13.5, color: 'var(--ink-secondary)' }}>
          Konfirmasi pesanan telah dicatat dengan metode pembayaran <strong>{summary?.paymentMethod || orders[0].paymentMethod}</strong>.
        </p>
        {summary && (
          <div style={{ marginTop: 14, fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 800 }}>
            Total: {formatRupiah(summary.grandTotal)}
          </div>
        )}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {orders.map((o) => {
          const payMeta = paymentStatusMeta(o.paymentStatus);
          return (
            <div key={o._id} className="panel">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
                <div>
                  <strong style={{ fontSize: 14 }}>{o.orderCode}</strong>
                  <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>Estimasi tiba: {o.deliveryDate}</div>
                </div>
                <span className={`badge ${payMeta.badge}`}>{payMeta.label}</span>
              </div>
              <div style={{ fontSize: 13.5, fontWeight: 600 }}>{o.title}</div>
              <div style={{ fontSize: 12.5, color: 'var(--ink-secondary)', marginTop: 3 }}>
                Varian {o.size} · {o.quantity}x · Total {formatRupiah(o.totalAmount)}
              </div>
              <div style={{ fontSize: 12, color: 'var(--ink-muted)', marginTop: 6 }}>
                Penerima: {o.name} ({o.mobile}) — {o.address}, {o.pincode}
              </div>

              {o.paymentStatus === 'unpaid' && o.paymentMethod !== 'COD' && (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  style={{ marginTop: 12 }}
                  onClick={() => handleConfirmPay(o._id)}
                >
                  Konfirmasi Sudah Bayar
                </button>
              )}
            </div>
          );
        })}
      </div>

      <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginTop: 22, flexWrap: 'wrap' }}>
        <button type="button" className="btn btn-outline" onClick={() => window.print()}>
          <Printer size={15} /> Cetak Bukti Pesanan
        </button>
        <Link to="/profile" className="btn btn-primary">
          Pantau di Profil
        </Link>
        <Link to="/products" className="btn btn-outline">
          Lanjut Belanja
        </Link>
      </div>
    </div>
  );
}
