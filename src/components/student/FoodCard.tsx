import { Minus, Plus, ShoppingBag } from 'lucide-react';
import { FoodImage } from '@/src/components/common/FoodImage';
import type { MenuItem } from '@/src/types/database';
import { CATEGORY_LABELS, formatCurrency, getItemAvailability, isItemOrderable } from '@/src/utils/format';

interface FoodCardProps {
  item: MenuItem;
  cartQuantity: number;
  onAdd: (item: MenuItem) => void;
  onUpdateQty: (itemId: number, qty: number) => void;
}

export function FoodCard({ item, cartQuantity, onAdd, onUpdateQty }: FoodCardProps) {
  const orderable = isItemOrderable(item);
  const availability = getItemAvailability(item);
  const atStockLimit = cartQuantity >= item.stock_quantity;

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-[#B7A0D1] bg-[#C9B7DD] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md hover:shadow-[#43206F]/6">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#C9B7DD]/40">
        <FoodImage
          key={`${item.id}-${item.image_url ?? 'placeholder'}`}
          src={item.image_url}
          alt={item.name}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        {!orderable && (
          <div className="absolute inset-0 flex items-end bg-gradient-to-t from-[#29183D]/70 via-[#29183D]/20 to-transparent p-3">
            <span className="text-xs font-semibold text-white">{availability.label}</span>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2 text-xs text-[#4C3766]">
          <span>{CATEGORY_LABELS[item.category] ?? item.category}</span>
          <span className={`font-semibold ${availability.colorClass}`}>
            {orderable
              ? item.stock_quantity <= 5
                ? `Only ${item.stock_quantity} left`
                : 'Available'
              : availability.label}
          </span>
        </div>

        <h3 className="mt-1.5 text-base font-bold leading-snug text-[#29183D]">{item.name}</h3>

        <p className="mt-1 line-clamp-2 flex-1 text-sm leading-relaxed text-[#4C3766]">
          {item.description || 'Prepared fresh at the campus canteen.'}
        </p>

        <div className="mt-4 flex items-center justify-between gap-3 border-t border-[#F0EAF7] pt-3.5">
          <span className="font-mono text-base font-bold text-[#29183D] tabular-nums">
            {formatCurrency(item.price)}
          </span>

          {cartQuantity > 0 && orderable ? (
            <div className="inline-flex items-center gap-1 rounded-xl bg-[#C9B7DD] p-1">
              <button
                type="button"
                onClick={() => onUpdateQty(item.id, cartQuantity - 1)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-[#43206F] transition-colors hover:bg-[#E0D5EB]"
                aria-label={`Decrease quantity of ${item.name}`}
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="min-w-[24px] text-center font-mono text-sm font-bold text-[#43206F] tabular-nums">
                {cartQuantity}
              </span>
              <button
                type="button"
                onClick={() => onUpdateQty(item.id, cartQuantity + 1)}
                disabled={atStockLimit}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-[#43206F] transition-colors hover:bg-[#E0D5EB] disabled:cursor-not-allowed disabled:opacity-40"
                aria-label={`Increase quantity of ${item.name}`}
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onAdd(item)}
              disabled={!orderable}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#6336A5] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#43206F] disabled:cursor-not-allowed disabled:bg-[#EDE9F5] disabled:text-[#7B6E94] whitespace-nowrap shrink-0"
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              <span>{orderable ? 'Add to Cart' : availability.label}</span>
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
