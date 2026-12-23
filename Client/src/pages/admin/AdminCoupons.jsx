import { useState, useEffect } from 'react';
import { Trash2, Plus } from 'lucide-react';
import { api, getApiError } from '../../api/client.js';
import { useToast } from '../../context/ToastContext.jsx';
import { formatRupiah, formatDateId } from '../../utils/format.js';

export default function AdminCoupons() {
  const [coupons, setCoupons] = useState([]);
  const [form, setForm] = useState({
    code: '',
    title: '',
    description: '',
    discountType: 'percent',
    discountValue: '10',
    maxDiscount: '100000',
    minPurchase: '150000',
    usageLimit: '100',
    expiresAt: '',
  });
  const { showToast } = useToast();

  const loadCoupons = async () => {
    try {
      const { data } = await api.get('/admin/coupons');
      setCoupons(data.coupons || []);
    } catch {
      setCoupons([]);
    }
  };

  useEffect(() => {
    loadCoupons();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/coupons', {
        ...form,
        discountValue: Number(form.discountValue),
        maxDiscount: Number(form.maxDiscount || 0),
        minPurchase: Number(form.minPurchase || 0),
        usageLimit: Number(form.usageLimit || 100),
      });
      setForm({
        code: '',
        title: '',
        description: '',
        discountType: 'percent',
        discountValue: '10',
        maxDiscount: '100000',
        minPurchase: '150000',
        usageLimit: '100',
        expiresAt: '',
      });
      showToast('Voucher baru dibuat.', 'success');
      loadCoupons();
    } catch (err) {
      showToast(getApiError(err), 'error');
    }
  };

  const handleToggle = async (c) => {
    try {
      await api.put(`/admin/coupons/${c._id}`, { isActive: !c.isActive });
      loadCoupons();
    } catch (err) {
      showToast(getApiError(err), 'error');
    }
  };

  const handleDelete = async (c) => {
    if (!window.confirm(`Hapus voucher ${c.code}?`)) return;
    try {
      await api.delete(`/admin/coupons/${c._id}`);
      showToast('Voucher dihapus.', 'success');
      loadCoupons();
    } catch (err) {
      showToast(getApiError(err), 'error');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <div>
        <h1 style={{ fontSize: 22, fontWeight: 800 }}>Voucher Promo</h1>
        <p style={{ fontSize: 13, color: 'var(--ink-muted)' }}>Atur kode potongan belanja untuk meningkatkan konversi pelanggan.</p>
      </div>

      <form onSubmit={handleCreate} className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <h2 style={{ fontSize: 15, fontWeight: 700 }}>Buat Voucher Baru</h2>
        <div className="form-grid-2">
          <div className="field">
            <label>Kode Voucher</label>
            <input className="input" value={form.code} onChange={(e) => setForm((f) => ({ ...f, code: e.target.value.toUpperCase() }))} required />
          </div>
          <div className="field">
            <label>Judul Promo</label>
            <input className="input" value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} required />
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 10 }}>
          <div className="field">
            <label>Tipe Diskon</label>
            <select className="select" value={form.discountType} onChange={(e) => setForm((f) => ({ ...f, discountType: e.target.value }))}>
              <option value="percent">Persen (%)</option>
              <option value="fixed">Nominal (Rp)</option>
            </select>
          </div>
          <div className="field">
            <label>Nilai</label>
            <input type="number" className="input" value={form.discountValue} onChange={(e) => setForm((f) => ({ ...f, discountValue: e.target.value }))} required />
          </div>
          <div className="field">
            <label>Min. Belanja (Rp)</label>
            <input type="number" className="input" value={form.minPurchase} onChange={(e) => setForm((f) => ({ ...f, minPurchase: e.target.value }))} />
          </div>
          <div className="field">
            <label>Kuota Pakai</label>
            <input type="number" className="input" value={form.usageLimit} onChange={(e) => setForm((f) => ({ ...f, usageLimit: e.target.value }))} />
          </div>
          <div className="field">
            <label>Berlaku Sampai</label>
            <input type="date" className="input" value={form.expiresAt} onChange={(e) => setForm((f) => ({ ...f, expiresAt: e.target.value }))} />
          </div>
        </div>
        <button type="submit" className="btn btn-primary btn-sm" style={{ alignSelf: 'flex-start' }}>
          <Plus size={14} /> Simpan Voucher
        </button>
      </form>

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Kode</th>
              <th>Potongan</th>
              <th>Min. Belanja</th>
              <th>Terpakai</th>
              <th>Kedaluwarsa</th>
              <th>Status</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {coupons.map((c) => (
              <tr key={c._id}>
                <td>
                  <strong style={{ color: 'var(--accent)' }}>{c.code}</strong>
                  <div style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>{c.title}</div>
                </td>
                <td>{c.discountType === 'percent' ? `${c.discountValue}%` : formatRupiah(c.discountValue)}</td>
                <td>{formatRupiah(c.minPurchase)}</td>
                <td>{c.usedCount} / {c.usageLimit}</td>
                <td>{formatDateId(c.expiresAt)}</td>
                <td>
                  <span className={`badge ${c.isActive ? 'badge-success' : 'badge-neutral'}`}>
                    {c.isActive ? 'Aktif' : 'Nonaktif'}
                  </span>
                </td>
                <td>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => handleToggle(c)}>
                      {c.isActive ? 'Matikan' : 'Aktifkan'}
                    </button>
                    <button type="button" className="btn btn-danger-outline btn-sm" onClick={() => handleDelete(c)}>
                      <Trash2 size={13} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
