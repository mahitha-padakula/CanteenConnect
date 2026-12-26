import { useEffect, useRef, useState, type FormEvent } from 'react';
import { X, Loader2, Upload, AlertCircle, Trash2 } from 'lucide-react';
import {
  createMenuItem,
  tryUploadMenuImage,
  updateMenuItem,
} from '@/src/services/canteenService';
import { useToast } from '@/src/contexts/ToastContext';
import type { MenuCategory, MenuItem } from '@/src/types/database';
import { FoodImage } from '@/src/components/common/FoodImage';
import { getFriendlyErrorMessage, isSafeUrl } from '@/src/utils/format';

interface MenuItemModalProps {
  editingItem: MenuItem | null;
  onClose: () => void;
  onSaved: () => Promise<void> | void;
}

/**
 * Isolated Add / Edit form modal.
 * Always mount with a unique React `key` per food item (or add session) so image selection,
 * preview object URLs, and async upload state are strictly scoped to one food item and can
 * never leak into another item.
 */
export function MenuItemModal({ editingItem, onClose, onSaved }: MenuItemModalProps) {
  const { showToast } = useToast();

  // Keep track of the specific DB record we are saving to (prevents duplicate inserts on upload retry)
  const targetItemRef = useRef<MenuItem | null>(editingItem);
  const isMountedRef = useRef(true);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [name, setName] = useState(editingItem?.name ?? '');
  const [description, setDescription] = useState(editingItem?.description ?? '');
  const [price, setPrice] = useState(editingItem ? String(editingItem.price) : '');
  const [category, setCategory] = useState<MenuCategory>(editingItem?.category ?? 'snacks');
  const [stockQuantity, setStockQuantity] = useState(
    editingItem ? String(editingItem.stock_quantity) : '20'
  );
  const [isEnabled, setIsEnabled] = useState(editingItem ? editingItem.is_enabled : true);

  // Per-item image state
  const [imageUrl, setImageUrl] = useState(editingItem?.image_url ?? '');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewObjectUrl, setPreviewObjectUrl] = useState<string | null>(null);

  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // Create and revoke local object URL preview strictly for this item's selected file
  useEffect(() => {
    if (!selectedFile) {
      setPreviewObjectUrl(null);
      return;
    }
    const objectUrl = URL.createObjectURL(selectedFile);
    setPreviewObjectUrl(objectUrl);
    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [selectedFile]);

  const handleFileChange = (file: File | null) => {
    // Reset input value so selecting the same file again still triggers onChange
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    if (!file) return;

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!allowedTypes.includes(file.type)) {
      setFormError('Please select a JPEG, PNG, WebP, or GIF image.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setFormError('Image size must be 5 MB or smaller.');
      return;
    }

    setFormError(null);
    setSelectedFile(file);
  };

  const handleRemoveImage = () => {
    setSelectedFile(null);
    setImageUrl('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleUrlInputChange = (nextUrl: string) => {
    // Typing a direct URL clears any pending gallery upload for this item
    if (selectedFile) {
      setSelectedFile(null);
    }
    setImageUrl(nextUrl);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setFormError(null);
    setUploadStatus(null);

    const trimmedName = name.trim();
    const parsedPrice = Number(price);
    const parsedStock = Number(stockQuantity);
    const trimmedUrl = imageUrl.trim();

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
    if (!selectedFile && trimmedUrl && !isSafeUrl(trimmedUrl)) {
      setFormError('Image URL must start with http:// or https://.');
      return;
    }

    setSaving(true);
    try {
      const basePayload = {
        name: trimmedName,
        description: description.trim() || null,
        price: parsedPrice,
        category,
        stock_quantity: parsedStock,
        is_enabled: isEnabled,
      };

      let savedRecord = targetItemRef.current;
      const wasExisting = Boolean(savedRecord);

      if (!savedRecord) {
        // Step 1: Insert the new menu item first (with its own image_url or null if uploading a file)
        // so we have the exact database ID before uploading its unique image file.
        setUploadStatus(selectedFile ? 'Creating menu item...' : 'Saving menu item...');
        savedRecord = await createMenuItem({
          ...basePayload,
          image_url: selectedFile ? null : trimmedUrl || null,
        });
        targetItemRef.current = savedRecord;
      }

      if (selectedFile) {
        // Step 2: Upload this item's selected gallery image as a separate unique file tied to savedRecord.id
        if (isMountedRef.current) setUploadStatus('Uploading image...');
        const uploadedUrl = await tryUploadMenuImage(selectedFile, savedRecord.id);

        // Step 3: Save the unique uploaded URL specifically on this item's database ID
        if (isMountedRef.current) setUploadStatus('Saving image to item...');
        await updateMenuItem(savedRecord.id, {
          ...basePayload,
          image_url: uploadedUrl,
        });

        if (isMountedRef.current) {
          setImageUrl(uploadedUrl);
          setSelectedFile(null);
        }
      } else if (wasExisting) {
        // Update this exact item's own fields and image_url (or null if cleared)
        await updateMenuItem(savedRecord.id, {
          ...basePayload,
          image_url: trimmedUrl || null,
        });
      }

      if (!isMountedRef.current) return;

      showToast(
        editingItem ? 'Item updated' : 'Item added',
        `${trimmedName} has been saved with its own image setting.`,
        'success'
      );
      await onSaved();
      onClose();
    } catch (err) {
      if (!isMountedRef.current) return;
      // Refresh list if the row was inserted before image upload failed so UI stays accurate
      if (!editingItem && targetItemRef.current) {
        await onSaved();
        setFormError(
          `Item "${trimmedName}" was created (ID #${targetItemRef.current.id}), but its image could not be uploaded: ${getFriendlyErrorMessage(
            err
          )} You can retry uploading or paste a direct URL and click Save Changes.`
        );
      } else {
        setFormError(getFriendlyErrorMessage(err, 'Unable to save menu item.'));
      }
    } finally {
      if (isMountedRef.current) {
        setSaving(false);
        setUploadStatus(null);
      }
    }
  };

  const isEditingExisting = Boolean(editingItem || targetItemRef.current);
  const displayPreviewSrc = previewObjectUrl || imageUrl.trim() || null;
  const hasAnyImage = Boolean(selectedFile || imageUrl.trim());

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-[#29183D]/40 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="menu-item-modal-title"
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#B7A0D1] bg-[#C9B7DD] p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-[#F0EAF7] pb-4">
          <h2 id="menu-item-modal-title" className="text-lg font-bold text-[#29183D]">
            {isEditingExisting ? 'Edit Menu Item' : 'Add Menu Item'}
          </h2>
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#4C3766] hover:bg-[#C9B7DD] disabled:opacity-50"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {formError && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2 rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs leading-relaxed text-[#991B1B]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]" />
            <span>{formError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {/* Isolated per-item image preview & selector */}
          <div className="rounded-xl border border-[#B7A0D1] bg-[#E0D5EB] p-3.5">
            <div className="flex flex-col gap-3.5 sm:flex-row sm:items-center">
              <div className="h-24 w-32 shrink-0 overflow-hidden rounded-xl border border-[#B7A0D1] bg-[#C9B7DD]">
                {previewObjectUrl ? (
                  <img
                    src={previewObjectUrl}
                    alt={name.trim() || 'Selected food preview'}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <FoodImage
                    src={displayPreviewSrc}
                    alt={name.trim() || 'Menu item preview'}
                    className="h-full w-full object-cover"
                  />
                )}
              </div>

              <div className="min-w-0 flex-1 space-y-2">
                <div>
                  <p className="text-xs font-semibold text-[#29183D]">
                    {selectedFile
                      ? `New image selected: ${selectedFile.name}`
                      : imageUrl.trim()
                      ? 'Current item image'
                      : 'No image set (default placeholder)'}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#7B6E94]">
                    {selectedFile
                      ? 'Will upload as a unique file for this item when you save.'
                      : 'JPEG, PNG, WebP, or GIF up to 5 MB.'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#B7A0D1] bg-[#C9B7DD] px-3 py-1.5 text-xs font-semibold text-[#43206F] transition-colors hover:bg-[#C9B7DD] whitespace-nowrap">
                    <Upload className="h-3.5 w-3.5" />
                    <span>{hasAnyImage ? 'Change Image' : 'Select Image'}</span>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      className="hidden"
                      disabled={saving}
                      onChange={(e) => handleFileChange(e.target.files?.[0] ?? null)}
                    />
                  </label>

                  {hasAnyImage && (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={handleRemoveImage}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#FECACA] bg-[#C9B7DD] px-2.5 py-1.5 text-xs font-semibold text-[#DC2626] transition-colors hover:bg-[#FEE2E2] disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Remove</span>
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-3">
              <label htmlFor="item-img-url" className="mb-1 block text-xs font-medium text-[#4C3766]">
                Or paste a direct image URL
              </label>
              <input
                id="item-img-url"
                type="url"
                value={imageUrl}
                onChange={(e) => handleUrlInputChange(e.target.value)}
                placeholder="https://example.com/food.jpg"
                disabled={saving}
                className="w-full rounded-xl border border-[#B7A0D1] bg-[#C9B7DD] px-3.5 py-2 text-xs text-[#29183D] focus:border-[#6336A5] focus:outline-none focus:ring-2 focus:ring-[#6336A5]/15"
              />
            </div>
          </div>

          <div>
            <label htmlFor="item-name" className="mb-1 block text-sm font-medium text-[#29183D]">
              Food name
            </label>
            <input
              id="item-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Masala Dosa"
              className="w-full rounded-xl border border-[#B7A0D1] px-3.5 py-2.5 text-sm focus:border-[#6336A5] focus:outline-none focus:ring-2 focus:ring-[#6336A5]/15"
            />
          </div>

          <div>
            <label htmlFor="item-desc" className="mb-1 block text-sm font-medium text-[#29183D]">
              Description
            </label>
            <textarea
              id="item-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Crispy rice crepe served with coconut chutney and sambar."
              className="w-full rounded-xl border border-[#B7A0D1] px-3.5 py-2 text-sm focus:border-[#6336A5] focus:outline-none focus:ring-2 focus:ring-[#6336A5]/15"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="item-price" className="mb-1 block text-sm font-medium text-[#29183D]">
                Price (₹)
              </label>
              <input
                id="item-price"
                type="number"
                min="0"
                step="0.01"
                required
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full rounded-xl border border-[#B7A0D1] px-3.5 py-2.5 font-mono text-sm tabular-nums focus:border-[#6336A5] focus:outline-none focus:ring-2 focus:ring-[#6336A5]/15"
              />
            </div>
            <div>
              <label htmlFor="item-stock" className="mb-1 block text-sm font-medium text-[#29183D]">
                Stock qty
              </label>
              <input
                id="item-stock"
                type="number"
                min="0"
                step="1"
                required
                value={stockQuantity}
                onChange={(e) => setStockQuantity(e.target.value)}
                className="w-full rounded-xl border border-[#B7A0D1] px-3.5 py-2.5 font-mono text-sm tabular-nums focus:border-[#6336A5] focus:outline-none focus:ring-2 focus:ring-[#6336A5]/15"
              />
            </div>
            <div>
              <label htmlFor="item-cat" className="mb-1 block text-sm font-medium text-[#29183D]">
                Category
              </label>
              <select
                id="item-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as MenuCategory)}
                className="w-full rounded-xl border border-[#B7A0D1] bg-[#C9B7DD] px-3 py-2.5 text-sm focus:border-[#6336A5] focus:outline-none focus:ring-2 focus:ring-[#6336A5]/15"
              >
                <option value="breakfast">Breakfast</option>
                <option value="lunch">Lunch</option>
                <option value="snacks">Snacks</option>
                <option value="beverages">Beverages</option>
                <option value="other">Other</option>
              </select>
            </div>
          </div>

          <label className="flex items-center gap-2.5 rounded-xl border border-[#B7A0D1] bg-[#E0D5EB] p-3 text-sm font-medium text-[#29183D]">
            <input
              type="checkbox"
              checked={isEnabled}
              onChange={(e) => setIsEnabled(e.target.checked)}
              className="h-4 w-4 rounded accent-[#6336A5]"
            />
            <span>Enable item for student ordering (when stock &gt; 0)</span>
          </label>

          <div className="flex flex-col-reverse gap-2.5 border-t border-[#F0EAF7] pt-4 sm:flex-row sm:justify-end">
            <button
              type="button"
              disabled={saving}
              onClick={onClose}
              className="rounded-xl border border-[#B7A0D1] bg-[#C9B7DD] px-4 py-2.5 text-sm font-semibold text-[#29183D] hover:bg-[#E0D5EB] disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#6336A5] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#43206F] disabled:opacity-60"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>
                {saving
                  ? uploadStatus || 'Saving...'
                  : isEditingExisting
                  ? 'Save Changes'
                  : 'Add Item'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
