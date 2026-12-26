import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  Search,
  UtensilsCrossed,
  AlertCircle,
} from 'lucide-react';
import { supabase } from '@/src/lib/supabase';
import {
  deleteMenuItem,
  fetchMenuItems,
  updateMenuItem,
} from '@/src/services/canteenService';
import { useToast } from '@/src/contexts/ToastContext';
import type { MenuCategory, MenuItem } from '@/src/types/database';
import { FoodImage } from '@/src/components/common/FoodImage';
import { MenuItemModal } from '@/src/components/staff/MenuItemModal';
import { ConfirmDialog } from '@/src/components/common/ConfirmDialog';
import { PageLoader } from '@/src/components/common/LoadingState';
import { EmptyState } from '@/src/components/common/EmptyState';
import {
  CATEGORY_LABELS,
  MENU_CATEGORIES,
  formatCurrency,
  getFriendlyErrorMessage,
  getItemAvailability,
} from '@/src/utils/format';

interface ModalSession {
  open: boolean;
  item: MenuItem | null;
  sessionKey: number;
}

export function MenuManagementPage() {
  const { showToast } = useToast();
  const [items, setItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | MenuCategory>('all');

  const [modalSession, setModalSession] = useState<ModalSession>({
    open: false,
    item: null,
    sessionKey: 0,
  });

  const [deleteTarget, setDeleteTarget] = useState<MenuItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadMenu = useCallback(async () => {
    try {
      setError(null);
      const data = await fetchMenuItems();
      setItems(data);
    } catch (err) {
      setError(getFriendlyErrorMessage(err, 'Unable to load menu items.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadMenu();
    const channel = supabase
      .channel('staff-menu-manage-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'menu_items' }, () => {
        void loadMenu();
      })
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [loadMenu]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        (item.description ?? '').toLowerCase().includes(q)
      );
    });
  }, [items, search, categoryFilter]);

  const openAdd = () => {
    setModalSession((prev) => ({
      open: true,
      item: null,
      sessionKey: prev.sessionKey + 1,
    }));
  };

  const openEdit = (item: MenuItem) => {
    setModalSession((prev) => ({
      open: true,
      item,
      sessionKey: prev.sessionKey + 1,
    }));
  };

  const closeModal = () => {
    setModalSession((prev) => ({
      ...prev,
      open: false,
      item: null,
    }));
  };

  const handleToggleEnabled = async (item: MenuItem) => {
    try {
      await updateMenuItem(item.id, {
        is_enabled: !item.is_enabled,
        stock_quantity: item.stock_quantity,
      });
      showToast(
        !item.is_enabled ? 'Item enabled' : 'Item disabled',
        `${item.name} availability updated.`,
        'info'
      );
      await loadMenu();
    } catch (err) {
      showToast('Update failed', getFriendlyErrorMessage(err), 'error');
    }
  };

  const handleQuickStock = async (item: MenuItem, delta: number) => {
    const nextStock = Math.max(0, item.stock_quantity + delta);
    try {
      await updateMenuItem(item.id, { stock_quantity: nextStock, is_enabled: item.is_enabled });
      await loadMenu();
    } catch (err) {
      showToast('Stock update failed', getFriendlyErrorMessage(err), 'error');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await deleteMenuItem(deleteTarget.id);
      showToast('Item deleted', `${deleteTarget.name} was removed from the menu.`, 'info');
      setDeleteTarget(null);
      await loadMenu();
    } catch (err) {
      showToast(
        'Delete failed',
        getFriendlyErrorMessage(
          err,
          'Could not delete this item. It may be referenced by existing orders—try disabling it instead.'
        ),
        'error'
      );
    } finally {
      setDeleting(false);
    }
  };

  if (loading) return <PageLoader label="Loading menu inventory..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#29183D] sm:text-3xl">
            Menu Management
          </h1>
          <p className="mt-1 text-sm text-[#4C3766]">
            Add dishes, manage stock quantities, and control whether items are enabled for ordering.
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#6336A5] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#43206F] whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          <span>Add Food Item</span>
        </button>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative max-w-sm flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7B6E94]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search menu items..."
            className="w-full rounded-xl border border-[#B7A0D1] bg-[#C9B7DD] py-2.5 pl-10 pr-4 text-sm focus:border-[#6336A5] focus:outline-none focus:ring-2 focus:ring-[#6336A5]/15"
          />
        </div>
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {MENU_CATEGORIES.map((cat) => (
            <button
              key={cat.value}
              type="button"
              onClick={() => setCategoryFilter(cat.value)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                categoryFilter === cat.value
                  ? 'bg-[#6336A5] text-white'
                  : 'border border-[#B7A0D1] bg-[#C9B7DD] text-[#4C3766] hover:border-[#6336A5]/40'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-4 text-sm text-[#991B1B]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]" />
          <span>{error}</span>
        </div>
      )}

      {filtered.length === 0 ? (
        <EmptyState
          icon={UtensilsCrossed}
          title={items.length === 0 ? 'Your menu is empty' : 'No matching items'}
          description={
            items.length === 0
              ? 'Add your first dish so students can browse and start placing orders.'
              : 'Adjust your search or category filter.'
          }
          action={
            items.length === 0 && (
              <button
                type="button"
                onClick={openAdd}
                className="rounded-xl bg-[#6336A5] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#43206F]"
              >
                Add First Item
              </button>
            )
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((item) => {
            const avail = getItemAvailability(item);
            return (
              <article
                key={item.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-[#B7A0D1] bg-[#C9B7DD]"
              >
                <div className="flex gap-3.5 p-4">
                  <div className="h-20 w-24 shrink-0 overflow-hidden rounded-xl border border-[#B7A0D1] bg-[#E0D5EB]">
                    <FoodImage
                      key={`${item.id}-${item.image_url ?? 'placeholder'}`}
                      src={item.image_url}
                      alt={item.name}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2 text-xs text-[#4C3766]">
                      <span>{CATEGORY_LABELS[item.category] ?? item.category}</span>
                      <span className={`font-semibold ${avail.colorClass}`}>{avail.label}</span>
                    </div>
                    <h2 className="mt-1 truncate text-base font-bold text-[#29183D]">{item.name}</h2>
                    <p className="mt-0.5 font-mono text-sm font-bold text-[#43206F] tabular-nums">
                      {formatCurrency(item.price)}
                    </p>
                  </div>
                </div>

                <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-[#F0EAF7] bg-[#E0D5EB]/60 px-4 py-3">
                  <div className="inline-flex items-center gap-1.5 text-xs">
                    <span className="text-[#4C3766]">Stock:</span>
                    <button
                      type="button"
                      onClick={() => handleQuickStock(item, -1)}
                      disabled={item.stock_quantity <= 0}
                      className="h-7 w-7 rounded-lg border border-[#B7A0D1] bg-[#C9B7DD] font-bold text-[#29183D] hover:bg-[#C9B7DD] disabled:opacity-40"
                      aria-label={`Decrease stock for ${item.name}`}
                    >
                      −
                    </button>
                    <span className="min-w-[26px] text-center font-mono font-bold text-[#29183D] tabular-nums">
                      {item.stock_quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleQuickStock(item, 1)}
                      className="h-7 w-7 rounded-lg border border-[#B7A0D1] bg-[#C9B7DD] font-bold text-[#29183D] hover:bg-[#C9B7DD]"
                      aria-label={`Increase stock for ${item.name}`}
                    >
                      +
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleToggleEnabled(item)}
                      className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                        item.is_enabled
                          ? 'bg-[#DCFCE7] text-[#15803D] hover:bg-[#BBF7D0]'
                          : 'bg-[#EDE9F5] text-[#4C3766] hover:bg-[#E2D9F3]'
                      }`}
                    >
                      {item.is_enabled ? 'Enabled' : 'Disabled'}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      className="rounded-lg border border-[#B7A0D1] bg-[#C9B7DD] p-1.5 text-[#43206F] hover:bg-[#C9B7DD]"
                      aria-label={`Edit ${item.name}`}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(item)}
                      className="rounded-lg border border-[#B7A0D1] bg-[#C9B7DD] p-1.5 text-[#DC2626] hover:bg-[#FEE2E2]"
                      aria-label={`Delete ${item.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {modalSession.open && (
        <MenuItemModal
          key={
            modalSession.item
              ? `edit-${modalSession.item.id}-${modalSession.sessionKey}`
              : `add-${modalSession.sessionKey}`
          }
          editingItem={modalSession.item}
          onClose={closeModal}
          onSaved={loadMenu}
        />
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete ${deleteTarget?.name ?? 'menu item'}?`}
        description="If this item is linked to past orders, Supabase may block deletion to preserve order history—in that case, disable the item instead."
        confirmLabel="Delete Item"
        destructive
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
