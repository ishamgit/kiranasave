import { useEffect, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Edit3,
  Package,
  Plus,
  Store,
  Trash2,
  Upload,
} from "lucide-react";
import { apiFetch, resolveAssetUrl } from "../api/client";
import StorePinPicker from "../components/StorePinPicker";
import { useAuth } from "../context/AuthContext";

const CATEGORIES = [
  "Staples & Grains",
  "Dairy & Bakery",
  "Cooking Oils & Ghee",
  "Snacks & Breakfast",
  "Beverages",
  "Household & Cleaning",
  "Personal Care",
];

const EMPTY_PRODUCT = {
  name: "",
  brand: "",
  category: CATEGORIES[0],
  unit: "1 kg",
  description: "",
  listing_type: "near_expiry",
  cost_price: "",
  mrp: "",
  selling_price: "",
  stock_quantity: "",
  expiry_date: "",
  image_url: "",
};

export default function ShopkeeperPortalPage() {
  const { setShop: setContextShop } = useAuth();
  const [dashboard, setDashboard] = useState(null);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [tab, setTab] = useState("inventory");
  const [loading, setLoading] = useState(true);

  const [showProductModal, setShowProductModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [productForm, setProductForm] = useState(EMPTY_PRODUCT);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [formError, setFormError] = useState("");

  const [shopForm, setShopForm] = useState({
    name: "",
    address: "",
    locality: "",
    city: "Bengaluru",
    pincode: "",
    phone: "",
    opening_hours: "8:00 AM - 9:30 PM",
    description: "",
    latitude: 12.9784,
    longitude: 77.6408,
  });

  const loadAll = async () => {
    setLoading(true);
    try {
      const dash = await apiFetch("/api/shopkeeper/dashboard");
      setDashboard(dash);
      setContextShop(dash.shop || null);
      if (dash.shop) {
        setShopForm({
          name: dash.shop.name || "",
          address: dash.shop.address || "",
          locality: dash.shop.locality || "",
          city: dash.shop.city || "Bengaluru",
          pincode: dash.shop.pincode || "",
          phone: dash.shop.phone || "",
          opening_hours: dash.shop.opening_hours || "8:00 AM - 9:30 PM",
          description: dash.shop.description || "",
          latitude: dash.shop.latitude ?? 12.9784,
          longitude: dash.shop.longitude ?? 77.6408,
        });
        const [prodRes, ordRes] = await Promise.all([
          apiFetch("/api/shopkeeper/products"),
          apiFetch("/api/shopkeeper/orders"),
        ]);
        setProducts(prodRes.products || []);
        setOrders(ordRes.orders || []);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleSaveShop = async (e) => {
    e.preventDefault();
    try {
      const method = dashboard?.shop ? "PUT" : "POST";
      await apiFetch("/api/shopkeeper/shop", {
        method,
        body: JSON.stringify(shopForm),
      });
      loadAll();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleImageFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    setFormError("");
    try {
      const fd = new FormData();
      fd.append("image", file);
      const res = await apiFetch("/api/shopkeeper/upload-image", {
        method: "POST",
        body: fd,
      });
      setProductForm((prev) => ({ ...prev, image_url: res.image_url }));
    } catch (err) {
      setFormError(err.message);
    } finally {
      setUploadingImage(false);
    }
  };

  const openCreateModal = () => {
    setEditingId(null);
    setProductForm(EMPTY_PRODUCT);
    setFormError("");
    setShowProductModal(true);
  };

  const openEditModal = (p) => {
    setEditingId(p.id);
    setProductForm({
      name: p.name,
      brand: p.brand || "",
      category: p.category,
      unit: p.unit,
      description: p.description || "",
      listing_type: p.listing_type,
      cost_price: p.cost_price,
      mrp: p.mrp,
      selling_price: p.selling_price,
      stock_quantity: p.stock_quantity,
      expiry_date: p.expiry_date,
      image_url: p.image_url || "",
    });
    setFormError("");
    setShowProductModal(true);
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    setFormError("");
    try {
      if (editingId) {
        await apiFetch(`/api/shopkeeper/products/${editingId}`, {
          method: "PUT",
          body: JSON.stringify(productForm),
        });
      } else {
        await apiFetch("/api/shopkeeper/products", {
          method: "POST",
          body: JSON.stringify(productForm),
        });
      }
      setShowProductModal(false);
      loadAll();
    } catch (err) {
      setFormError(err.message);
    }
  };

  const handleDeleteProduct = async (id) => {
    if (!confirm("Delete or archive this product listing?")) return;
    try {
      await apiFetch(`/api/shopkeeper/products/${id}`, { method: "DELETE" });
      loadAll();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleOrderStatus = async (orderId, status) => {
    try {
      await apiFetch(`/api/shopkeeper/orders/${orderId}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      loadAll();
    } catch (err) {
      alert(err.message);
    }
  };

  if (loading) {
    return <div className="h-64 animate-pulse rounded-2xl border bg-white" />;
  }

  const shop = dashboard?.shop;
  const stats = dashboard?.stats;

  if (!shop) {
    return (
      <div className="mx-auto max-w-2xl rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <h1 className="text-2xl font-extrabold text-slate-900">
          Register Your Kirana Store
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Complete your store profile so Admin can verify your shop and publish your discounted inventory.
        </p>
        <form onSubmit={handleSaveShop} className="mt-6 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <input
              required
              placeholder="Store Name"
              value={shopForm.name}
              onChange={(e) => setShopForm({ ...shopForm, name: e.target.value })}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <input
              required
              placeholder="Contact Phone"
              value={shopForm.phone}
              onChange={(e) => setShopForm({ ...shopForm, phone: e.target.value })}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <input
              required
              placeholder="Locality / Area"
              value={shopForm.locality}
              onChange={(e) => setShopForm({ ...shopForm, locality: e.target.value })}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <input
              required
              placeholder="Pincode"
              value={shopForm.pincode}
              onChange={(e) => setShopForm({ ...shopForm, pincode: e.target.value })}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <input
            required
            placeholder="Street Address"
            value={shopForm.address}
            onChange={(e) => setShopForm({ ...shopForm, address: e.target.value })}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <textarea
            rows={2}
            placeholder="Short description of your store"
            value={shopForm.description}
            onChange={(e) => setShopForm({ ...shopForm, description: e.target.value })}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <StorePinPicker
            latitude={shopForm.latitude}
            longitude={shopForm.longitude}
            addressQuery={`${shopForm.address} ${shopForm.locality} ${shopForm.pincode}`}
            onChange={(lat, lng) =>
              setShopForm((prev) => ({ ...prev, latitude: lat, longitude: lng }))
            }
          />
          <button
            type="submit"
            className="rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-brand-700"
          >
            Submit Store for Verification
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Store Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div>
          <div className="flex items-center gap-2.5">
            <Store className="h-6 w-6 text-brand-600" />
            <h1 className="text-2xl font-extrabold text-slate-900">{shop.name}</h1>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-3 py-0.5 text-xs font-bold uppercase ${
                shop.verification_status === "verified"
                  ? "bg-emerald-100 text-emerald-800"
                  : shop.verification_status === "pending"
                  ? "bg-amber-100 text-amber-800"
                  : "bg-rose-100 text-rose-800"
              }`}
            >
              {shop.verification_status === "verified" ? (
                <CheckCircle2 className="h-3.5 w-3.5" />
              ) : (
                <AlertCircle className="h-3.5 w-3.5" />
              )}
              {shop.verification_status}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {shop.address}, {shop.locality} ({shop.pincode}) • {shop.opening_hours}
          </p>
        </div>

        <button
          onClick={openCreateModal}
          disabled={shop.verification_status !== "verified"}
          title={
            shop.verification_status !== "verified"
              ? "Only Admin-verified registered stores can add products"
              : "Add Discounted Product"
          }
          className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-brand-700 disabled:cursor-not-allowed disabled:bg-slate-300"
        >
          <Plus className="h-4 w-4" />
          Add Discounted Product
        </button>
      </div>

      {shop.verification_status !== "verified" && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          Your store status is currently <strong>{shop.verification_status}</strong>. To protect marketplace integrity, only Admin-verified registered stores can add or publish products. Sign in on the Admin domain to approve this store.
        </div>
      )}

      {/* KPI Cards */}
      {stats && (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <div className="text-xs font-semibold text-slate-500">Active Listings</div>
            <div className="mt-1 text-2xl font-extrabold text-slate-900">
              {stats.active_listings}
            </div>
            <div className="text-xs text-amber-700">
              {stats.expiring_soon_count} expiring within 7 days
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <div className="text-xs font-semibold text-slate-500">Auto-Hidden / Expired</div>
            <div className="mt-1 text-2xl font-extrabold text-slate-900">
              {stats.unavailable_count}
            </div>
            <div className="text-xs text-slate-500">Removed from customer catalog</div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <div className="text-xs font-semibold text-slate-500">Active Pickup Orders</div>
            <div className="mt-1 text-2xl font-extrabold text-brand-700">
              {stats.active_orders_count}
            </div>
            <div className="text-xs text-slate-500">
              {stats.collected_orders_count} collected
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <div className="text-xs font-semibold text-slate-500">Collected Revenue</div>
            <div className="mt-1 text-2xl font-extrabold text-slate-900">
              ₹{stats.total_revenue}
            </div>
            <div className="text-xs text-emerald-700">
              ₹{stats.customer_savings_generated} saved by locals
            </div>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-2 border-b border-slate-200">
        {[
          { id: "inventory", label: `Inventory (${products.length})` },
          { id: "orders", label: `Pickup Orders (${orders.length})` },
          { id: "profile", label: "Store Profile" },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`border-b-2 px-4 py-2.5 text-sm font-bold transition ${
              tab === t.id
                ? "border-brand-600 text-brand-700"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "inventory" && (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs font-bold uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Cost / MRP / Deal</th>
                <th className="px-4 py-3">Stock</th>
                <th className="px-4 py-3">Expiry</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {products.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      {p.image_url ? (
                        <img
                          src={resolveAssetUrl(p.image_url)}
                          alt={p.name}
                          className="h-10 w-10 rounded-lg object-cover"
                        />
                      ) : (
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-400">
                          <Package className="h-5 w-5" />
                        </div>
                      )}
                      <div>
                        <div className="font-bold text-slate-900">{p.name}</div>
                        <div className="text-xs text-slate-500">
                          {p.category} • {p.unit}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <div>Cost: ₹{p.cost_price}</div>
                    <div className="text-slate-400 line-through">MRP: ₹{p.mrp}</div>
                    <div className="font-bold text-brand-700">
                      Deal: ₹{p.selling_price} ({p.discount_percent}% off)
                    </div>
                  </td>
                  <td className="px-4 py-3 font-semibold">{p.stock_quantity}</td>
                  <td className="px-4 py-3 text-xs">
                    <div className="font-semibold">{p.expiry_date}</div>
                    <div className="text-slate-500">
                      {p.days_to_expiry < 0
                        ? "Expired"
                        : `${p.days_to_expiry} days left`}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    {p.is_available ? (
                      <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                        Active
                      </span>
                    ) : (
                      <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-bold text-rose-700">
                        {p.unavailable_reason || "Unavailable"}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex gap-2">
                      <button
                        onClick={() => openEditModal(p)}
                        disabled={shop.verification_status !== "verified"}
                        className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                        title="Edit"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteProduct(p.id)}
                        className="rounded-lg border border-slate-200 p-1.5 text-rose-600 hover:bg-rose-50"
                        title="Delete"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "orders" && (
        <div className="space-y-4">
          {orders.length === 0 ? (
            <div className="rounded-2xl border border-dashed bg-white p-10 text-center text-sm text-slate-500">
              No pickup orders received yet.
            </div>
          ) : (
            orders.map((order) => (
              <div
                key={order.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900">{order.order_code}</span>
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold uppercase text-slate-700">
                        {order.status.replaceAll("_", " ")}
                      </span>
                    </div>
                    <div className="text-xs text-slate-600 mt-1">
                      Customer: <strong>{order.customer_name}</strong> ({order.customer_phone || "N/A"}) • Slot: {order.pickup_slot}
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="rounded-xl bg-slate-100 px-3 py-1.5 text-center">
                      <div className="text-[10px] font-bold uppercase text-slate-500">
                        Pickup Code
                      </div>
                      <div className="text-sm font-extrabold tracking-widest text-slate-900">
                        {order.pickup_code}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-extrabold text-slate-900">
                        ₹{order.total_amount}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {order.payment_method.replaceAll("_", " ")}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-3 space-y-1 text-xs text-slate-700">
                  {order.items.map((item) => (
                    <div key={item.id} className="flex justify-between">
                      <span>
                        {item.product_name} ({item.unit}) × {item.quantity}
                      </span>
                      <span className="font-semibold">₹{item.line_total}</span>
                    </div>
                  ))}
                </div>

                <div className="mt-4 flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-3">
                  {order.status === "pending" && (
                    <button
                      onClick={() => handleOrderStatus(order.id, "confirmed")}
                      className="rounded-xl bg-sky-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-sky-700"
                    >
                      Confirm Order
                    </button>
                  )}
                  {["pending", "confirmed"].includes(order.status) && (
                    <button
                      onClick={() => handleOrderStatus(order.id, "ready_for_pickup")}
                      className="rounded-xl bg-brand-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-brand-700"
                    >
                      Mark Ready for Pickup
                    </button>
                  )}
                  {["confirmed", "ready_for_pickup"].includes(order.status) && (
                    <button
                      onClick={() => handleOrderStatus(order.id, "collected")}
                      className="rounded-xl bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-800"
                    >
                      Mark Collected
                    </button>
                  )}
                  {["pending", "confirmed", "ready_for_pickup"].includes(order.status) && (
                    <button
                      onClick={() => handleOrderStatus(order.id, "cancelled")}
                      className="rounded-xl border border-rose-200 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-50"
                    >
                      Cancel & Restore Stock
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === "profile" && (
        <form
          onSubmit={handleSaveShop}
          className="max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 space-y-4"
        >
          <h2 className="text-lg font-bold text-slate-900">Update Store Details</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Store Name
              </label>
              <input
                required
                value={shopForm.name}
                onChange={(e) => setShopForm({ ...shopForm, name: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Phone
              </label>
              <input
                required
                value={shopForm.phone}
                onChange={(e) => setShopForm({ ...shopForm, phone: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Locality
              </label>
              <input
                required
                value={shopForm.locality}
                onChange={(e) => setShopForm({ ...shopForm, locality: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Pincode
              </label>
              <input
                required
                value={shopForm.pincode}
                onChange={(e) => setShopForm({ ...shopForm, pincode: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Address
            </label>
            <input
              required
              value={shopForm.address}
              onChange={(e) => setShopForm({ ...shopForm, address: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Opening Hours
            </label>
            <input
              required
              value={shopForm.opening_hours}
              onChange={(e) =>
                setShopForm({ ...shopForm, opening_hours: e.target.value })
              }
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Description
            </label>
            <textarea
              rows={2}
              value={shopForm.description}
              onChange={(e) =>
                setShopForm({ ...shopForm, description: e.target.value })
              }
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <StorePinPicker
            latitude={shopForm.latitude}
            longitude={shopForm.longitude}
            addressQuery={`${shopForm.address} ${shopForm.locality} ${shopForm.pincode}`}
            onChange={(lat, lng) =>
              setShopForm((prev) => ({ ...prev, latitude: lat, longitude: lng }))
            }
          />
          <button
            type="submit"
            className="rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-brand-700"
          >
            Save Store Profile
          </button>
        </form>
      )}

      {/* Add/Edit Product Modal */}
      {showProductModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 overflow-y-auto">
          <form
            onSubmit={handleSaveProduct}
            className="w-full max-w-xl rounded-3xl bg-white p-6 shadow-xl space-y-4 my-8"
          >
            <h2 className="text-xl font-extrabold text-slate-900">
              {editingId ? "Edit Product Listing" : "Add Near-Expiry / Surplus Product"}
            </h2>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Product Name
                </label>
                <input
                  required
                  value={productForm.name}
                  onChange={(e) =>
                    setProductForm({ ...productForm, name: e.target.value })
                  }
                  placeholder="e.g., Amul Taaza Toned Milk"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Category
                </label>
                <select
                  value={productForm.category}
                  onChange={(e) =>
                    setProductForm({ ...productForm, category: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Deal Type
                </label>
                <select
                  value={productForm.listing_type}
                  onChange={(e) =>
                    setProductForm({ ...productForm, listing_type: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                >
                  <option value="near_expiry">Near Expiry</option>
                  <option value="surplus">Surplus Inventory</option>
                  <option value="slow_moving">Slow Moving Stock</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Brand (optional)
                </label>
                <input
                  value={productForm.brand}
                  onChange={(e) =>
                    setProductForm({ ...productForm, brand: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Pack Size / Unit
                </label>
                <input
                  required
                  value={productForm.unit}
                  onChange={(e) =>
                    setProductForm({ ...productForm, unit: e.target.value })
                  }
                  placeholder="e.g., 1 kg, 500 ml"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Cost Price (₹)
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={productForm.cost_price}
                  onChange={(e) =>
                    setProductForm({ ...productForm, cost_price: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  MRP (₹)
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={productForm.mrp}
                  onChange={(e) =>
                    setProductForm({ ...productForm, mrp: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Selling Price (₹)
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={productForm.selling_price}
                  onChange={(e) =>
                    setProductForm({ ...productForm, selling_price: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Available Stock
                </label>
                <input
                  type="number"
                  min="0"
                  required
                  value={productForm.stock_quantity}
                  onChange={(e) =>
                    setProductForm({ ...productForm, stock_quantity: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Expiry Date (validated to prevent expired listings)
                </label>
                <input
                  type="date"
                  required
                  value={productForm.expiry_date}
                  onChange={(e) =>
                    setProductForm({ ...productForm, expiry_date: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>

              <div className="sm:col-span-2 space-y-2">
                <label className="block text-xs font-semibold text-slate-700">
                  Product Image (Upload via Cloudinary/Local or Paste URL)
                </label>
                <div className="flex flex-wrap gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100">
                    <Upload className="h-3.5 w-3.5" />
                    {uploadingImage ? "Uploading..." : "Upload Image"}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageFile}
                      className="hidden"
                    />
                  </label>
                  <input
                    value={productForm.image_url}
                    onChange={(e) =>
                      setProductForm({ ...productForm, image_url: e.target.value })
                    }
                    placeholder="Or paste image URL..."
                    className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={productForm.description}
                  onChange={(e) =>
                    setProductForm({ ...productForm, description: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>

            {formError && (
              <div className="rounded-xl bg-rose-50 p-3 text-xs font-semibold text-rose-700">
                {formError}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowProductModal(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-brand-600 px-5 py-2 text-sm font-bold text-white hover:bg-brand-700"
              >
                {editingId ? "Update Product" : "Publish Listing"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
