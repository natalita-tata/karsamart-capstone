import { useState, useEffect } from 'react';
import { api } from '../../api/client.js';

export default function AdminAudit() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/admin/audit-logs')
      .then(({ data }) => setLogs(data.logs || []))
      .catch(() => setLogs([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div>
        <h1 style={{ fontSize: 22, fontWeight: 800 }}>Log Aktivitas &amp; Keamanan</h1>
        <p style={{ fontSize: 13, color: 'var(--ink-muted)' }}>Riwayat 100 aktivitas penting termasuk login, perubahan status, dan blokir serangan.</p>
      </div>

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Waktu</th>
              <th>Aksi</th>
              <th>Pelaku</th>
              <th>Status</th>
              <th>Keterangan</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={5} style={{ textAlign: 'center', padding: 28 }}>Memuat log...</td>
              </tr>
            ) : logs.length === 0 ? (
              <tr>
                <td colSpan={5} style={{ textAlign: 'center', padding: 28, color: 'var(--ink-muted)' }}>Belum ada catatan aktivitas.</td>
              </tr>
            ) : (
              logs.map((l) => (
                <tr key={l._id}>
                  <td style={{ whiteSpace: 'nowrap', fontSize: 12 }}>
                    {new Date(l.createdAt).toLocaleString('id-ID')}
                  </td>
                  <td style={{ fontWeight: 600, fontSize: 12 }}>{l.action}</td>
                  <td>
                    <div>{l.actorEmail || '-'}</div>
                    <div style={{ fontSize: 11, color: 'var(--ink-muted)' }}>{l.actorRole}</div>
                  </td>
                  <td>
                    <span
                      className={`badge ${
                        l.status === 'success' ? 'badge-success' : l.status === 'blocked' ? 'badge-danger' : 'badge-warning'
                      }`}
                    >
                      {l.status}
                    </span>
                  </td>
                  <td style={{ fontSize: 12, color: 'var(--ink-secondary)' }}>{l.details || '-'}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
