import { formatRupiah } from '../utils/format.js';

export function RevenueBarChart({ data = [] }) {
  const maxVal = Math.max(...data.map((d) => Number(d.revenue) || 0), 1);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${Math.max(data.length, 1)}, minmax(0, 1fr))`,
          alignItems: 'end',
          gap: 6,
          height: 190,
          paddingTop: 12,
          borderBottom: '1px solid var(--border)',
        }}
      >
        {data.map((d) => {
          const pct = Math.max((Number(d.revenue) / maxVal) * 100, d.revenue > 0 ? 6 : 2);
          return (
            <div
              key={d.date}
              title={`${d.date}: ${formatRupiah(d.revenue)} (${d.orders} pesanan)`}
              style={{ height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', alignItems: 'center' }}
            >
              <div
                style={{
                  width: '100%',
                  maxWidth: 32,
                  height: `${pct}%`,
                  background: d.revenue > 0 ? 'var(--accent)' : 'var(--bg-muted)',
                  borderRadius: '4px 4px 0 0',
                  transition: 'height 0.25s ease',
                }}
              />
            </div>
          );
        })}
      </div>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${Math.max(data.length, 1)}, minmax(0, 1fr))`,
          gap: 6,
          fontSize: 10.5,
          color: 'var(--ink-muted)',
          textAlign: 'center',
        }}
      >
        {data.map((d, idx) => (
          <span key={d.date}>{data.length > 10 && idx % 2 === 1 ? '' : d.label}</span>
        ))}
      </div>
    </div>
  );
}

export function HorizontalBarList({ items = [], valueKey = 'revenue', labelKey = '_id', formatter = formatRupiah }) {
  const maxVal = Math.max(...items.map((i) => Number(i[valueKey]) || 0), 1);

  if (items.length === 0) {
    return <p style={{ fontSize: 13, color: 'var(--ink-muted)' }}>Belum ada data penjualan.</p>;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {items.map((item) => {
        const val = Number(item[valueKey]) || 0;
        const pct = Math.max((val / maxVal) * 100, 3);
        return (
          <div key={String(item[labelKey])} style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5 }}>
              <span style={{ fontWeight: 600 }}>{item[labelKey] || 'Lainnya'}</span>
              <span style={{ color: 'var(--ink-secondary)' }}>{formatter(val)}</span>
            </div>
            <div style={{ height: 8, background: 'var(--bg-muted)', borderRadius: 4, overflow: 'hidden' }}>
              <div style={{ width: `${pct}%`, height: '100%', background: 'var(--accent)', borderRadius: 4 }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
