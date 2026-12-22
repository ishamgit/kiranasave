import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import Navbar from "./components/Navbar";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { CartProvider } from "./context/CartContext";
import { LocationProvider } from "./context/LocationContext";
import AdminDashboardPage from "./pages/AdminDashboardPage";
import CartCheckoutPage from "./pages/CartCheckoutPage";
import ComparePricesPage from "./pages/ComparePricesPage";
import CustomerOrdersPage from "./pages/CustomerOrdersPage";
import HomeMarketplace from "./pages/HomeMarketplace";
import LoginRegisterPage from "./pages/LoginRegisterPage";
import ShopkeeperPortalPage from "./pages/ShopkeeperPortalPage";
import StoreDetailPage from "./pages/StoreDetailPage";
import StoresPage from "./pages/StoresPage";
import { getActivePortal, getPortalUrl } from "./utils/portal";

function ProtectedRoute({ children, role }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="h-40 animate-pulse rounded-2xl bg-white" />;
  if (!user) return <Navigate to="/auth" replace />;
  if (role && user.role !== role) return <Navigate to="/auth" replace />;
  return children;
}

function PortalRoutes() {
  const portal = getActivePortal();

  if (portal === "store") {
    return (
      <Routes>
        <Route
          path="/"
          element={
            <ProtectedRoute role="shopkeeper">
              <ShopkeeperPortalPage />
            </ProtectedRoute>
          }
        />
        <Route path="/auth" element={<LoginRegisterPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    );
  }

  if (portal === "admin") {
    return (
      <Routes>
        <Route
          path="/"
          element={
            <ProtectedRoute role="admin">
              <AdminDashboardPage />
            </ProtectedRoute>
          }
        />
        <Route path="/auth" element={<LoginRegisterPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    );
  }

  // Customer Domain
  return (
    <Routes>
      <Route path="/" element={<HomeMarketplace />} />
      <Route path="/stores" element={<StoresPage />} />
      <Route path="/stores/:id" element={<StoreDetailPage />} />
      <Route path="/compare" element={<ComparePricesPage />} />
      <Route path="/cart" element={<CartCheckoutPage />} />
      <Route path="/auth" element={<LoginRegisterPage />} />
      <Route
        path="/orders"
        element={
          <ProtectedRoute role="customer">
            <CustomerOrdersPage />
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  const portal = getActivePortal();

  return (
    <AuthProvider>
      <LocationProvider>
        <CartProvider>
          <BrowserRouter>
            <div className="min-h-screen flex flex-col bg-slate-50">
              <Navbar />
              <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
                <PortalRoutes />
              </main>
              <footer className="border-t border-slate-200 bg-white py-5 text-center text-xs text-slate-500">
                <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 sm:flex-row sm:px-6 lg:px-8">
                  <span>
                    KiranaSave — Hyperlocal 2 km Affordable Grocery Marketplace • Direct In-Store Pickup
                  </span>
                  <div className="flex items-center gap-4 font-semibold">
                    <a
                      href={getPortalUrl("customer")}
                      className={portal === "customer" ? "text-brand-700 underline" : "hover:text-slate-900"}
                    >
                      Customer Domain
                    </a>
                    <a
                      href={getPortalUrl("store")}
                      className={portal === "store" ? "text-amber-700 underline" : "hover:text-slate-900"}
                    >
                      Store Partner Domain
                    </a>
                    <a
                      href={getPortalUrl("admin")}
                      className={portal === "admin" ? "text-slate-900 underline" : "hover:text-slate-900"}
                    >
                      Admin Domain
                    </a>
                  </div>
                </div>
              </footer>
            </div>
          </BrowserRouter>
        </CartProvider>
      </LocationProvider>
    </AuthProvider>
  );
}
