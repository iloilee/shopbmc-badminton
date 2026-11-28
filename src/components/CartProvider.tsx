"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { CartItem, Product } from "@/lib/types";

const STORAGE_KEY = "bmc_cart_v1";

interface CartContextValue {
  items: CartItem[];
  totalQuantity: number;
  subtotal: number;
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  addToCart: (product: Product, variant?: string, quantity?: number) => void;
  updateQuantity: (productId: number, variant: string, delta: number) => void;
  removeItem: (productId: number, variant: string) => void;
  clearCart: () => void;
  toastMessage: string | null;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setItems(parsed);
      }
    } catch {
      // Ignore corrupted local storage
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items, hydrated]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 2600);
  }, []);

  const addToCart = useCallback(
    (product: Product, variant?: string, quantity = 1) => {
      const chosenVariant = variant || product.variants[0] || "Tiêu chuẩn";
      setItems((prev) => {
        const idx = prev.findIndex(
          (i) => i.productId === product.id && i.variant === chosenVariant
        );
        if (idx >= 0) {
          const copy = [...prev];
          const nextQty = Math.min(copy[idx].quantity + quantity, product.stock);
          copy[idx] = { ...copy[idx], quantity: nextQty, stock: product.stock };
          return copy;
        }
        return [
          ...prev,
          {
            productId: product.id,
            slug: product.slug,
            name: product.name,
            brand: product.brand,
            price: product.price,
            image: product.image,
            variant: chosenVariant,
            quantity: Math.min(quantity, Math.max(1, product.stock)),
            stock: product.stock,
          },
        ];
      });
      showToast(`Đã thêm "${product.name}" (${chosenVariant}) vào giỏ`);
    },
    [showToast]
  );

  const updateQuantity = useCallback(
    (productId: number, variant: string, delta: number) => {
      setItems((prev) =>
        prev
          .map((item) => {
            if (item.productId !== productId || item.variant !== variant) {
              return item;
            }
            const nextQty = Math.min(item.quantity + delta, item.stock);
            return { ...item, quantity: nextQty };
          })
          .filter((item) => item.quantity > 0)
      );
    },
    []
  );

  const removeItem = useCallback((productId: number, variant: string) => {
    setItems((prev) =>
      prev.filter(
        (item) => !(item.productId === productId && item.variant === variant)
      )
    );
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const totalQuantity = useMemo(
    () => items.reduce((sum, i) => sum + i.quantity, 0),
    [items]
  );

  const subtotal = useMemo(
    () => items.reduce((sum, i) => sum + i.price * i.quantity, 0),
    [items]
  );

  const value = useMemo(
    () => ({
      items,
      totalQuantity,
      subtotal,
      drawerOpen,
      setDrawerOpen,
      addToCart,
      updateQuantity,
      removeItem,
      clearCart,
      toastMessage,
    }),
    [
      items,
      totalQuantity,
      subtotal,
      drawerOpen,
      addToCart,
      updateQuantity,
      removeItem,
      clearCart,
      toastMessage,
    ]
  );

  return (
    <CartContext.Provider value={value}>
      {children}
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white shadow-xl border border-slate-700"
        >
          {toastMessage}
        </div>
      )}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used within CartProvider");
  }
  return ctx;
}
