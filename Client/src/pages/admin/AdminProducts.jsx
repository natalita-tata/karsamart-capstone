import { useState, useEffect, useCallback } from 'react';
import { Plus, Pencil, Trash2, X } from 'lucide-react';
import { api, getApiError } from '../../api/client.js';
import { useToast } from '../../context/ToastContext.jsx';
import SafeImage from '../../components/SafeImage.jsx';
import { formatRupiah, calcFinalPrice } from '../../utils/format.js';

const EMPTY_FORM = {
  title: '',
  brand: '',
  description: '',
  category: 'Kecantikan & Skincare',
  gender: 'Unisex',
  price: '',
  discount: '0',
  stock: '15',
  sizes: 'S, M, L, XL',
  mainImg: '',
  carousel: '',
  tags: '',
  isFeatured: false,
  isActive: true,
};

const DEFAULT_CATEGORIES = [
  'Kecantikan & Skincare',
  'Rumah & Living',
  'Gadget & Setup',
  'Fashion & OOTD',
  'Dapur & Camilan',
  'Hobi & Aktif',
];

export default function AdminProducts() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState(DEFAULT_CATEGORIES);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const { showToast } = useToast();

  const loadProducts = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/products', { params: { search: search.trim() || undefined } });
      setProducts(data.products || []);
    } catch {
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  useEffect(() => {
    api
      .get('/store/config')
      .then(({ data }) => {
        const dyn = data?.config?.categories || [];
        if (dyn.length > 0) {
          setCategories(Array.from(new Set([...dyn, ...DEFAULT_CATEGORIES])));
        }
      })
      .catch(() => {});
  }, []);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (p) => {
    setEditingId(p._id);
    setForm({
      title: p.title || '',
      brand: p.brand || '',
      description: p.description || '',
      category: p.category || 'Fashion',
      gender: p.gender || 'Unisex',
      price: String(p.price ?? ''),
      discount: String(p.discount ?? 0),
      stock: String(p.stock ?? 0),
      sizes: Array.isArray(p.sizes) ? p.sizes.join(', ') : '',
      mainImg: p.mainImg || '',
      carousel: Array.isArray(p.carousel) ? p.carousel.join(', ') : '',
      tags: Array.isArray(p.tags) ? p.tags.join(', ') : '',
      isFeatured: Boolean(p.isFeatured),
      isActive: p.isActive !== false,
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        price: Number(form.price),
        discount: Number(form.discount || 0),
        stock: Number(form.stock || 0),
      };
      if (editingId) {
        await api.put(`/admin/products/${editingId}`, payload);
        showToast('Produk berhasil diperbarui.', 'success');
      } else {
        await api.post('/admin/products', payload);
        showToast('Produk baru ditambahkan.', 'success');
      }
      setModalOpen(false);
      loadProducts();
    } catch (err) {
      showToast(getApiError(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (p) => {
    if (!window.confirm(`Hapus produk "${p.title}"?`)) return;
    try {
      await api.delete(`/admin/products/${p._id}`);
      showToast('Produk dihapus.', 'success');
      loadProducts();
    } catch (err) {
      showToast(getApiError(err), 'error');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 800 }}>Kelola Produk</h1>
          <p style={{ fontSize: 13, color: 'var(--ink-muted)' }}>{products.length} produk tercatat dalam katalog.</p>
        </div>
        <button type="button" className="btn btn-primary btn-sm" onClick={openCreate}>
          <Plus size={15} /> Tambah Produk
        </button>
      </div>

      <input
        className="input"
        style={{ maxWidth: 320 }}
        placeholder="Cari nama produk, merek, atau kategori"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Produk</th>
              <th>Kategori</th>
              <th>Harga Jual</th>
              <th>Diskon</th>
              <th>Stok</th>
              <th>Status</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', padding: 28 }}>Memuat katalog...</td>
              </tr>
            ) : products.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', padding: 28, color: 'var(--ink-muted)' }}>
                  Belum ada produk.
                </td>
              </tr>
            ) : (
              products.map((p) => (
                <tr key={p._id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <SafeImage src={p.mainImg} alt={p.title} style={{ width: 42, height: 42, borderRadius: 6, objectFit: 'cover', flexShrink: 0 }} />
                      <div>
                        <div style={{ fontWeight: 600 }}>{p.title}</div>
                        <div style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>{p.brand} · {p.gender}</div>
                      </div>
                    </div>
                  </td>
                  <td>{p.category}</td>
                  <td>
                    <div style={{ fontWeight: 700 }}>{formatRupiah(calcFinalPrice(p.price, p.discount))}</div>
                    {p.discount > 0 && (
                      <div style={{ fontSize: 11, color: 'var(--ink-muted)', textDecoration: 'line-through' }}>
                        {formatRupiah(p.price)}
                      </div>
                    )}
                  </td>
                  <td>{p.discount}%</td>
                  <td>
                    <span className={`badge ${p.stock <= 5 ? (p.stock === 0 ? 'badge-danger' : 'badge-warning') : 'badge-neutral'}`}>
                      {p.stock}
                    </span>
                  </td>
                  <td>
                    <span className={`badge ${p.isActive ? 'badge-success' : 'badge-neutral'}`}>
                      {p.isActive ? 'Aktif' : 'Disembunyikan'}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => openEdit(p)} aria-label="Edit">
                        <Pencil size={13} />
                      </button>
                      <button type="button" className="btn btn-danger-outline btn-sm" onClick={() => handleDelete(p)} aria-label="Hapus">
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <div className="modal-backdrop" onClick={() => setModalOpen(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h2 style={{ fontSize: 18, fontWeight: 800 }}>{editingId ? 'Edit Produk' : 'Tambah Produk Baru'}</h2>
              <button type="button" className="icon-btn" onClick={() => setModalOpen(false)}>
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="form-grid-2">
                <div className="field">
                  <label>Nama Produk</label>
                  <input className="input" value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} required />
                </div>
                <div className="field">
                  <label>Merek</label>
                  <input className="input" value={form.brand} onChange={(e) => setForm((f) => ({ ...f, brand: e.target.value }))} />
                </div>
              </div>

              <div className="field">
                <label>Deskripsi</label>
                <textarea className="textarea" value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} required />
              </div>

              <div className="form-grid-2">
                <div className="field">
                  <label>Kategori</label>
                  <select className="select" value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}>
                    {categories.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label>Gender</label>
                  <select className="select" value={form.gender} onChange={(e) => setForm((f) => ({ ...f, gender: e.target.value }))}>
                    <option value="Pria">Pria</option>
                    <option value="Wanita">Wanita</option>
                    <option value="Unisex">Unisex</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
                <div className="field">
                  <label>Harga (Rp)</label>
                  <input type="number" className="input" value={form.price} onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))} required />
                </div>
                <div className="field">
                  <label>Diskon (%)</label>
                  <input type="number" min="0" max="90" className="input" value={form.discount} onChange={(e) => setForm((f) => ({ ...f, discount: e.target.value }))} />
                </div>
                <div className="field">
                  <label>Stok</label>
                  <input type="number" min="0" className="input" value={form.stock} onChange={(e) => setForm((f) => ({ ...f, stock: e.target.value }))} required />
                </div>
              </div>

              <div className="field">
                <label>Ukuran / Varian (pisahkan dengan koma)</label>
                <input className="input" value={form.sizes} onChange={(e) => setForm((f) => ({ ...f, sizes: e.target.value }))} />
              </div>

              <div className="field">
                <label>URL Foto Utama</label>
                <input className="input" type="url" value={form.mainImg} onChange={(e) => setForm((f) => ({ ...f, mainImg: e.target.value }))} required />
              </div>

              <div className="field">
                <label>URL Galeri Tambahan (pisahkan dengan koma)</label>
                <input className="input" value={form.carousel} onChange={(e) => setForm((f) => ({ ...f, carousel: e.target.value }))} />
              </div>

              <div style={{ display: 'flex', gap: 18 }}>
                <label className="filter-check">
                  <input type="checkbox" checked={form.isFeatured} onChange={(e) => setForm((f) => ({ ...f, isFeatured: e.target.checked }))} />
                  <span>Produk unggulan</span>
                </label>
                <label className="filter-check">
                  <input type="checkbox" checked={form.isActive} onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))} />
                  <span>Tampilkan di toko</span>
                </label>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 6 }}>
                <button type="button" className="btn btn-outline" onClick={() => setModalOpen(false)}>Batal</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Menyimpan...' : 'Simpan Produk'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
