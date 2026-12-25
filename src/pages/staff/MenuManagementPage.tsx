import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  Search,
  UtensilsCrossed,
  X,
  Loader2,
  Upload,
  AlertCircle,
} from 'lucide-react';
import { supabase } from '@/src/lib/supabase';
import {
  createMenuItem,
  deleteMenuItem,
  fetchMenuItems,
  tryUploadMenuImage,
  updateMenuItem,
} from '@/src/services/canteenService';
import { useToast } from '@/src/contexts/ToastContext';
import type { MenuCategory, MenuItem } from '@/src/types/database';
import { FoodImage } from '@/src/components/common/FoodImage';
import { ConfirmDialog } from '@/src/components/common/ConfirmDialog';
import { PageLoader } from '@/src/components/common/LoadingState';
import { EmptyState } from '@/src/components/common/EmptyState';
import {
  CATEGORY_LABELS,
  MENU_CATEGORIES,
  formatCurrency,
  getFriendlyErrorMessage,
  getItemAvailability,
  isSafeUrl,
} from '@/src/utils/format';

interface FormState {
  name: string;
  description: string;
  price: string;
  category: MenuCategory;
  image_url: string;
  stock_quantity: string;
  is_enabled: boolean;
}

const EMPTY_FORM: FormState = {
  name: '',
  description: '',
  price: '',
  category: 'snacks',
  image_url: '',
  stock_quantity: '20',
  is_enabled: true,
};

export function MenuManagementPage() {
  const { showToast } = useToast();
  const [items, setItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | MenuCategory>('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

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
    setEditingItem(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (item: MenuItem) => {
    setEditingItem(item);
    setForm({
      name: item.name,
      description: item.description ?? '',
      price: String(item.price),
      category: item.category,
      image_url: item.image_url ?? '',
      stock_quantity: String(item.stock_quantity),
      is_enabled: item.is_enabled,
    });
    setFormError(null);
    setModalOpen(true);
  };

  const handleImageUpload = async (file: File | null) => {
    if (!file) return;
    setUploadingImage(true);
    setFormError(null);
    try {
      const publicUrl = await tryUploadMenuImage(file);
      setForm((prev) => ({ ...prev, image_url: publicUrl }));
      showToast('Image uploaded', 'Menu image URL populated from Supabase Storage.', 'success');
    } catch (err) {
      setFormError(getFriendlyErrorMessage(err));
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setFormError(null);

    const trimmedName = form.name.trim();
    const parsedPrice = Number(form.price);
    const parsedStock = Number(form.stock_quantity);

    if (!trimmedName) {
      setFormError('Food name is required.');
      return;
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      setFormError('Price must be a valid non-negative number.');
      return;
    }
    if (!Number.isInteger(parsedStock) || parsedStock < 0) {
      setFormError('Stock quantity must be a whole number of 0 or more.');
      return;
    }
    if (form.image_url.trim() && !isSafeUrl(form.image_url.trim())) {
      setFormError('Image URL must start with http:// or https://.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: trimmedName,
        description: form.description.trim() || null,
        price: parsedPrice,
        category: form.category,
        image_url: form.image_url.trim() || null,
        stock_quantity: parsedStock,
        is_enabled: form.is_enabled,
      };

      if (editingItem) {
        await updateMenuItem(editingItem.id, payload);
        showToast('Item updated', `${trimmedName} has been updated.`, 'success');
      } else {
        await createMenuItem(payload);
        showToast('Item added', `${trimmedName} is now on the menu.`, 'success');
      }
      setModalOpen(false);
      await loadMenu();
    } catch (err) {
      setFormError(getFriendlyErrorMessage(err, 'Unable to save menu item.'));
    } finally {
      setSaving(false);
    }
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
          <h1 className="text-2xl font-bold tracking-tight text-[#1F1635] sm:text-3xl">
            Menu Management
          </h1>
          <p className="mt-1 text-sm text-[#5B4E73]">
            Add dishes, manage stock quantities, and control whether items are enabled for ordering.
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#6D28D9] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#4C1D95] whitespace-nowrap shrink-0"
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
            className="w-full rounded-xl border border-[#E8E1F2] bg-white py-2.5 pl-10 pr-4 text-sm focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/15"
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
                  ? 'bg-[#6D28D9] text-white'
                  : 'border border-[#E8E1F2] bg-white text-[#5B4E73] hover:border-[#6D28D9]/40'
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
                className="rounded-xl bg-[#6D28D9] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#4C1D95]"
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
                className="flex flex-col overflow-hidden rounded-2xl border border-[#E8E1F2] bg-white"
              >
                <div className="flex gap-3.5 p-4">
                  <div className="h-20 w-24 shrink-0 overflow-hidden rounded-xl border border-[#E8E1F2] bg-[#FAF8FD]">
                    <FoodImage src={item.image_url} alt={item.name} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2 text-xs text-[#5B4E73]">
                      <span>{CATEGORY_LABELS[item.category] ?? item.category}</span>
                      <span className={`font-semibold ${avail.colorClass}`}>{avail.label}</span>
                    </div>
                    <h2 className="mt-1 truncate text-base font-bold text-[#1F1635]">{item.name}</h2>
                    <p className="mt-0.5 font-mono text-sm font-bold text-[#4C1D95] tabular-nums">
                      {formatCurrency(item.price)}
                    </p>
                  </div>
                </div>

                <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-[#F0EAF7] bg-[#FAF8FD]/60 px-4 py-3">
                  <div className="inline-flex items-center gap-1.5 text-xs">
                    <span className="text-[#5B4E73]">Stock:</span>
                    <button
                      type="button"
                      onClick={() => handleQuickStock(item, -1)}
                      disabled={item.stock_quantity <= 0}
                      className="h-7 w-7 rounded-lg border border-[#E8E1F2] bg-white font-bold text-[#1F1635] hover:bg-[#F3E8FF] disabled:opacity-40"
                      aria-label={`Decrease stock for ${item.name}`}
                    >
                      −
                    </button>
                    <span className="min-w-[26px] text-center font-mono font-bold text-[#1F1635] tabular-nums">
                      {item.stock_quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleQuickStock(item, 1)}
                      className="h-7 w-7 rounded-lg border border-[#E8E1F2] bg-white font-bold text-[#1F1635] hover:bg-[#F3E8FF]"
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
                          : 'bg-[#EDE9F5] text-[#5B4E73] hover:bg-[#E2D9F3]'
                      }`}
                    >
                      {item.is_enabled ? 'Enabled' : 'Disabled'}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      className="rounded-lg border border-[#E8E1F2] bg-white p-1.5 text-[#4C1D95] hover:bg-[#F3E8FF]"
                      aria-label={`Edit ${item.name}`}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(item)}
                      className="rounded-lg border border-[#E8E1F2] bg-white p-1.5 text-[#DC2626] hover:bg-[#FEE2E2]"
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

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-[#1F1635]/40 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#E8E1F2] bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#F0EAF7] pb-4">
              <h2 className="text-lg font-bold text-[#1F1635]">
                {editingItem ? 'Edit Menu Item' : 'Add Menu Item'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-[#5B4E73] hover:bg-[#F3E8FF]"
                aria-label="Close modal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {formError && (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs text-[#991B1B]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <div>
                <label htmlFor="item-name" className="mb-1 block text-sm font-medium text-[#1F1635]">
                  Food name
                </label>
                <input
                  id="item-name"
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="Masala Dosa"
                  className="w-full rounded-xl border border-[#E8E1F2] px-3.5 py-2.5 text-sm focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/15"
                />
              </div>

              <div>
                <label htmlFor="item-desc" className="mb-1 block text-sm font-medium text-[#1F1635]">
                  Description
                </label>
                <textarea
                  id="item-desc"
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                  placeholder="Crispy rice crepe served with coconut chutney and sambar."
                  className="w-full rounded-xl border border-[#E8E1F2] px-3.5 py-2 text-sm focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/15"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="item-price" className="mb-1 block text-sm font-medium text-[#1F1635]">
                    Price (₹)
                  </label>
                  <input
                    id="item-price"
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={form.price}
                    onChange={(e) => setForm((p) => ({ ...p, price: e.target.value }))}
                    className="w-full rounded-xl border border-[#E8E1F2] px-3.5 py-2.5 font-mono text-sm tabular-nums focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/15"
                  />
                </div>
                <div>
                  <label htmlFor="item-stock" className="mb-1 block text-sm font-medium text-[#1F1635]">
                    Stock qty
                  </label>
                  <input
                    id="item-stock"
                    type="number"
                    min="0"
                    step="1"
                    required
                    value={form.stock_quantity}
                    onChange={(e) => setForm((p) => ({ ...p, stock_quantity: e.target.value }))}
                    className="w-full rounded-xl border border-[#E8E1F2] px-3.5 py-2.5 font-mono text-sm tabular-nums focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/15"
                  />
                </div>
                <div>
                  <label htmlFor="item-cat" className="mb-1 block text-sm font-medium text-[#1F1635]">
                    Category
                  </label>
                  <select
                    id="item-cat"
                    value={form.category}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, category: e.target.value as MenuCategory }))
                    }
                    className="w-full rounded-xl border border-[#E8E1F2] bg-white px-3 py-2.5 text-sm focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/15"
                  >
                    <option value="breakfast">Breakfast</option>
                    <option value="lunch">Lunch</option>
                    <option value="snacks">Snacks</option>
                    <option value="beverages">Beverages</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="item-img" className="mb-1 block text-sm font-medium text-[#1F1635]">
                  Image URL
                </label>
                <div className="flex gap-2">
                  <input
                    id="item-img"
                    type="url"
                    value={form.image_url}
                    onChange={(e) => setForm((p) => ({ ...p, image_url: e.target.value }))}
                    placeholder="https://example.com/food.jpg"
                    className="flex-1 rounded-xl border border-[#E8E1F2] px-3.5 py-2.5 text-sm focus:border-[#6D28D9] focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/15"
                  />
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#E8E1F2] bg-[#FAF8FD] px-3 py-2 text-xs font-semibold text-[#4C1D95] hover:bg-[#F3E8FF] whitespace-nowrap">
                    {uploadingImage ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Upload className="h-4 w-4" />
                    )}
                    <span>Upload</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      className="hidden"
                      disabled={uploadingImage}
                      onChange={(e) => void handleImageUpload(e.target.files?.[0] ?? null)}
                    />
                  </label>
                </div>
                <p className="mt-1 text-[11px] text-[#7B6E94]">
                  Paste a direct URL, or upload if your Supabase project has a{' '}
                  <code className="font-mono">menu-images</code> Storage bucket configured.
                </p>
              </div>

              <label className="flex items-center gap-2.5 rounded-xl border border-[#E8E1F2] bg-[#FAF8FD] p-3 text-sm font-medium text-[#1F1635]">
                <input
                  type="checkbox"
                  checked={form.is_enabled}
                  onChange={(e) => setForm((p) => ({ ...p, is_enabled: e.target.checked }))}
                  className="h-4 w-4 rounded accent-[#6D28D9]"
                />
                <span>Enable item for student ordering (when stock &gt; 0)</span>
              </label>

              <div className="flex flex-col-reverse gap-2.5 border-t border-[#F0EAF7] pt-4 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-[#E8E1F2] bg-white px-4 py-2.5 text-sm font-semibold text-[#1F1635] hover:bg-[#FAF8FD]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#6D28D9] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#4C1D95] disabled:opacity-60"
                >
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>{editingItem ? 'Save Changes' : 'Add Item'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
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
