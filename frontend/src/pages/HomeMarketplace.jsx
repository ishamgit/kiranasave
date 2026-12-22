import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Filter, MapPin, Search, Sparkles, Store, Tag } from "lucide-react";
import { apiFetch } from "../api/client";
import LocationBar from "../components/LocationBar";
import ProductCard from "../components/ProductCard";
import { useLocationContext } from "../context/LocationContext";

export default function HomeMarketplace() {
  const { location, geoParams } = useLocationContext();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [localities, setLocalities] = useState([]);
  const [loading, setLoading] = useState(true);

  const [q, setQ] = useState("");
  const [category, setCategory] = useState("all");
  const [locality, setLocality] = useState("all");
  const [listingType, setListingType] = useState("all");
  const [sort, setSort] = useState("discount");
  const [expiringSoonOnly, setExpiringSoonOnly] = useState(false);

  useEffect(() => {
    Promise.all([
      apiFetch("/api/products/categories"),
      apiFetch("/api/products/localities"),
    ])
      .then(([catRes, locRes]) => {
        setCategories(catRes.categories || []);
        setLocalities(locRes.localities || []);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const params = new URLSearchParams(geoParams);
    if (q.trim()) params.set("q", q.trim());
    if (category !== "all") params.set("category", category);
    if (locality !== "all") params.set("locality", locality);
    if (listingType !== "all") params.set("listing_type", listingType);
    if (sort) params.set("sort", sort);
    if (expiringSoonOnly) params.set("max_days", "7");

    apiFetch(`/api/products?${params.toString()}`)
      .then((res) => {
        if (active) setProducts(res.products || []);
      })
      .catch(() => {
        if (active) setProducts([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [q, category, locality, listingType, sort, expiringSoonOnly, location]);

  return (
    <div className="space-y-6">
      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-800 via-brand-700 to-emerald-600 p-6 text-white shadow-lg sm:p-10">
        <div className="relative z-10 max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur">
            <Sparkles className="h-3.5 w-3.5 text-amber-300" />
            Hyperlocal 2 km Radius • Save up to 50% • Zero food waste
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
            Affordable groceries from real Kirana stores within 2 km.
          </h1>
          <p className="text-sm text-emerald-50 sm:text-base">
            Use your live GPS or enter your street address to discover verified neighborhood shops within a 2 km pickup radius offering near-expiry and surplus groceries.
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <Link
              to="/compare"
              className="rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-brand-800 shadow-sm transition hover:bg-emerald-50"
            >
              Compare Nearby Prices
            </Link>
            <Link
              to="/stores"
              className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20"
            >
              <Store className="h-4 w-4" />
              View 2 km Store Map
            </Link>
          </div>
        </div>
      </section>

      {/* Live GPS & 2km Radius Picker */}
      <LocationBar />

      {/* Filter Bar */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-4">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search atta, milk, oil, brand, or shop..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-brand-500 focus:bg-white"
            />
          </div>

          <div className="relative md:col-span-2">
            <MapPin className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <select
              value={locality}
              onChange={(e) => setLocality(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-brand-500 focus:bg-white"
            >
              <option value="all">All Areas</option>
              {localities.map((l) => (
                <option key={`${l.locality}-${l.pincode}`} value={l.locality}>
                  {l.locality} ({l.pincode})
                </option>
              ))}
            </select>
          </div>

          <div className="relative md:col-span-2">
            <Tag className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-brand-500 focus:bg-white"
            >
              <option value="all">All Categories</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={listingType}
              onChange={(e) => setListingType(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-brand-500 focus:bg-white"
            >
              <option value="all">All Deal Types</option>
              <option value="near_expiry">Near Expiry</option>
              <option value="surplus">Surplus Stock</option>
              <option value="slow_moving">Slow Moving</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-brand-500 focus:bg-white"
            >
              <option value="discount">Highest Discount</option>
              <option value="distance">Nearest Store</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="expiry">Expiring Soonest</option>
            </select>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
            <input
              type="checkbox"
              checked={expiringSoonOnly}
              onChange={(e) => setExpiringSoonOnly(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
            />
            Show urgent deals expiring within 7 days
          </label>
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <Filter className="h-3.5 w-3.5" />
            <span>
              {products.length} verified active deals
              {location.radiusKm > 0 ? ` within ${location.radiusKm} km` : ""}
            </span>
          </div>
        </div>
      </section>

      {/* Product Grid */}
      {loading ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="h-80 animate-pulse rounded-2xl border border-slate-200 bg-white p-4"
            />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center space-y-2">
          <p className="text-base font-semibold text-slate-700">
            No verified stores or products found within {location.radiusKm} km of {location.label}.
          </p>
          <p className="text-sm text-slate-500">
            Register a real store at your location via the Shopkeeper Portal (verified by Admin), expand your radius, or switch to the Demo Area.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
