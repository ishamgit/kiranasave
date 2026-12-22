import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  CheckCircle2,
  MapPin,
  ShoppingBag,
  Store,
  Trash2,
} from "lucide-react";
import { apiFetch } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { useLocationContext } from "../context/LocationContext";

const PICKUP_SLOTS = [
  "Today, 5:00 PM - 8:00 PM",
  "Tomorrow, 9:00 AM - 12:00 PM",
  "Tomorrow, 5:00 PM - 8:00 PM",
];

export default function CartCheckoutPage() {
  const { items, groupedByShop, totalPayable, totalSavings, updateQuantity, removeItem, clearCart } =
    useCart();
  const { user } = useAuth();
  const { location } = useLocationContext();
  const navigate = useNavigate();

  const [pickupSlot, setPickupSlot] = useState(PICKUP_SLOTS[0]);
  const [paymentMethod, setPaymentMethod] = useState("pay_at_store");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [createdOrders, setCreatedOrders] = useState(null);

  const handleCheckout = async () => {
    if (!user) {
      navigate("/auth?next=/cart");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      const payload = {
        items: items.map((i) => ({
          product_id: i.product.id,
          quantity: i.quantity,
        })),
        pickup_slot: pickupSlot,
        payment_method: paymentMethod,
        notes,
        ...(location.radiusKm > 0 && location.lat != null && location.lng != null
          ? {
              customer_lat: location.lat,
              customer_lng: location.lng,
              max_radius_km: location.radiusKm,
            }
          : {}),
      };
      const res = await apiFetch("/api/orders", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      setCreatedOrders(res.orders || []);
      clearCart();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (createdOrders) {
    return (
      <div className="mx-auto max-w-2xl rounded-3xl border border-emerald-200 bg-white p-8 shadow-sm">
        <div className="flex items-center gap-3 text-emerald-700">
          <CheckCircle2 className="h-8 w-8" />
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">
              Pickup Order Confirmed!
            </h1>
            <p className="text-sm text-slate-600">
              Show your Pickup Code at the store counter to collect your groceries.
            </p>
          </div>
        </div>

        <div className="mt-6 space-y-4">
          {createdOrders.map((order) => (
            <div
              key={order.id}
              className="rounded-2xl border border-slate-200 bg-slate-50 p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-slate-500">
                    Order {order.order_code}
                  </div>
                  <div className="text-base font-bold text-slate-900">
                    {order.shop_name}
                  </div>
                  <div className="text-xs text-slate-600">{order.shop_address}</div>
                </div>
                <div className="rounded-xl bg-brand-600 px-4 py-2 text-center text-white">
                  <div className="text-[10px] uppercase tracking-wider opacity-90">
                    Pickup Code
                  </div>
                  <div className="text-lg font-extrabold tracking-widest">
                    {order.pickup_code}
                  </div>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap justify-between text-xs text-slate-600 border-t border-slate-200 pt-2">
                <span>Slot: {order.pickup_slot}</span>
                <span className="font-bold text-slate-900">
                  Pay at Store: ₹{order.total_amount} (Saved ₹{order.total_savings})
                </span>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-6 flex gap-3">
          <Link
            to="/orders"
            className="rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
          >
            View My Orders
          </Link>
          <Link
            to="/"
            className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Continue Shopping
          </Link>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-xl rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
        <ShoppingBag className="mx-auto h-10 w-10 text-slate-400" />
        <h1 className="mt-3 text-xl font-bold text-slate-900">Your cart is empty</h1>
        <p className="mt-1 text-sm text-slate-500">
          Add near-expiry or surplus groceries from nearby kirana stores to reserve for pickup.
        </p>
        <Link
          to="/"
          className="mt-5 inline-block rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
        >
          Browse Deals
        </Link>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="space-y-4 lg:col-span-8">
        <h1 className="text-2xl font-extrabold text-slate-900">
          In-Store Pickup Cart
        </h1>
        {groupedByShop.map((group) => (
          <div
            key={group.shop_id}
            className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
          >
            <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-5 py-3">
              <div className="flex items-center gap-2">
                <Store className="h-4 w-4 text-brand-600" />
                <span className="font-bold text-slate-900">{group.shop_name}</span>
              </div>
              <span className="flex items-center gap-1 text-xs text-slate-500">
                <MapPin className="h-3.5 w-3.5" />
                {group.shop_locality}
              </span>
            </div>

            <div className="divide-y divide-slate-100">
              {group.items.map(({ product, quantity }) => (
                <div
                  key={product.id}
                  className="flex flex-wrap items-center justify-between gap-4 px-5 py-4"
                >
                  <div>
                    <div className="font-semibold text-slate-900">{product.name}</div>
                    <div className="text-xs text-slate-500">
                      {product.unit} • Exp: {product.expiry_date} • ₹{product.selling_price} each
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2 rounded-xl border border-slate-200 px-2 py-1">
                      <button
                        onClick={() => updateQuantity(product.id, quantity - 1)}
                        className="h-6 w-6 rounded bg-slate-100 text-sm font-bold"
                      >
                        -
                      </button>
                      <span className="w-6 text-center text-sm font-bold">{quantity}</span>
                      <button
                        onClick={() => updateQuantity(product.id, quantity + 1)}
                        disabled={quantity >= product.stock_quantity}
                        className="h-6 w-6 rounded bg-slate-100 text-sm font-bold disabled:opacity-40"
                      >
                        +
                      </button>
                    </div>
                    <div className="w-20 text-right font-bold text-slate-900">
                      ₹{(product.selling_price * quantity).toFixed(2)}
                    </div>
                    <button
                      onClick={() => removeItem(product.id)}
                      className="text-slate-400 hover:text-rose-600"
                      title="Remove"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="lg:col-span-4">
        <div className="sticky top-24 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
          <h2 className="text-lg font-bold text-slate-900">Pickup Summary</h2>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Preferred Collection Slot
            </label>
            <select
              value={pickupSlot}
              onChange={(e) => setPickupSlot(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
            >
              {PICKUP_SLOTS.map((slot) => (
                <option key={slot} value={slot}>
                  {slot}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Payment Option (In-Store Collection)
            </label>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
            >
              <option value="pay_at_store">Cash at Store Counter</option>
              <option value="upi_at_store">UPI at Store Counter</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Note for Shopkeeper (optional)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g., Will arrive around 6:30 PM"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
            />
          </div>

          <div className="space-y-2 border-t border-slate-100 pt-3 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>Orders to create</span>
              <span>{groupedByShop.length} store pickup(s)</span>
            </div>
            <div className="flex justify-between text-emerald-700 font-semibold">
              <span>Total Savings vs MRP</span>
              <span>₹{totalSavings.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-base font-extrabold text-slate-900 pt-1">
              <span>Total Payable at Store</span>
              <span>₹{totalPayable.toFixed(2)}</span>
            </div>
          </div>

          {error && (
            <div className="rounded-xl bg-rose-50 p-3 text-xs font-semibold text-rose-700">
              {error}
            </div>
          )}

          <button
            onClick={handleCheckout}
            disabled={submitting}
            className="w-full rounded-xl bg-brand-600 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-brand-700 disabled:opacity-50"
          >
            {submitting
              ? "Reserving Items..."
              : user
              ? "Confirm In-Store Pickup"
              : "Sign In to Place Order"}
          </button>
        </div>
      </div>
    </div>
  );
}
