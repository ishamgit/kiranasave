import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { apiFetch, getTokenStorageKey } from "../api/client";
import { getActivePortal, PORTAL_META } from "../utils/portal";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const portal = getActivePortal();
  const expectedRole = PORTAL_META[portal].role;
  const tokenKey = getTokenStorageKey();

  const [user, setUser] = useState(null);
  const [shop, setShop] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshProfile = useCallback(async () => {
    const token = localStorage.getItem(tokenKey);
    if (!token) {
      setUser(null);
      setShop(null);
      setLoading(false);
      return;
    }
    try {
      const data = await apiFetch("/api/auth/me");
      if (data.user?.role !== expectedRole) {
        localStorage.removeItem(tokenKey);
        setUser(null);
        setShop(null);
      } else {
        setUser(data.user);
        setShop(data.shop || null);
      }
    } catch {
      localStorage.removeItem(tokenKey);
      setUser(null);
      setShop(null);
    } finally {
      setLoading(false);
    }
  }, [expectedRole, tokenKey]);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  const login = async (email, password) => {
    const data = await apiFetch("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password, portal }),
    });
    localStorage.setItem(tokenKey, data.access_token);
    setUser(data.user);
    setShop(data.shop || null);
    return data;
  };

  const register = async (payload) => {
    const data = await apiFetch("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({ ...payload, portal }),
    });
    localStorage.setItem(tokenKey, data.access_token);
    setUser(data.user);
    setShop(data.shop || null);
    return data;
  };

  const logout = () => {
    localStorage.removeItem(tokenKey);
    setUser(null);
    setShop(null);
  };

  return (
    <AuthContext.Provider
      value={{ user, shop, setShop, portal, loading, login, register, logout, refreshProfile }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
