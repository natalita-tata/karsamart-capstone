import { useState, useEffect, useCallback } from 'react';
import { Download } from 'lucide-react';
import { api, getApiError, TOKEN_KEY } from '../../api/client.js';
import { useToast } from '../../context/ToastContext.jsx';
import { formatRupiah, orderStatusMeta, paymentStatusMeta } from '../../utils/format.js';

const STATUS_TABS = [
  { value: '', label: 'Semua' },
  { value: 'order placed', label: 'Menunggu' },
  { value: 'in-transit', label: 'Dikirim' },
  { value: 'delivered', label: 'Selesai' },
  { value: 'cancelled', label: 'Dibatalkan' },
];

export default function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/orders', {
        params: { status: statusFilter || undefined, search: search.trim() || undefined },
      });
      setOrders(data.orders || []);
    } catch {
      setOrders([]);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const handleUpdateStatus = async (orderId, nextStatus) => {
    try {
      const { data } = await api.patch(`/admin/orders/${orderId}/status`, { orderStatus: nextStatus });
      setOrders((prev) => prev.map((o) => (o._id === orderId ? data.order : o)));
      showToast('Status pesanan diperbarui.', 'success');
    } catch (err) {
      showToast(getApiError(err), 'error');
    }
  };

  const handleExportCsv = async () => {
    try {
      const token = localStorage.getItem(TOKEN_KEY);
      const res = await fetch('/api/admin/orders/export', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Gagal mengunduh CSV.');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'karsamart-orders.csv';
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 800 }}>Kelola Pesanan</h1>
          <p style={{ fontSize: 13, color: 'var(--ink-muted)' }}>Perbarui status pengiriman, resi otomatis, dan pembatalan/refund.</p>
        </div>
        <button type="button" className="btn btn-outline btn-sm" onClick={handleExportCsv}>
          <Download size={14} /> Ekspor CSV
        </button>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ display: 'flex', gap: 6, overflowX: 'auto' }}>
          {STATUS_TABS.map((t) => (
            <button
              key={t.value}
              type="button"
              className={`chip ${statusFilter === t.value ? 'active' : ''}`}
              onClick={() => setStatusFilter(t.value)}
            >
              {t.label}
            </button>
          ))}
        </div>
        <input
          className="input"
          style={{ maxWidth: 260 }}
          placeholder="Cari kode, nama, atau produk"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Kode &amp; Tanggal</th>
              <th>Pembeli</th>
              <th>Produk</th>
              <th>Total</th>
              <th>Pembayaran</th>
              <th>Status</th>
              <th>Ubah Status</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', padding: 28 }}>Memuat pesanan...</td>
              </tr>
            ) : orders.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', padding: 28, color: 'var(--ink-muted)' }}>
                  Tidak ada pesanan yang cocok.
                </td>
              </tr>
            ) : (
              orders.map((o) => {
                const st = orderStatusMeta(o.orderStatus);
                const pay = paymentStatusMeta(o.paymentStatus);
                return (
                  <tr key={o._id}>
                    <td>
                      <div style={{ fontWeight: 700 }}>{o.orderCode || o._id.slice(-8)}</div>
                      <div style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>{o.orderDate}</div>
                      {o.trackingNumber && (
                        <div style={{ fontSize: 11, color: 'var(--accent)', fontWeight: 600 }}>{o.trackingNumber}</div>
                      )}
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{o.name}</div>
                      <div style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>{o.mobile}</div>
                    </td>
                    <td>
                      <div style={{ maxWidth: 210, fontWeight: 500 }}>{o.title}</div>
                      <div style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>{o.size} · {o.quantity}x</div>
                    </td>
                    <td style={{ fontWeight: 700 }}>{formatRupiah(o.totalAmount)}</td>
                    <td>
                      <div style={{ fontSize: 12 }}>{o.paymentMethod}</div>
                      <span className={`badge ${pay.badge}`} style={{ marginTop: 3 }}>{pay.label}</span>
                    </td>
                    <td>
                      <span className={`badge ${st.badge}`}>{st.label}</span>
                    </td>
                    <td>
                      <select
                        className="select"
                        style={{ minWidth: 135, padding: '6px 8px', fontSize: 12.5 }}
                        value={o.orderStatus}
                        onChange={(e) => handleUpdateStatus(o._id, e.target.value)}
                      >
                        <option value="order placed">Menunggu</option>
                        <option value="in-transit">Dikirim</option>
                        <option value="delivered">Selesai</option>
                        <option value="cancelled">Batalkan</option>
                      </select>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
