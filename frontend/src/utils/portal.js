const ENV_PORTAL = (import.meta.env.VITE_PORTAL_MODE || "").trim().toLowerCase();

export function getActivePortal() {
  if (ENV_PORTAL === "admin" || ENV_PORTAL === "store" || ENV_PORTAL === "customer") {
    return ENV_PORTAL;
  }
  if (typeof window === "undefined") return "customer";

  const host = window.location.hostname.toLowerCase();
  if (host.startsWith("admin.")) return "admin";
  if (host.startsWith("stores.") || host.startsWith("store.") || host.startsWith("shop.")) {
    return "store";
  }
  return "customer";
}

export function getPortalUrl(targetPortal) {
  const envMap = {
    customer: import.meta.env.VITE_CUSTOMER_ORIGIN,
    store: import.meta.env.VITE_STORE_ORIGIN,
    admin: import.meta.env.VITE_ADMIN_ORIGIN,
  };
  if (envMap[targetPortal]) {
    return envMap[targetPortal];
  }
  if (typeof window === "undefined") return "/";

  const { protocol, hostname, port } = window.location;
  const portPart = port ? `:${port}` : "";
  const lower = hostname.toLowerCase();

  if (
    lower === "localhost" ||
    lower === "127.0.0.1" ||
    lower.endsWith(".localhost")
  ) {
    if (targetPortal === "admin") return `${protocol}//admin.localhost${portPart}`;
    if (targetPortal === "store") return `${protocol}//stores.localhost${portPart}`;
    return `${protocol}//localhost${portPart}`;
  }

  const rootHost = lower.replace(/^(www\.|admin\.|stores\.|store\.|shop\.)/, "");
  if (targetPortal === "admin") return `${protocol}//admin.${rootHost}${portPart}`;
  if (targetPortal === "store") return `${protocol}//stores.${rootHost}${portPart}`;
  return `${protocol}//${rootHost}${portPart}`;
}

export const PORTAL_META = {
  customer: {
    name: "KiranaSave",
    subtitle: "Customer Marketplace • 2 km Hyperlocal Deals",
    badge: "Customer Domain",
    role: "customer",
  },
  store: {
    name: "KiranaSave Stores",
    subtitle: "Verified Store Partner Portal",
    badge: "Store Domain",
    role: "shopkeeper",
  },
  admin: {
    name: "KiranaSave Admin",
    subtitle: "Platform Governance & Store Verification",
    badge: "Admin Domain",
    role: "admin",
  },
};
