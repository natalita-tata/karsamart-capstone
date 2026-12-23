import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, AlertTriangle } from 'lucide-react';
import { api } from '../../api/client.js';
import { formatRupiah, orderStatusMeta } from '../../utils/format.js';
import SafeImage from '../../components/SafeImage.jsx';

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/admin/dashboard')
      .then((res) => setData(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="kpi-grid">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="skeleton" style={{ height: 96 }} />
          ))}
        </div>
        <div className="skeleton" style={{ height: 260 }} />
      </div>
    );
  }

  const stats = data?.stats || {};
  const recentOrders = data?.recentOrders || [];
  const lowStock = data?.lowStockProducts || [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 800 }}>Ringkasan Toko</h1>
          <p style={{ fontSize: 13, color: 'var(--ink-muted)' }}>Pantau performa penjualan, pesanan aktif, dan inventaris secara real-time.</p>
        </div>
        <Link to="/admin/products" className="btn btn-primary btn-sm">
          + Tambah Produk
        </Link>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">Total Pendapatan</div>
          <div className="kpi-value">{formatRupiah(stats.totalRevenue)}</div>
          <div className="kpi-note">{stats.unitsSold || 0} unit terjual</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Total Pesanan</div>
          <div className="kpi-value">{stats.totalOrders || 0}</div>
          <div className="kpi-note">{stats.activeOrders || 0} pesanan aktif</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Produk Aktif</div>
          <div className="kpi-value">{stats.totalProducts || 0}</div>
          <div className="kpi-note">{stats.lowStockCount || 0} stok menipis (&le; 5)</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Pelanggan Terdaftar</div>
          <div className="kpi-value">{stats.totalUsers || 0}</div>
          <div className="kpi-note">Akun pembeli aktif</div>
        </div>
      </div>

      <div className="split-layout">
        <div className="panel" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 18px', borderBottom: '1px solid var(--border)' }}>
            <h2 style={{ fontSize: 15, fontWeight: 700 }}>Pesanan Terbaru</h2>
            <Link to="/admin/orders" className="section-link">
              Semua pesanan <ArrowRight size={13} />
            </Link>
          </div>
          <div className="table-wrap" style={{ border: 'none', borderRadius: 0 }}>
            <table className="data-table" style={{ minWidth: 520 }}>
              <thead>
                <tr>
                  <th>Kode</th>
                  <th>Pembeli</th>
                  <th>Total</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {recentOrders.length === 0 ? (
                  <tr>
                    <td colSpan={4} style={{ textAlign: 'center', color: 'var(--ink-muted)' }}>
                      Belum ada pesanan masuk.
                    </td>
                  </tr>
                ) : (
                  recentOrders.map((o) => {
                    const st = orderStatusMeta(o.orderStatus);
                    return (
                      <tr key={o._id}>
                        <td style={{ fontWeight: 600 }}>{o.orderCode || o._id.slice(-6)}</td>
                        <td>
                          <div>{o.name}</div>
                          <div style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>{o.title}</div>
                        </td>
                        <td style={{ fontWeight: 600 }}>{formatRupiah(o.totalAmount)}</td>
                        <td><span className={`badge ${st.badge}`}>{st.label}</span></td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="panel">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
            <AlertTriangle size={16} color="var(--warning)" />
            <h2 style={{ fontSize: 15, fontWeight: 700 }}>Peringatan Stok Menipis</h2>
          </div>
          {lowStock.length === 0 ? (
            <p style={{ fontSize: 13, color: 'var(--ink-muted)' }}>Seluruh stok produk berada dalam kondisi aman.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {lowStock.map((p) => (
                <div key={p._id} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <SafeImage
                    src={p.mainImg}
                    alt={p.title}
                    style={{ width: 42, height: 42, borderRadius: 6, objectFit: 'cover', border: '1px solid var(--border)', flexShrink: 0 }}
                  />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 12.5, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {p.title}
                    </div>
                    <div style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>{p.category}</div>
                  </div>
                  <span className={`badge ${p.stock === 0 ? 'badge-danger' : 'badge-warning'}`}>
                    Sisa {p.stock}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
