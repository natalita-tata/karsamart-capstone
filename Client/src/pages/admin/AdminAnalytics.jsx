import { useState, useEffect } from 'react';
import { api } from '../../api/client.js';
import { RevenueBarChart, HorizontalBarList } from '../../components/SimpleCharts.jsx';
import { formatRupiah, orderStatusMeta } from '../../utils/format.js';
import SafeImage from '../../components/SafeImage.jsx';

export default function AdminAnalytics() {
  const [days, setDays] = useState(14);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .get(`/admin/analytics?days=${days}`)
      .then((res) => setData(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [days]);

  const byStatusFormatted = (data?.byStatus || []).map((s) => ({
    _id: orderStatusMeta(s._id).label,
    count: s.count,
  }));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 800 }}>Analitik Penjualan</h1>
          <p style={{ fontSize: 13, color: 'var(--ink-muted)' }}>Tren pendapatan harian, kontribusi kategori, dan produk terlaris.</p>
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          {[7, 14, 30].map((d) => (
            <button
              key={d}
              type="button"
              className={`chip ${days === d ? 'active' : ''}`}
              onClick={() => setDays(d)}
            >
              {d} Hari
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="skeleton" style={{ height: 280 }} />
      ) : (
        <>
          <div className="panel">
            <h2 style={{ fontSize: 15, fontWeight: 700, marginBottom: 6 }}>Tren Pendapatan ({days} Hari Terakhir)</h2>
            <p style={{ fontSize: 12.5, color: 'var(--ink-muted)', marginBottom: 14 }}>
              Total periode: <strong style={{ color: 'var(--ink)' }}>{formatRupiah((data?.timeline || []).reduce((a, b) => a + b.revenue, 0))}</strong>
            </p>
            <RevenueBarChart data={data?.timeline || []} />
          </div>

          <div className="form-grid-2">
            <div className="panel">
              <h2 style={{ fontSize: 15, fontWeight: 700, marginBottom: 14 }}>Pendapatan per Kategori</h2>
              <HorizontalBarList items={data?.byCategory || []} valueKey="revenue" labelKey="_id" formatter={formatRupiah} />
            </div>
            <div className="panel">
              <h2 style={{ fontSize: 15, fontWeight: 700, marginBottom: 14 }}>Distribusi Status Pesanan</h2>
              <HorizontalBarList
                items={byStatusFormatted}
                valueKey="count"
                labelKey="_id"
                formatter={(v) => `${v} pesanan`}
              />
            </div>
          </div>

          <div className="panel" style={{ padding: 0, overflow: 'hidden' }}>
            <div style={{ padding: '16px 18px', borderBottom: '1px solid var(--border)' }}>
              <h2 style={{ fontSize: 15, fontWeight: 700 }}>Produk Terlaris</h2>
            </div>
            <div className="table-wrap" style={{ border: 'none', borderRadius: 0 }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Produk</th>
                    <th>Kategori</th>
                    <th>Harga</th>
                    <th>Terjual</th>
                    <th>Stok</th>
                  </tr>
                </thead>
                <tbody>
                  {(data?.topProducts || []).map((p) => (
                    <tr key={p._id}>
                      <td style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <SafeImage src={p.mainImg} alt={p.title} style={{ width: 38, height: 38, borderRadius: 6, objectFit: 'cover' }} />
                        <span style={{ fontWeight: 600 }}>{p.title}</span>
                      </td>
                      <td>{p.category}</td>
                      <td>{formatRupiah(p.price)}</td>
                      <td style={{ fontWeight: 700 }}>{p.soldCount}</td>
                      <td>{p.stock}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
