import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, X } from 'lucide-react';
import { api } from '../../api/client.js';
import ProductCard from '../../components/ProductCard.jsx';
import { formatRupiah } from '../../utils/format.js';

const SORT_OPTIONS = [
  { value: 'popular', label: 'Terpopuler' },
  { value: 'newest', label: 'Terbaru' },
  { value: 'price_asc', label: 'Harga Terendah' },
  { value: 'price_desc', label: 'Harga Tertinggi' },
  { value: 'discount', label: 'Diskon Terbesar' },
  { value: 'rating', label: 'Rating Tertinggi' },
];

const GENDER_OPTIONS = ['Pria', 'Wanita', 'Unisex'];

export default function ProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [facets, setFacets] = useState({ categories: [], genders: [] });
  const [pagination, setPagination] = useState({ page: 1, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const search = searchParams.get('search') || '';
  const selectedCategory = searchParams.get('category') || '';
  const selectedGender = searchParams.get('gender') || '';
  const sort = searchParams.get('sort') || 'popular';
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const inStock = searchParams.get('inStock') === 'true';
  const page = Number(searchParams.get('page') || 1);

  const [priceDraft, setPriceDraft] = useState({ min: minPrice, max: maxPrice });

  useEffect(() => {
    setPriceDraft({ min: minPrice, max: maxPrice });
  }, [minPrice, maxPrice]);

  const updateParams = useCallback(
    (patch) => {
      const next = new URLSearchParams(searchParams);
      for (const [k, v] of Object.entries(patch)) {
        if (v === '' || v === null || v === undefined || v === false) {
          next.delete(k);
        } else {
          next.set(k, String(v));
        }
      }
      if (!Object.prototype.hasOwnProperty.call(patch, 'page')) {
        next.delete('page');
      }
      setSearchParams(next);
    },
    [searchParams, setSearchParams]
  );

  const resetAll = () => {
    setPriceDraft({ min: '', max: '' });
    setSearchParams({});
  };

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const { data } = await api.get('/products', {
          params: {
            search: search || undefined,
            category: selectedCategory || undefined,
            gender: selectedGender || undefined,
            sort,
            minPrice: minPrice || undefined,
            maxPrice: maxPrice || undefined,
            inStock: inStock ? 'true' : undefined,
            page,
            limit: 15,
          },
        });
        if (!active) return;
        setProducts(data.products || []);
        setPagination(data.pagination || { page: 1, total: 0, totalPages: 1 });
        setFacets(data.facets || { categories: [], genders: [] });
      } catch {
        if (active) setProducts([]);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [search, selectedCategory, selectedGender, sort, minPrice, maxPrice, inStock, page]);

  const toggleMulti = (currentValue, key, item) => {
    const arr = currentValue ? currentValue.split(',').filter(Boolean) : [];
    const next = arr.includes(item) ? arr.filter((x) => x !== item) : [...arr, item];
    updateParams({ [key]: next.join(',') });
  };

  const selectedCats = selectedCategory ? selectedCategory.split(',').filter(Boolean) : [];
  const selectedGenders = selectedGender ? selectedGender.split(',').filter(Boolean) : [];
  const advancedFilterCount = selectedGenders.length + (minPrice ? 1 : 0) + (maxPrice ? 1 : 0) + (inStock ? 1 : 0);
  const totalFilterCount = selectedCats.length + advancedFilterCount;

  const sortedCategories = [...(facets.categories || [])].sort();

  return (
    <div className="container section-tight">
      <div style={{ marginBottom: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: 8 }}>
        <div>
          <h1 style={{ fontSize: 21, fontWeight: 700 }}>
            {search ? `Hasil untuk "${search}"` : 'Katalog Produk'}
          </h1>
          <p style={{ fontSize: 12.5, color: 'var(--ink-muted)', marginTop: 2 }}>
            Menampilkan {products.length} dari {pagination.total} produk
          </p>
        </div>
        {search && (
          <button type="button" className="btn btn-outline btn-sm" onClick={() => updateParams({ search: '' })}>
            <X size={13} /> Hapus pencarian
          </button>
        )}
      </div>

      {/* Top Horizontal Category Bar + Right Controls */}
      <div className="catalog-topbar">
        <div className="catalog-cat-scroll">
          <button
            type="button"
            className={`chip ${selectedCats.length === 0 ? 'active' : ''}`}
            onClick={() => updateParams({ category: '' })}
          >
            Semua
          </button>
          {sortedCategories.map((cat) => {
            const active = selectedCats.includes(cat);
            return (
              <button
                key={cat}
                type="button"
                className={`chip ${active ? 'active' : ''}`}
                onClick={() => toggleMulti(selectedCategory, 'category', cat)}
              >
                {cat}
              </button>
            );
          })}
        </div>

        <div className="catalog-controls">
          <select
            className="select"
            value={sort}
            onChange={(e) => updateParams({ sort: e.target.value })}
            aria-label="Urutkan produk"
          >
            {SORT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            className={`btn btn-sm ${advancedFilterCount > 0 ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setDrawerOpen(true)}
          >
            <SlidersHorizontal size={14} />
            Filter{advancedFilterCount > 0 ? ` (${advancedFilterCount})` : ''}
          </button>
        </div>
      </div>

      {/* Active Filter Chips */}
      {totalFilterCount > 0 && (
        <div className="active-filter-row">
          {selectedCats.map((cat) => (
            <span key={`c-${cat}`} className="active-tag">
              {cat}
              <button type="button" onClick={() => toggleMulti(selectedCategory, 'category', cat)} aria-label={`Hapus ${cat}`}>
                <X size={12} />
              </button>
            </span>
          ))}
          {selectedGenders.map((g) => (
            <span key={`g-${g}`} className="active-tag">
              {g}
              <button type="button" onClick={() => toggleMulti(selectedGender, 'gender', g)} aria-label={`Hapus ${g}`}>
                <X size={12} />
              </button>
            </span>
          ))}
          {minPrice && (
            <span className="active-tag">
              Min {formatRupiah(minPrice)}
              <button type="button" onClick={() => updateParams({ minPrice: '' })} aria-label="Hapus harga minimum">
                <X size={12} />
              </button>
            </span>
          )}
          {maxPrice && (
            <span className="active-tag">
              Maks {formatRupiah(maxPrice)}
              <button type="button" onClick={() => updateParams({ maxPrice: '' })} aria-label="Hapus harga maksimum">
                <X size={12} />
              </button>
            </span>
          )}
          {inStock && (
            <span className="active-tag">
              Stok tersedia
              <button type="button" onClick={() => updateParams({ inStock: false })} aria-label="Hapus filter stok">
                <X size={12} />
              </button>
            </span>
          )}
          <button type="button" className="btn btn-ghost btn-sm" onClick={resetAll}>
            Reset semua
          </button>
        </div>
      )}

      {/* Full-Width Product Grid (5 Col Desktop / 2 Col Mobile) */}
      {loading ? (
        <div className="product-grid">
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} className="skeleton" style={{ height: 290 }} />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="empty-state">
          <h3 style={{ fontSize: 17, marginBottom: 6 }}>Produk tidak ditemukan</h3>
          <p style={{ fontSize: 13, color: 'var(--ink-muted)', marginBottom: 16 }}>
            Coba ubah kata kunci atau longgarkan filter yang aktif.
          </p>
          <button type="button" className="btn btn-primary btn-sm" onClick={resetAll}>
            Tampilkan Semua Produk
          </button>
        </div>
      ) : (
        <>
          <div className="product-grid">
            {products.map((p) => (
              <ProductCard key={p._id} product={p} />
            ))}
          </div>

          {pagination.totalPages > 1 && (
            <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 26 }}>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                disabled={page <= 1}
                onClick={() => updateParams({ page: page - 1 })}
              >
                Sebelumnya
              </button>
              <span style={{ alignSelf: 'center', fontSize: 13, color: 'var(--ink-secondary)', padding: '0 8px' }}>
                Halaman {page} / {pagination.totalPages}
              </span>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                disabled={page >= pagination.totalPages}
                onClick={() => updateParams({ page: page + 1 })}
              >
                Berikutnya
              </button>
            </div>
          )}
        </>
      )}

      {/* Right Slide-Over Filter Drawer (Desktop & Mobile) */}
      {drawerOpen && (
        <div className="drawer-backdrop" onClick={() => setDrawerOpen(false)}>
          <div className="drawer-panel" onClick={(e) => e.stopPropagation()}>
            <div className="drawer-header">
              <strong style={{ fontFamily: 'var(--font-display)', fontSize: 16 }}>Filter Lanjutan</strong>
              <button type="button" className="icon-btn" onClick={() => setDrawerOpen(false)} aria-label="Tutup">
                <X size={18} />
              </button>
            </div>

            <div className="drawer-body">
              <div>
                <div className="filter-group-title">Kategori</div>
                {sortedCategories.map((cat) => (
                  <label key={cat} className="filter-check">
                    <input
                      type="checkbox"
                      checked={selectedCats.includes(cat)}
                      onChange={() => toggleMulti(selectedCategory, 'category', cat)}
                    />
                    <span>{cat}</span>
                  </label>
                ))}
              </div>

              <div>
                <div className="filter-group-title">Gender</div>
                {GENDER_OPTIONS.map((g) => (
                  <label key={g} className="filter-check">
                    <input
                      type="checkbox"
                      checked={selectedGenders.includes(g)}
                      onChange={() => toggleMulti(selectedGender, 'gender', g)}
                    />
                    <span>{g}</span>
                  </label>
                ))}
              </div>

              <div>
                <div className="filter-group-title">Rentang Harga (Rp)</div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <input
                    type="number"
                    className="input"
                    placeholder="Min"
                    value={priceDraft.min}
                    onChange={(e) => setPriceDraft((p) => ({ ...p, min: e.target.value }))}
                  />
                  <input
                    type="number"
                    className="input"
                    placeholder="Maks"
                    value={priceDraft.max}
                    onChange={(e) => setPriceDraft((p) => ({ ...p, max: e.target.value }))}
                  />
                </div>
              </div>

              <div>
                <label className="filter-check">
                  <input
                    type="checkbox"
                    checked={inStock}
                    onChange={(e) => updateParams({ inStock: e.target.checked })}
                  />
                  <span>Hanya stok tersedia</span>
                </label>
              </div>
            </div>

            <div className="drawer-footer">
              <button
                type="button"
                className="btn btn-outline"
                style={{ flex: 1 }}
                onClick={() => {
                  resetAll();
                  setDrawerOpen(false);
                }}
              >
                Reset
              </button>
              <button
                type="button"
                className="btn btn-primary"
                style={{ flex: 1 }}
                onClick={() => {
                  updateParams({ minPrice: priceDraft.min, maxPrice: priceDraft.max });
                  setDrawerOpen(false);
                }}
              >
                Terapkan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
