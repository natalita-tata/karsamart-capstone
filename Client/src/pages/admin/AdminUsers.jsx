import { useState, useEffect, useCallback } from 'react';
import { api, getApiError } from '../../api/client.js';
import { useToast } from '../../context/ToastContext.jsx';
import { formatRupiah, formatDateId } from '../../utils/format.js';

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/users', { params: { search: search.trim() || undefined } });
      setUsers(data.users || []);
    } catch {
      setUsers([]);
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleToggle = async (u) => {
    try {
      const { data } = await api.patch(`/admin/users/${u._id}/status`, { isActive: !u.isActive });
      showToast(data.message, 'success');
      loadUsers();
    } catch (err) {
      showToast(getApiError(err), 'error');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div>
        <h1 style={{ fontSize: 22, fontWeight: 800 }}>Kelola Pengguna</h1>
        <p style={{ fontSize: 13, color: 'var(--ink-muted)' }}>Daftar akun pelanggan dan pengelola beserta riwayat transaksi.</p>
      </div>

      <input
        className="input"
        style={{ maxWidth: 320 }}
        placeholder="Cari nama atau email"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Nama</th>
              <th>Email</th>
              <th>Peran</th>
              <th>Pesanan</th>
              <th>Total Belanja</th>
              <th>Bergabung</th>
              <th>Status</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={8} style={{ textAlign: 'center', padding: 28 }}>Memuat data pengguna...</td>
              </tr>
            ) : users.length === 0 ? (
              <tr>
                <td colSpan={8} style={{ textAlign: 'center', padding: 28, color: 'var(--ink-muted)' }}>Tidak ada pengguna.</td>
              </tr>
            ) : (
              users.map((u) => (
                <tr key={u._id}>
                  <td style={{ fontWeight: 600 }}>{u.username}</td>
                  <td>{u.email}</td>
                  <td>
                    <span className={`badge ${u.usertype === 'admin' ? 'badge-info' : 'badge-neutral'}`}>
                      {u.usertype === 'admin' ? 'Admin' : 'Pelanggan'}
                    </span>
                  </td>
                  <td>{u.orderCount || 0}</td>
                  <td style={{ fontWeight: 600 }}>{formatRupiah(u.totalSpent || 0)}</td>
                  <td>{formatDateId(u.createdAt)}</td>
                  <td>
                    <span className={`badge ${u.isActive ? 'badge-success' : 'badge-danger'}`}>
                      {u.isActive ? 'Aktif' : 'Nonaktif'}
                    </span>
                  </td>
                  <td>
                    <button
                      type="button"
                      className={`btn btn-sm ${u.isActive ? 'btn-danger-outline' : 'btn-outline'}`}
                      onClick={() => handleToggle(u)}
                    >
                      {u.isActive ? 'Nonaktifkan' : 'Aktifkan'}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
