import React, { createContext, useContext, useEffect, useState } from "react";
import api from "../services/api";
import { useAuth } from "./AuthContext";

const CartContext = createContext(null);

const EMPTY_CART = { items: [], totalQuantity: 0, subtotal: 0, bundleDiscountPct: 0, discount: 0, total: 0 };

export function CartProvider({ children }) {
  const { user } = useAuth();
  const [cart, setCart] = useState(EMPTY_CART);
  const [cartLoading, setCartLoading] = useState(false);

  const fetchCart = async () => {
    if (!user) {
      setCart(EMPTY_CART);
      return;
    }
    setCartLoading(true);
    try {
      const res = await api.get("/cart");
      setCart(res.data);
    } catch {
      setCart(EMPTY_CART);
    } finally {
      setCartLoading(false);
    }
  };

  useEffect(() => {
    fetchCart();
  }, [user]);

  const addToCart = async (productId, quantity = 1) => {
    const res = await api.post("/cart", { productId, quantity });
    setCart(res.data);
    return res.data;
  };

  const addBundleItemsToCart = async (items) => {
    const res = await api.post("/cart", { items });
    setCart(res.data);
    return res.data;
  };

  const updateQuantity = async (itemId, quantity) => {
    const res = await api.put(`/cart/${itemId}`, { quantity });
    setCart(res.data);
    return res.data;
  };

  const removeItem = async (itemId) => {
    const res = await api.delete(`/cart/${itemId}`);
    setCart(res.data);
    return res.data;
  };

  const clearCart = async () => {
    const res = await api.delete("/cart");
    setCart(res.data);
    return res.data;
  };

  return (
    <CartContext.Provider
      value={{ cart, cartLoading, fetchCart, addToCart, addBundleItemsToCart, updateQuantity, removeItem, clearCart }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}
