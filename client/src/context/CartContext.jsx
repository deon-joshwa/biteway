import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

export const CartContext = createContext(null);
const STORAGE_KEY = 'biteway_cart_v1';

function loadInitialCart() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (i) => i && i.foodId && Number.isInteger(i.quantity) && i.quantity > 0 && Number.isInteger(i.price),
    );
  } catch {
    return [];
  }
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(loadInitialCart);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      /* storage unavailable: cart still works in-memory for the session */
    }
  }, [items]);

  const addItem = useCallback(
    (food) => {
      const restaurantId = food.restaurantId;
      const current = items;
      const existingRestaurant = current[0]?.restaurantId;
      if (existingRestaurant && restaurantId && existingRestaurant !== restaurantId) {
        throw new Error(
          `Your cart has items from ${current[0].restaurantName || 'another restaurant'}. Clear the cart to order from a different restaurant.`,
        );
      }
      setItems((prev) => {
        const found = prev.find((i) => i.foodId === food.id);
        if (found) {
          return prev.map((i) => (i.foodId === food.id ? { ...i, quantity: Math.min(10, i.quantity + 1) } : i));
        }
        return [
          ...prev,
          {
            foodId: food.id,
            name: food.name,
            price: food.price,
            image: food.image,
            isVeg: food.isVeg,
            restaurantId,
            restaurantName: food.restaurantName || null,
            quantity: 1,
          },
        ];
      });
    },
    [items],
  );

  const increment = useCallback((food) => {
    setItems((prev) =>
      prev.map((i) => (i.foodId === food.id ? { ...i, quantity: Math.min(10, i.quantity + 1) } : i)),
    );
  }, []);

  const decrement = useCallback((foodId) => {
    setItems((prev) =>
      prev
        .map((i) => (i.foodId === foodId ? { ...i, quantity: i.quantity - 1 } : i))
        .filter((i) => i.quantity > 0),
    );
  }, []);

  const removeItem = useCallback((foodId) => {
    setItems((prev) => prev.filter((i) => i.foodId !== foodId));
  }, []);

  const clearCart = useCallback(() => setItems([]), []);

  const clearCartAndAdd = useCallback((food) => {
    setItems([
      {
        foodId: food.id,
        name: food.name,
        price: food.price,
        image: food.image,
        isVeg: food.isVeg,
        restaurantId: food.restaurantId,
        restaurantName: food.restaurantName || null,
        quantity: 1,
      },
    ]);
  }, []);

  const reorderFrom = useCallback((order) => {
    // Clear current cart and add all items from the order
    const newItems = (order.items || []).map((item) => ({
      foodId: item.foodId,
      name: item.name,
      price: item.unitPrice,
      image: item.image,
      isVeg: item.isVeg,
      restaurantId: order.restaurantId,
      restaurantName: order.restaurantName || null,
      quantity: item.quantity,
    }));
    setItems(newItems);
  }, []);

  const value = useMemo(() => {
    const count = items.reduce((sum, i) => sum + i.quantity, 0);
    const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
    const existingRestaurantId = items[0]?.restaurantId || null;
    const existingRestaurantName = items[0]?.restaurantName || null;
    const hasCrossRestaurantConflict = (food) => {
      return existingRestaurantId && food.restaurantId && existingRestaurantId !== food.restaurantId;
    };
    return {
      items,
      count,
      subtotal,
      restaurantId: existingRestaurantId,
      restaurantName: existingRestaurantName,
      addItem,
      increment,
      decrement,
      removeItem,
      clearCart,
      clearCartAndAdd,
      quantityOf: (foodId) => items.find((i) => i.foodId === foodId)?.quantity,
      hasCrossRestaurantConflict,
      reorderFrom,
    };
  }, [items, addItem, increment, decrement, removeItem, clearCart, clearCartAndAdd, reorderFrom]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside <CartProvider>');
  return ctx;
}
