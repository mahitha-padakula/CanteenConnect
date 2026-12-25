import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useAuth } from '@/src/contexts/AuthContext';
import type { CartItem, MenuItem, OrderType, PickupSlot } from '@/src/types/database';
import { isItemOrderable } from '@/src/utils/format';

interface CartContextValue {
  items: CartItem[];
  totalItems: number;
  subtotal: number;
  isDrawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  orderType: OrderType;
  setOrderType: (type: OrderType) => void;
  selectedSlot: PickupSlot | null;
  setSelectedSlot: (slot: PickupSlot | null) => void;
  addItem: (item: MenuItem, qty?: number) => { ok: boolean; reason?: string };
  updateQuantity: (itemId: number, quantity: number) => { ok: boolean; reason?: string };
  removeItem: (itemId: number) => void;
  clearCart: () => void;
  syncWithMenu: (latestMenu: MenuItem[]) => string[];
  getItemQuantity: (itemId: number) => number;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

function getStorageKey(userId: string | undefined) {
  return `scc_cart_v1_${userId ?? 'guest'}`;
}

export function CartProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [items, setItems] = useState<CartItem[]>([]);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [orderType, setOrderType] = useState<OrderType>('immediate');
  const [selectedSlot, setSelectedSlot] = useState<PickupSlot | null>(null);

  // Restore user-scoped cart from localStorage
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(getStorageKey(user?.id));
      if (!raw) {
        setItems([]);
        return;
      }
      const parsed = JSON.parse(raw) as CartItem[];
      if (Array.isArray(parsed)) {
        setItems(
          parsed.filter(
            (entry) =>
              entry &&
              entry.item &&
              typeof entry.item.id === 'number' &&
              Number(entry.quantity) > 0
          )
        );
      } else {
        setItems([]);
      }
    } catch {
      setItems([]);
    }
  }, [user?.id]);

  // Persist user-scoped cart
  useEffect(() => {
    try {
      window.localStorage.setItem(getStorageKey(user?.id), JSON.stringify(items));
    } catch {
      // Ignore storage quota issues gracefully
    }
  }, [items, user?.id]);

  const openDrawer = useCallback(() => setIsDrawerOpen(true), []);
  const closeDrawer = useCallback(() => setIsDrawerOpen(false), []);

  const addItem = useCallback(
    (item: MenuItem, qty = 1): { ok: boolean; reason?: string } => {
      if (!isItemOrderable(item)) {
        return {
          ok: false,
          reason: !item.is_enabled
            ? `${item.name} is currently unavailable.`
            : `${item.name} is sold out.`,
        };
      }

      let result: { ok: boolean; reason?: string } = { ok: true };
      setItems((prev) => {
        const existing = prev.find((entry) => entry.item.id === item.id);
        const currentQty = existing ? existing.quantity : 0;
        const targetQty = currentQty + qty;

        if (targetQty > item.stock_quantity) {
          result = {
            ok: false,
            reason: `Only ${item.stock_quantity} portion${item.stock_quantity === 1 ? '' : 's'} of ${item.name} available right now.`,
          };
          return prev;
        }

        if (existing) {
          return prev.map((entry) =>
            entry.item.id === item.id
              ? { item, quantity: targetQty }
              : entry
          );
        }
        return [...prev, { item, quantity: qty }];
      });

      return result;
    },
    []
  );

  const updateQuantity = useCallback(
    (itemId: number, quantity: number): { ok: boolean; reason?: string } => {
      if (quantity <= 0) {
        setItems((prev) => prev.filter((entry) => entry.item.id !== itemId));
        return { ok: true };
      }

      let result: { ok: boolean; reason?: string } = { ok: true };
      setItems((prev) => {
        const existing = prev.find((entry) => entry.item.id === itemId);
        if (!existing) return prev;
        if (quantity > existing.item.stock_quantity) {
          result = {
            ok: false,
            reason: `Only ${existing.item.stock_quantity} portion${existing.item.stock_quantity === 1 ? '' : 's'} available.`,
          };
          return prev;
        }
        return prev.map((entry) =>
          entry.item.id === itemId ? { ...entry, quantity } : entry
        );
      });

      return result;
    },
    []
  );

  const removeItem = useCallback((itemId: number) => {
    setItems((prev) => prev.filter((entry) => entry.item.id !== itemId));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
    setSelectedSlot(null);
    setOrderType('immediate');
    try {
      window.localStorage.removeItem(getStorageKey(user?.id));
    } catch {
      // Ignore
    }
  }, [user?.id]);

  const syncWithMenu = useCallback((latestMenu: MenuItem[]): string[] => {
    const warnings: string[] = [];
    const byId = new Map(latestMenu.map((m) => [m.id, m]));

    setItems((prev) => {
      if (prev.length === 0) return prev;
      const next: CartItem[] = [];
      for (const entry of prev) {
        const fresh = byId.get(entry.item.id);
        if (!fresh) {
          warnings.push(`${entry.item.name} is no longer on the menu and was removed.`);
          continue;
        }
        if (!isItemOrderable(fresh)) {
          warnings.push(`${fresh.name} is now unavailable or sold out and was removed.`);
          continue;
        }
        if (entry.quantity > fresh.stock_quantity) {
          warnings.push(
            `${fresh.name} quantity was adjusted from ${entry.quantity} to ${fresh.stock_quantity} to match remaining stock.`
          );
          next.push({ item: fresh, quantity: fresh.stock_quantity });
          continue;
        }
        next.push({ item: fresh, quantity: entry.quantity });
      }
      return next;
    });

    return warnings;
  }, []);

  const getItemQuantity = useCallback(
    (itemId: number) => items.find((entry) => entry.item.id === itemId)?.quantity ?? 0,
    [items]
  );

  const totalItems = useMemo(
    () => items.reduce((sum, entry) => sum + entry.quantity, 0),
    [items]
  );

  const subtotal = useMemo(
    () => items.reduce((sum, entry) => sum + Number(entry.item.price) * entry.quantity, 0),
    [items]
  );

  return (
    <CartContext.Provider
      value={{
        items,
        totalItems,
        subtotal,
        isDrawerOpen,
        openDrawer,
        closeDrawer,
        orderType,
        setOrderType,
        selectedSlot,
        setSelectedSlot,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
        syncWithMenu,
        getItemQuantity,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
