import { Routes, Route, Navigate } from 'react-router-dom';
import StoreLayout from './layouts/StoreLayout.jsx';
import AdminLayout from './layouts/AdminLayout.jsx';
import { RequireCustomer, RequireAdmin } from './components/ProtectedRoute.jsx';

import LandingPage from './pages/customer/LandingPage.jsx';
import ProductsPage from './pages/customer/ProductsPage.jsx';
import ProductDetailPage from './pages/customer/ProductDetailPage.jsx';
import CartPage from './pages/customer/CartPage.jsx';
import CheckoutPage from './pages/customer/CheckoutPage.jsx';
import OrderSuccessPage from './pages/customer/OrderSuccessPage.jsx';
import ProfilePage from './pages/customer/ProfilePage.jsx';
import WishlistPage from './pages/customer/WishlistPage.jsx';

import LoginCustomer from './pages/auth/LoginCustomer.jsx';
import RegisterCustomer from './pages/auth/RegisterCustomer.jsx';
import LoginAdmin from './pages/auth/LoginAdmin.jsx';
import RegisterAdmin from './pages/auth/RegisterAdmin.jsx';

import AdminDashboard from './pages/admin/AdminDashboard.jsx';
import AdminAnalytics from './pages/admin/AdminAnalytics.jsx';
import AdminOrders from './pages/admin/AdminOrders.jsx';
import AdminProducts from './pages/admin/AdminProducts.jsx';
import AdminUsers from './pages/admin/AdminUsers.jsx';
import AdminCoupons from './pages/admin/AdminCoupons.jsx';
import AdminStorefront from './pages/admin/AdminStorefront.jsx';
import AdminAudit from './pages/admin/AdminAudit.jsx';

export default function App() {
  return (
    <Routes>
      {/* Customer Storefront */}
      <Route element={<StoreLayout />}>
        <Route path="/" element={<LandingPage />} />
        <Route path="/products" element={<ProductsPage />} />
        <Route path="/products/:id" element={<ProductDetailPage />} />

        <Route path="/login" element={<LoginCustomer />} />
        <Route path="/register" element={<RegisterCustomer />} />

        <Route
          path="/cart"
          element={
            <RequireCustomer>
              <CartPage />
            </RequireCustomer>
          }
        />
        <Route
          path="/checkout"
          element={
            <RequireCustomer>
              <CheckoutPage />
            </RequireCustomer>
          }
        />
        <Route
          path="/order-success"
          element={
            <RequireCustomer>
              <OrderSuccessPage />
            </RequireCustomer>
          }
        />
        <Route
          path="/profile"
          element={
            <RequireCustomer>
              <ProfilePage />
            </RequireCustomer>
          }
        />
        <Route
          path="/wishlist"
          element={
            <RequireCustomer>
              <WishlistPage />
            </RequireCustomer>
          }
        />
      </Route>

      {/* Admin Portal Auth (Terpisah dari Pelanggan) */}
      <Route path="/admin/login" element={<LoginAdmin />} />
      <Route path="/admin/register" element={<RegisterAdmin />} />

      {/* Admin SaaS Dashboard */}
      <Route
        path="/admin"
        element={
          <RequireAdmin>
            <AdminLayout />
          </RequireAdmin>
        }
      >
        <Route index element={<AdminDashboard />} />
        <Route path="analytics" element={<AdminAnalytics />} />
        <Route path="orders" element={<AdminOrders />} />
        <Route path="products" element={<AdminProducts />} />
        <Route path="users" element={<AdminUsers />} />
        <Route path="coupons" element={<AdminCoupons />} />
        <Route path="storefront" element={<AdminStorefront />} />
        <Route path="audit" element={<AdminAudit />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
