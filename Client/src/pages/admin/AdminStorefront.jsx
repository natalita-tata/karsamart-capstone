import { useState, useEffect } from 'react';
import { api, getApiError } from '../../api/client.js';
import { useToast } from '../../context/ToastContext.jsx';
import SafeImage from '../../components/SafeImage.jsx';

export default function AdminStorefront() {
  const [banner, setBanner] = useState('');
  const [categoriesText, setCategoriesText] = useState('');
  const [settings, setSettings] = useState({
    storeName: 'KarsaMart',
    tagline: '',
    flatShippingFee: 12000,
    freeShippingThreshold: 150000,
    supportEmail: 'bantuan@karsamart.id',
    supportPhone: '',
  });
  const [saving, setSaving] = useState(false);
  const { showToast } = useToast();

  useEffect(() => {
    api.get('/store/config').then(({ data }) => {
      const cfg = data.config || {};
      setBanner(cfg.banner || '');
      setCategoriesText((cfg.categories || []).join(', '));
      if (cfg.storeSettings) {
        setSettings((s) => ({ ...s, ...cfg.storeSettings }));
      }
    });
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/admin/config', {
        banner: banner.trim(),
        categories: categoriesText
          .split(',')
          .map((c) => c.trim())
          .filter(Boolean),
        storeSettings: {
          ...settings,
          flatShippingFee: Number(settings.flatShippingFee || 0),
          freeShippingThreshold: Number(settings.freeShippingThreshold || 0),
        },
      });
      showToast('Pengaturan etalase berhasil disimpan.', 'success');
    } catch (err) {
      showToast(getApiError(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20, maxWidth: 760 }}>
      <div>
        <h1 style={{ fontSize: 22, fontWeight: 800 }}>Banner &amp; Pengaturan Toko</h1>
        <p style={{ fontSize: 13, color: 'var(--ink-muted)' }}>Perbarui banner utama, daftar kategori, serta aturan ongkos kirim.</p>
      </div>

      <form onSubmit={handleSave} className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div className="field">
          <label>URL Banner Utama</label>
          <input className="input" type="url" value={banner} onChange={(e) => setBanner(e.target.value)} />
          {banner && (
            <div style={{ marginTop: 8, borderRadius: 8, overflow: 'hidden', border: '1px solid var(--border)', aspectRatio: '16/5' }}>
              <SafeImage src={banner} alt="Pratinjau banner" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            </div>
          )}
        </div>

        <div className="field">
          <label>Kategori Aktif (pisahkan dengan koma)</label>
          <input className="input" value={categoriesText} onChange={(e) => setCategoriesText(e.target.value)} />
        </div>

        <div className="form-grid-2">
          <div className="field">
            <label>Nama Toko</label>
            <input className="input" value={settings.storeName} onChange={(e) => setSettings((s) => ({ ...s, storeName: e.target.value }))} />
          </div>
          <div className="field">
            <label>Email Bantuan</label>
            <input className="input" type="email" value={settings.supportEmail} onChange={(e) => setSettings((s) => ({ ...s, supportEmail: e.target.value }))} />
          </div>
        </div>

        <div className="form-grid-2">
          <div className="field">
            <label>Tarif Ongkir Datar (Rp)</label>
            <input type="number" className="input" value={settings.flatShippingFee} onChange={(e) => setSettings((s) => ({ ...s, flatShippingFee: e.target.value }))} />
          </div>
          <div className="field">
            <label>Minimal Belanja Gratis Ongkir (Rp)</label>
            <input type="number" className="input" value={settings.freeShippingThreshold} onChange={(e) => setSettings((s) => ({ ...s, freeShippingThreshold: e.target.value }))} />
          </div>
        </div>

        <button type="submit" className="btn btn-primary" style={{ alignSelf: 'flex-start' }} disabled={saving}>
          {saving ? 'Menyimpan...' : 'Simpan Pengaturan'}
        </button>
      </form>
    </div>
  );
}
