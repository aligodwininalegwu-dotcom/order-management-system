import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { ToastProvider } from './context/ToastContext';
import { UIProvider } from './context/UIContext';
import CartDrawer from './components/CartDrawer';
import FloatingActions from './components/FloatingActions';
import RouteEffects from './components/RouteEffects';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ProtectedRoute from './components/ProtectedRoute';
import AdminRoute from './components/AdminRoute';
import AdminLayout from './components/AdminLayout';
import ErrorBoundary from './components/ErrorBoundary';

// Pages are loaded on demand so the first visit only downloads what it needs.
const Home = lazy(() => import('./pages/Home'));
const Login = lazy(() => import('./pages/Login'));
const Register = lazy(() => import('./pages/Register'));
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'));
const ResetPassword = lazy(() => import('./pages/ResetPassword'));
const ProductDetail = lazy(() => import('./pages/ProductDetail'));
const Cart = lazy(() => import('./pages/Cart'));
const Checkout = lazy(() => import('./pages/Checkout'));
const OrderHistory = lazy(() => import('./pages/OrderHistory'));
const OrderDetail = lazy(() => import('./pages/OrderDetail'));
const Receipt = lazy(() => import('./pages/Receipt'));
const Account = lazy(() => import('./pages/Account'));
const PaymentCallback = lazy(() => import('./pages/PaymentCallback'));
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const AdminProducts = lazy(() => import('./pages/admin/AdminProducts'));
const AdminOrders = lazy(() => import('./pages/admin/AdminOrders'));
const AdminTransactions = lazy(() => import('./pages/admin/AdminTransactions'));
const NotFound = lazy(() => import('./pages/NotFound'));

const PageLoader = () => (
  <div className="page page-loading" role="status" aria-live="polite">
    <span className="spinner" aria-hidden="true" />
    <span className="visually-hidden">Loading…</span>
  </div>
);

const protectedPage = (element) => <ProtectedRoute>{element}</ProtectedRoute>;

// Re-mounting on every path change replays the page-in animation.
function RouteFade({ children }) {
  const { pathname } = useLocation();
  return (
    <div key={pathname} className="route-fade">
      {children}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <CartProvider>
          <ToastProvider>
            <UIProvider>
            <BrowserRouter>
              <a href="#main" className="skip-link">
                Skip to content
              </a>
              <RouteEffects />
              <Navbar />
              <main id="main" tabIndex={-1}>
                <Suspense fallback={<PageLoader />}>
                  <RouteFade>
                  <Routes>
                    <Route path="/" element={<Home />} />
                    <Route path="/products/:id" element={<ProductDetail />} />
                    <Route path="/login" element={<Login />} />
                    <Route path="/register" element={<Register />} />
                    <Route path="/forgot-password" element={<ForgotPassword />} />
                    <Route path="/reset-password/:token" element={<ResetPassword />} />
                    <Route path="/cart" element={<Cart />} />
                    <Route path="/checkout" element={protectedPage(<Checkout />)} />
                    <Route path="/orders" element={protectedPage(<OrderHistory />)} />
                    <Route path="/orders/:id" element={protectedPage(<OrderDetail />)} />
                    <Route path="/orders/:id/receipt" element={protectedPage(<Receipt />)} />
                    <Route path="/account" element={protectedPage(<Account />)} />
                    <Route path="/payment/callback" element={<PaymentCallback />} />

                    <Route
                      path="/admin"
                      element={
                        <AdminRoute>
                          <AdminLayout />
                        </AdminRoute>
                      }
                    >
                      <Route index element={<Navigate to="dashboard" replace />} />
                      <Route path="dashboard" element={<AdminDashboard />} />
                      <Route path="orders" element={<AdminOrders />} />
                      <Route path="transactions" element={<AdminTransactions />} />
                      <Route path="products" element={<AdminProducts />} />
                    </Route>

                    <Route path="*" element={<NotFound />} />
                  </Routes>
                  </RouteFade>
                </Suspense>
              </main>
              <Footer />
              <CartDrawer />
              <FloatingActions />
            </BrowserRouter>
            </UIProvider>
          </ToastProvider>
        </CartProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
