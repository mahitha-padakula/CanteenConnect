import { useNavigate } from 'react-router-dom';
import { Minus, Plus, ShoppingBag, Trash2, X, ArrowRight } from 'lucide-react';
import { useCart } from '@/src/contexts/CartContext';
import { useToast } from '@/src/contexts/ToastContext';
import { FoodImage } from '@/src/components/common/FoodImage';
import { formatCurrency } from '@/src/utils/format';

export function CartDrawer() {
  const { items, totalItems, subtotal, isDrawerOpen, closeDrawer, updateQuantity, removeItem, clearCart } =
    useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();

  if (!isDrawerOpen) return null;

  const handleQty = (itemId: number, nextQty: number) => {
    const res = updateQuantity(itemId, nextQty);
    if (!res.ok && res.reason) {
      showToast('Stock limit reached', res.reason, 'error');
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex justify-end" role="dialog" aria-modal="true" aria-label="Shopping cart">
      <button
        type="button"
        className="absolute inset-0 bg-[#29183D]/40 backdrop-blur-[1px]"
        onClick={closeDrawer}
        aria-label="Close cart"
      />

      <aside className="relative flex h-full w-full max-w-md flex-col bg-[#C9B7DD] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#B7A0D1] px-5 py-4">
          <div>
            <h2 className="text-lg font-bold text-[#29183D]">Your Cart</h2>
            <p className="text-xs text-[#4C3766] tabular-nums">
              {totalItems} item{totalItems === 1 ? '' : 's'} selected
            </p>
          </div>
          <button
            type="button"
            onClick={closeDrawer}
            className="rounded-lg p-2 text-[#4C3766] transition-colors hover:bg-[#C9B7DD] hover:text-[#43206F]"
            aria-label="Close cart drawer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#C9B7DD] text-[#6336A5]">
                <ShoppingBag className="h-7 w-7" />
              </div>
              <h3 className="text-base font-semibold text-[#29183D]">Your cart is empty</h3>
              <p className="mt-1.5 max-w-xs text-sm text-[#4C3766]">
                Browse today&apos;s campus menu and add available items to place an immediate or
                advance pre-order.
              </p>
              <button
                type="button"
                onClick={() => {
                  closeDrawer();
                  navigate('/student/menu');
                }}
                className="mt-5 rounded-xl bg-[#6336A5] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#43206F]"
              >
                Browse Menu
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-[#F0EAF7]">
              {items.map(({ item, quantity }) => (
                <li key={item.id} className="flex gap-3.5 py-4 first:pt-0">
                  <div className="h-18 w-18 shrink-0 overflow-hidden rounded-xl border border-[#B7A0D1] bg-[#E0D5EB]">
                    <FoodImage
                      key={`${item.id}-${item.image_url ?? 'placeholder'}`}
                      src={item.image_url}
                      alt={item.name}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="truncate text-sm font-semibold text-[#29183D]">{item.name}</h3>
                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        className="shrink-0 rounded-md p-1 text-[#7B6E94] transition-colors hover:bg-[#FEE2E2] hover:text-[#DC2626]"
                        aria-label={`Remove ${item.name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <p className="mt-0.5 text-xs text-[#4C3766] tabular-nums">
                      {formatCurrency(item.price)} each &middot; {item.stock_quantity} in stock
                    </p>
                    <div className="mt-2.5 flex items-center justify-between gap-2">
                      <div className="inline-flex items-center gap-1 rounded-lg border border-[#B7A0D1] bg-[#E0D5EB] p-0.5">
                        <button
                          type="button"
                          onClick={() => handleQty(item.id, quantity - 1)}
                          className="flex h-7 w-7 items-center justify-center rounded-md text-[#43206F] transition-colors hover:bg-[#C9B7DD]"
                          aria-label={`Decrease ${item.name}`}
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="min-w-[22px] text-center font-mono text-xs font-bold text-[#29183D] tabular-nums">
                          {quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleQty(item.id, quantity + 1)}
                          disabled={quantity >= item.stock_quantity}
                          className="flex h-7 w-7 items-center justify-center rounded-md text-[#43206F] transition-colors hover:bg-[#C9B7DD] disabled:cursor-not-allowed disabled:opacity-40"
                          aria-label={`Increase ${item.name}`}
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <span className="font-mono text-sm font-bold text-[#29183D] tabular-nums">
                        {formatCurrency(Number(item.price) * quantity)}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {items.length > 0 && (
          <div className="border-t border-[#B7A0D1] bg-[#E0D5EB] p-5">
            <div className="flex items-center justify-between text-sm text-[#4C3766]">
              <span>Estimated subtotal</span>
              <span className="font-mono text-lg font-bold text-[#29183D] tabular-nums">
                {formatCurrency(subtotal)}
              </span>
            </div>
            <p className="mt-1 text-xs text-[#7B6E94]">
              Final total and stock are verified by the canteen database when you place your order.
            </p>
            <div className="mt-4 flex gap-2.5">
              <button
                type="button"
                onClick={clearCart}
                className="rounded-xl border border-[#B7A0D1] bg-[#C9B7DD] px-4 py-3 text-sm font-semibold text-[#4C3766] transition-colors hover:bg-[#FEE2E2] hover:text-[#DC2626]"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={() => {
                  closeDrawer();
                  navigate('/student/checkout');
                }}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#6336A5] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#43206F]"
              >
                <span>Proceed to Checkout</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
