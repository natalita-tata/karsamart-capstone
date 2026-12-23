import { Link, useNavigate } from 'react-router-dom';
import { Heart, ShoppingCart, Star } from 'lucide-react';
import SafeImage from './SafeImage.jsx';
import { formatRupiah, calcFinalPrice } from '../utils/format.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { getApiError } from '../api/client.js';

function formatSoldShort(n) {
  const num = Number(n) || 0;
  if (num >= 1000) return `${(num / 1000).toFixed(1).replace('.', ',')}rb terjual`;
  return `${num} terjual`;
}

export default function ProductCard({ product, flashMode = false }) {
  const navigate = useNavigate();
  const { isCustomer } = useAuth();
  const { wishlistIds, toggleWishlist, addItem } = useCart();
  const { showToast } = useToast();

  const id = product._id;
  const finalPrice = calcFinalPrice(product.price, product.discount);
  const isSaved = wishlistIds.includes(String(id));
  const outOfStock = Number(product.stock) < 1;

  const soldRatio = Math.min(
    94,
    Math.max(38, Math.round(((product.soldCount || 10) / ((product.soldCount || 10) + Math.max(product.stock, 8))) * 100))
  );

  const handleWishlist = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isCustomer) {
      showToast('Masuk sebagai pelanggan untuk menyimpan favorit.');
      navigate('/login');
      return;
    }
    try {
      const res = await toggleWishlist(id);
      showToast(res.message, 'success');
    } catch (err) {
      showToast(getApiError(err), 'error');
    }
  };

  const handleQuickAdd = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (outOfStock) return;
    if (!isCustomer) {
      navigate('/login');
      return;
    }
    try {
      const defaultSize = Array.isArray(product.sizes) && product.sizes.length > 0 ? product.sizes[0] : 'All Size';
      await addItem({ productId: id, size: defaultSize, quantity: 1 });
      showToast('Masuk ke keranjang.', 'success');
    } catch (err) {
      showToast(getApiError(err), 'error');
    }
  };

  return (
    <Link to={`/products/${id}`} className="product-card">
      <div className="product-media">
        <SafeImage src={product.mainImg} alt={product.title} />
        {product.isFeatured && <span className="product-mall-tag">MALL</span>}
        {product.discount > 0 && <span className="product-disc-tag">-{product.discount}%</span>}
        <button
          type="button"
          className={`product-wish-btn ${isSaved ? 'saved' : ''}`}
          onClick={handleWishlist}
          aria-label={isSaved ? 'Hapus dari favorit' : 'Simpan ke favorit'}
        >
          <Heart size={14} fill={isSaved ? 'currentColor' : 'none'} />
        </button>
      </div>

      <div className="product-body">
        <h3 className="product-title">{product.title}</h3>

        <div className="product-perk-row">
          {finalPrice >= 100000 && <span className="perk-pill">Gratis Ongkir</span>}
          <span className="perk-pill cod">COD</span>
        </div>

        <div className="product-price-row">
          <span className="product-price">{formatRupiah(finalPrice)}</span>
          {product.discount > 0 && <span className="product-price-old">{formatRupiah(product.price)}</span>}
        </div>

        {flashMode ? (
          <div className="stock-bar-wrap">
            <div className="stock-bar-fill" style={{ width: `${soldRatio}%` }} />
            <span className="stock-bar-text">
              {outOfStock ? 'Habis Terjual' : product.stock <= 8 ? `Tersisa ${product.stock}!` : 'Terjual Cepat'}
            </span>
          </div>
        ) : (
          <div className="product-bottom-row">
            <div className="product-rating">
              <Star size={11} fill="#f59e0b" color="#f59e0b" />
              <span style={{ fontWeight: 700, color: 'var(--ink)' }}>{Number(product.ratingAvg || 0).toFixed(1)}</span>
              <span>| {formatSoldShort(product.soldCount)}</span>
            </div>
            <button
              type="button"
              className="product-quick-cart"
              onClick={handleQuickAdd}
              disabled={outOfStock}
              aria-label="Tambah ke keranjang"
              title="Tambah ke keranjang"
            >
              <ShoppingCart size={13} />
            </button>
          </div>
        )}
      </div>
    </Link>
  );
}
