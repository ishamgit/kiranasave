import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Clock, MapPin, Phone, ShieldCheck } from "lucide-react";
import { apiFetch } from "../api/client";
import ProductCard from "../components/ProductCard";
import { useLocationContext } from "../context/LocationContext";

export default function StoreDetailPage() {
  const { id } = useParams();
  const { geoParams } = useLocationContext();
  const [shop, setShop] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams(geoParams);
    apiFetch(`/api/shops/${id}?${params.toString()}`)
      .then((res) => {
        setShop(res.shop);
        setProducts(res.products || []);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return <div className="h-64 animate-pulse rounded-2xl border bg-white" />;
  }

  if (error || !shop) {
    return (
      <div className="rounded-2xl border bg-white p-8 text-center">
        <p className="text-sm font-semibold text-rose-600">{error || "Store not found."}</p>
        <Link to="/stores" className="mt-4 inline-block text-sm font-bold text-brand-700">
          ← Back to stores
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link
        to="/stores"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-brand-700"
      >
        <ArrowLeft className="h-4 w-4" />
        All Nearby Stores
      </Link>

      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-extrabold text-slate-900">{shop.name}</h1>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                <ShieldCheck className="h-3.5 w-3.5" />
                Verified Kirana
              </span>
            </div>
            {shop.description && (
              <p className="mt-2 max-w-2xl text-sm text-slate-600">{shop.description}</p>
            )}
            <div className="mt-4 flex flex-wrap gap-4 text-xs font-medium text-slate-600">
              <span className="flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-brand-600" />
                {shop.address}, {shop.locality} ({shop.pincode})
                {shop.distance_km != null ? ` • ${shop.distance_km} km away` : ""}
              </span>
              <span className="flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-brand-600" />
                {shop.opening_hours}
              </span>
              <span className="flex items-center gap-1.5">
                <Phone className="h-4 w-4 text-brand-600" />
                {shop.phone}
              </span>
            </div>
          </div>
          <div className="rounded-2xl bg-brand-50 px-4 py-3 text-right">
            <div className="text-xs font-semibold text-brand-700">Pickup Policy</div>
            <div className="text-sm font-bold text-brand-900">Direct In-Store Collection</div>
            <div className="text-xs text-brand-700">Pay at store counter</div>
          </div>
        </div>
      </div>

      <div>
        <h2 className="mb-4 text-lg font-bold text-slate-900">
          Available Deals ({products.length})
        </h2>
        {products.length === 0 ? (
          <div className="rounded-2xl border border-dashed bg-white p-10 text-center text-sm text-slate-500">
            This store currently has no active discounted products.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
