import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api } from '../api/client.js';
import { useAuth } from './AuthContext.jsx';

const CartContext = createContext(null);

const EMPTY_SUMMARY = {
  itemCount: 0,
  selectedCount: 0,
  totalMrp: 0,
  discountAmount: 0,
  subtotal: 0,
  shippingFee: 0,
  freeShippingThreshold: 150000,
  remainingForFreeShipping: 150000,
  grandTotal: 0,
};

export function CartProvider({ children }) {
  const { isCustomer } = useAuth();
  const [items, setItems] = useState([]);
  const [summary, setSummary] = useState(EMPTY_SUMMARY);
  const [wishlistIds, setWishlistIds] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchCart = useCallback(async () => {
    if (!isCustomer) {
      setItems([]);
      setSummary(EMPTY_SUMMARY);
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.get('/cart');
      setItems(data.items || []);
      setSummary(data.summary || EMPTY_SUMMARY);
    } catch {
      // biarkan state sebelumnya
    } finally {
      setLoading(false);
    }
  }, [isCustomer]);

  const fetchWishlistIds = useCallback(async () => {
    if (!isCustomer) {
      setWishlistIds([]);
      return;
    }
    try {
      const { data } = await api.get('/wishlist');
      setWishlistIds(data.productIds || []);
    } catch {
      // abaikan
    }
  }, [isCustomer]);

  useEffect(() => {
    fetchCart();
    fetchWishlistIds();
  }, [fetchCart, fetchWishlistIds]);

  const addItem = async ({ productId, size, quantity = 1 }) => {
    const { data } = await api.post('/cart', { productId, size, quantity });
    setItems(data.items || []);
    setSummary(data.summary || EMPTY_SUMMARY);
    return data;
  };

  const updateItem = async (id, patch) => {
    const { data } = await api.put(`/cart/${id}`, patch);
    setItems(data.items || []);
    setSummary(data.summary || EMPTY_SUMMARY);
    return data;
  };

  const removeItem = async (id) => {
    const { data } = await api.delete(`/cart/${id}`);
    setItems(data.items || []);
    setSummary(data.summary || EMPTY_SUMMARY);
    return data;
  };

  const toggleWishlist = async (productId) => {
    const { data } = await api.post(`/wishlist/${productId}`);
    setWishlistIds((prev) => {
      const idStr = String(productId);
      if (data.saved) {
        return prev.includes(idStr) ? prev : [...prev, idStr];
      }
      return prev.filter((x) => x !== idStr);
    });
    return data;
  };

  return (
    <CartContext.Provider
      value={{
        items,
        summary,
        wishlistIds,
        loading,
        fetchCart,
        fetchWishlistIds,
        addItem,
        updateItem,
        removeItem,
        toggleWishlist,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart harus digunakan di dalam CartProvider');
  return ctx;
}
