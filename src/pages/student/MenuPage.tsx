import { useCallback, useEffect, useMemo, useState } from 'react';
import { Search, UtensilsCrossed, AlertCircle, ShoppingBag } from 'lucide-react';
import { supabase } from '@/src/lib/supabase';
import { fetchMenuItems } from '@/src/services/canteenService';
import { useCart } from '@/src/contexts/CartContext';
import { useToast } from '@/src/contexts/ToastContext';
import type { MenuCategory, MenuItem } from '@/src/types/database';
import { FoodCard } from '@/src/components/student/FoodCard';
import { CardGridSkeleton } from '@/src/components/common/LoadingState';
import { EmptyState } from '@/src/components/common/EmptyState';
import {
  MENU_CATEGORIES,
  formatCurrency,
  getFriendlyErrorMessage,
  isItemOrderable,
} from '@/src/utils/format';

export function MenuPage() {
  const { addItem, updateQuantity, getItemQuantity, syncWithMenu, totalItems, subtotal, openDrawer } =
    useCart();
  const { showToast } = useToast();

  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<'all' | MenuCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadMenu = useCallback(async () => {
    try {
      setError(null);
      const data = await fetchMenuItems();
      setMenuItems(data);
      const warnings = syncWithMenu(data);
      if (warnings.length > 0) {
        showToast('Cart updated', warnings[0], 'info');
      }
    } catch (err) {
      setError(getFriendlyErrorMessage(err, 'Unable to load menu items from Supabase.'));
    } finally {
      setLoading(false);
    }
  }, [syncWithMenu, showToast]);

  useEffect(() => {
    void loadMenu();

    const channel = supabase
      .channel('student-menu-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'menu_items' }, () => {
        void loadMenu();
      })
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [loadMenu]);

  const filteredItems = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return menuItems.filter((item) => {
      const categoryMatch =
        selectedCategory === 'all' || String(item.category).toLowerCase() === selectedCategory;
      if (!categoryMatch) return false;
      if (!query) return true;
      return (
        item.name.toLowerCase().includes(query) ||
        (item.description ?? '').toLowerCase().includes(query) ||
        String(item.category).toLowerCase().includes(query)
      );
    });
  }, [menuItems, selectedCategory, searchQuery]);

  const availableCount = useMemo(
    () => filteredItems.filter((item) => isItemOrderable(item)).length,
    [filteredItems]
  );

  const handleAdd = (item: MenuItem) => {
    const res = addItem(item, 1);
    if (!res.ok) {
      showToast('Cannot add item', res.reason, 'error');
      return;
    }
    showToast('Added to cart', `${item.name} added to your order.`, 'success');
  };

  const handleUpdateQty = (itemId: number, qty: number) => {
    const res = updateQuantity(itemId, qty);
    if (!res.ok && res.reason) {
      showToast('Stock limit reached', res.reason, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#29183D] sm:text-3xl">
            Campus Menu
          </h1>
          <p className="mt-1 text-sm text-[#4C3766]">
            Live food availability from the kitchen. Items can be ordered only when enabled and in
            stock.
          </p>
        </div>
        {!loading && !error && (
          <p className="text-xs font-medium text-[#4C3766] tabular-nums">
            {availableCount} available &middot; {filteredItems.length} shown
          </p>
        )}
      </div>

      {/* Search & Category Filter Controls */}
      <div className="space-y-4">
        <div className="relative max-w-lg">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7B6E94]" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search dishes across all categories..."
            aria-label="Search menu items"
            className="w-full rounded-xl border border-[#B7A0D1] bg-[#C9B7DD] py-2.5 pl-10 pr-4 text-sm text-[#29183D] placeholder:text-[#9689AD] transition-colors focus:border-[#6336A5] focus:outline-none focus:ring-2 focus:ring-[#6336A5]/15"
          />
        </div>

        <div
          className="flex gap-1.5 overflow-x-auto pb-1"
          role="tablist"
          aria-label="Menu categories"
        >
          {MENU_CATEGORIES.map((category) => {
            const active = selectedCategory === category.value;
            return (
              <button
                key={category.value}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedCategory(category.value)}
                className={`rounded-xl px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#6336A5] text-white'
                    : 'border border-[#B7A0D1] bg-[#C9B7DD] text-[#4C3766] hover:border-[#6336A5]/40 hover:text-[#43206F]'
                }`}
              >
                {category.label}
              </button>
            );
          })}
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-4 text-sm text-[#991B1B]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]" />
          <div>
            <p>{error}</p>
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                void loadMenu();
              }}
              className="mt-2 text-xs font-semibold text-[#DC2626] underline"
            >
              Retry loading menu
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <CardGridSkeleton count={6} />
      ) : filteredItems.length === 0 ? (
        <EmptyState
          icon={UtensilsCrossed}
          title={
            menuItems.length === 0 ? 'No menu items available yet' : 'No matching dishes found'
          }
          description={
            menuItems.length === 0
              ? 'Canteen staff have not added any dishes to the menu yet. Check back shortly.'
              : 'Try clearing your search or switching to All categories.'
          }
          action={
            menuItems.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('all');
                }}
                className="rounded-xl border border-[#B7A0D1] bg-[#C9B7DD] px-4 py-2 text-sm font-semibold text-[#43206F] hover:bg-[#C9B7DD]"
              >
                Reset filters
              </button>
            )
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredItems.map((item) => (
            <FoodCard
              key={item.id}
              item={item}
              cartQuantity={getItemQuantity(item.id)}
              onAdd={handleAdd}
              onUpdateQty={handleUpdateQty}
            />
          ))}
        </div>
      )}

      {/* Subtle Floating Cart Summary on Mobile / When items exist */}
      {totalItems > 0 && (
        <div className="fixed inset-x-4 bottom-20 z-20 lg:hidden">
          <button
            type="button"
            onClick={openDrawer}
            className="flex w-full items-center justify-between rounded-2xl bg-[#43206F] px-5 py-3.5 text-sm font-semibold text-white shadow-lg shadow-[#43206F]/25"
          >
            <span className="inline-flex items-center gap-2">
              <ShoppingBag className="h-4 w-4" />
              <span className="tabular-nums">
                {totalItems} item{totalItems === 1 ? '' : 's'}
              </span>
            </span>
            <span className="font-mono tabular-nums">View Cart &middot; {formatCurrency(subtotal)}</span>
          </button>
        </div>
      )}
    </div>
  );
}
