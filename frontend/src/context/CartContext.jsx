import { createContext, useContext, useEffect, useMemo, useState } from "react";

const CartContext = createContext(null);
const STORAGE_KEY = "kiranasave_cart_v1";

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items]);

  const addItem = (product, quantity = 1) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      if (existing) {
        const nextQty = Math.min(product.stock_quantity, existing.quantity + quantity);
        return prev.map((i) =>
          i.product.id === product.id ? { product, quantity: nextQty } : i
        );
      }
      return [...prev, { product, quantity: Math.min(product.stock_quantity, quantity) }];
    });
  };

  const updateQuantity = (productId, quantity) => {
    if (quantity <= 0) {
      setItems((prev) => prev.filter((i) => i.product.id !== productId));
      return;
    }
    setItems((prev) =>
      prev.map((i) =>
        i.product.id === productId
          ? { ...i, quantity: Math.min(i.product.stock_quantity, quantity) }
          : i
      )
    );
  };

  const removeItem = (productId) => {
    setItems((prev) => prev.filter((i) => i.product.id !== productId));
  };

  const clearCart = () => setItems([]);

  const summary = useMemo(() => {
    const totalItems = items.reduce((sum, i) => sum + i.quantity, 0);
    const totalPayable = items.reduce(
      (sum, i) => sum + i.product.selling_price * i.quantity,
      0
    );
    const totalSavings = items.reduce(
      (sum, i) =>
        sum + Math.max(0, i.product.mrp - i.product.selling_price) * i.quantity,
      0
    );

    const byShopMap = {};
    for (const item of items) {
      const sid = item.product.shop_id;
      if (!byShopMap[sid]) {
        byShopMap[sid] = {
          shop_id: sid,
          shop_name: item.product.shop_name,
          shop_locality: item.product.shop_locality,
          shop_address: item.product.shop_address,
          items: [],
        };
      }
      byShopMap[sid].items.push(item);
    }

    return {
      totalItems,
      totalPayable,
      totalSavings,
      groupedByShop: Object.values(byShopMap),
    };
  }, [items]);

  return (
    <CartContext.Provider
      value={{ items, addItem, updateQuantity, removeItem, clearCart, ...summary }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}
