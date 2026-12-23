import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { api } from '../../api/client.js';
import ProductCard from '../../components/ProductCard.jsx';
import { useCart } from '../../context/CartContext.jsx';

export default function WishlistPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const { wishlistIds } = useCart();

  useEffect(() => {
    setLoading(true);
    api
      .get('/wishlist')
      .then(({ data }) => setItems(data.items || []))
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, [wishlistIds.length]);

  return (
    <div className="container section-tight">
      <div style={{ marginBottom: 18 }}>
        <h1 style={{ fontSize: 22, fontWeight: 800 }}>Daftar Favorit</h1>
        <p style={{ fontSize: 13, color: 'var(--ink-muted)' }}>{items.length} produk tersimpan</p>
      </div>

      {loading ? (
        <div className="product-grid">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="skeleton" style={{ height: 300 }} />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="empty-state">
          <Heart size={36} color="var(--ink-muted)" style={{ margin: '0 auto 12px' }} />
          <h2 style={{ fontSize: 18, marginBottom: 6 }}>Belum ada produk favorit</h2>
          <p style={{ fontSize: 13, color: 'var(--ink-muted)', marginBottom: 16 }}>
            Simpan produk yang Anda sukai agar mudah dibandingkan nanti.
          </p>
          <Link to="/products" className="btn btn-primary btn-sm">
            Jelajahi Katalog
          </Link>
        </div>
      ) : (
        <div className="product-grid">
          {items.map((item) => (
            <ProductCard key={item._id} product={item.product} />
          ))}
        </div>
      )}
    </div>
  );
}
