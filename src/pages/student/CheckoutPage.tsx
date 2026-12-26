import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarClock,
  Zap,
  Wallet,
  Smartphone,
  AlertCircle,
  Loader2,
  ShoppingBag,
  Minus,
  Plus,
  Trash2,
} from 'lucide-react';
import { useCart } from '@/src/contexts/CartContext';
import { useToast } from '@/src/contexts/ToastContext';
import {
  fetchMenuItems,
  fetchPickupSlots,
  fetchSlotBookingCounts,
  placeOrderRpc,
} from '@/src/services/canteenService';
import type { PaymentMethod, PickupSlot } from '@/src/types/database';
import { EmptyState } from '@/src/components/common/EmptyState';
import { FoodImage } from '@/src/components/common/FoodImage';
import {
  formatCurrency,
  formatDate,
  formatTime,
  getFriendlyErrorMessage,
  isSlotInPast,
  isSlotWindowPast,
} from '@/src/utils/format';

export function CheckoutPage() {
  const {
    items,
    subtotal,
    orderType,
    setOrderType,
    selectedSlot,
    setSelectedSlot,
    updateQuantity,
    removeItem,
    syncWithMenu,
    clearCart,
  } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('upi');
  const [slots, setSlots] = useState<PickupSlot[]>([]);
  const [bookingCounts, setBookingCounts] = useState<Record<number, number>>({});
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [slotError, setSlotError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadSlots = useCallback(async () => {
    setLoadingSlots(true);
    setSlotError(null);
    try {
      const [slotsData, countsData] = await Promise.all([
        fetchPickupSlots(),
        fetchSlotBookingCounts(),
      ]);
      setSlots(slotsData);
      setBookingCounts(countsData);
    } catch (err) {
      setSlotError(getFriendlyErrorMessage(err, 'Unable to load pickup slots.'));
    } finally {
      setLoadingSlots(false);
    }
  }, []);

  useEffect(() => {
    void loadSlots();
  }, [loadSlots]);

  const upcomingSlots = useMemo(() => {
    return slots.filter((slot) => {
      if (!slot.is_available) return false;
      // Do not allow past pickup windows
      if (isSlotWindowPast(slot.slot_date, slot.end_time)) return false;
      if (isSlotInPast(slot.slot_date, slot.start_time)) return false;
      return true;
    });
  }, [slots]);

  const handlePlaceOrder = async () => {
    if (submitting) return;
    setError(null);

    if (items.length === 0) {
      setError('Your cart is empty. Add menu items before placing an order.');
      return;
    }

    if (orderType === 'preorder') {
      if (!selectedSlot) {
        setError('Please choose an available pickup slot for your advance pre-order.');
        return;
      }
      if (!selectedSlot.is_available || isSlotInPast(selectedSlot.slot_date, selectedSlot.start_time)) {
        setError('The selected pickup slot is no longer available. Please pick another slot.');
        return;
      }
      const booked = bookingCounts[selectedSlot.id];
      if (booked !== undefined && booked >= selectedSlot.capacity) {
        setError('The selected pickup slot is full. Please choose a different slot.');
        return;
      }
    }

    setSubmitting(true);
    try {
      // Revalidate live stock before invoking place_order() RPC
      const latestMenu = await fetchMenuItems();
      const warnings = syncWithMenu(latestMenu);
      if (warnings.length > 0) {
        setError(
          `Menu stock changed before submission: ${warnings.join(' ')} Please review your cart and try again.`
        );
        setSubmitting(false);
        return;
      }

      const payloadItems = items.map((entry) => ({
        food_item_id: entry.item.id,
        quantity: entry.quantity,
      }));

      const orderResult = await placeOrderRpc({
        items: payloadItems,
        paymentMethod,
        orderType,
        pickupSlotId: orderType === 'preorder' ? selectedSlot?.id ?? null : null,
      });

      const slotSnapshot = orderType === 'preorder' ? selectedSlot : null;
      clearCart();
      showToast(
        'Order placed',
        `Token #${orderResult.token_number} has been generated.`,
        'success'
      );

      navigate('/student/order-confirmation', {
        replace: true,
        state: {
          orderResult,
          slot: slotSnapshot,
        },
      });
    } catch (err) {
      const msg = getFriendlyErrorMessage(err, 'Could not place your order. Please try again.');
      setError(msg);
      showToast('Order failed', msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="space-y-6">
        <Link
          to="/student/menu"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#6336A5] hover:text-[#43206F]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Menu</span>
        </Link>
        <EmptyState
          icon={ShoppingBag}
          title="Your cart is empty"
          description="Add dishes from the campus menu to proceed to checkout."
          action={
            <Link
              to="/student/menu"
              className="rounded-xl bg-[#6336A5] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#43206F]"
            >
              Browse Menu
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/student/menu"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#6336A5] hover:text-[#43206F]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Menu</span>
        </Link>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#29183D] sm:text-3xl">
          Checkout
        </h1>
        <p className="mt-1 text-sm text-[#4C3766]">
          Choose immediate collection or reserve an advance pickup slot.
        </p>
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

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Order Type, Pickup Slot, Payment */}
        <div className="space-y-6 lg:col-span-7">
          {/* 1. Order Type */}
          <section className="rounded-2xl border border-[#B7A0D1] bg-[#C9B7DD] p-5 sm:p-6">
            <h2 className="text-base font-bold text-[#29183D]">1. Order Type</h2>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => {
                  setOrderType('immediate');
                  setSelectedSlot(null);
                  setError(null);
                }}
                className={`rounded-xl border p-4 text-left transition-all ${
                  orderType === 'immediate'
                    ? 'border-[#6336A5] bg-[#C9B7DD]/60 ring-1 ring-[#6336A5]'
                    : 'border-[#B7A0D1] bg-[#C9B7DD] hover:border-[#6336A5]/40'
                }`}
              >
                <div className="flex items-center gap-2 text-sm font-bold text-[#29183D]">
                  <Zap className="h-4 w-4 text-[#6336A5]" />
                  <span>Immediate Order</span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#4C3766]">
                  For currently available food. Receive your daily token immediately after placing.
                </p>
              </button>

              <button
                type="button"
                onClick={() => {
                  setOrderType('preorder');
                  setError(null);
                }}
                className={`rounded-xl border p-4 text-left transition-all ${
                  orderType === 'preorder'
                    ? 'border-[#6336A5] bg-[#C9B7DD]/60 ring-1 ring-[#6336A5]'
                    : 'border-[#B7A0D1] bg-[#C9B7DD] hover:border-[#6336A5]/40'
                }`}
              >
                <div className="flex items-center gap-2 text-sm font-bold text-[#29183D]">
                  <CalendarClock className="h-4 w-4 text-[#6336A5]" />
                  <span>Advance Pre-order</span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#4C3766]">
                  Pick a future pickup slot so your meal is scheduled around your classes.
                </p>
              </button>
            </div>

            {orderType === 'preorder' && (
              <div className="mt-5 border-t border-[#F0EAF7] pt-5">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-[#29183D]">Select a Pickup Slot</h3>
                  <button
                    type="button"
                    onClick={() => void loadSlots()}
                    className="text-xs font-semibold text-[#6336A5] hover:underline"
                  >
                    Refresh slots
                  </button>
                </div>

                {loadingSlots ? (
                  <p className="flex items-center gap-2 py-4 text-sm text-[#4C3766]">
                    <Loader2 className="h-4 w-4 animate-spin text-[#6336A5]" />
                    <span>Loading available pickup slots...</span>
                  </p>
                ) : slotError ? (
                  <p className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs text-[#991B1B]">
                    {slotError}
                  </p>
                ) : upcomingSlots.length === 0 ? (
                  <div className="rounded-xl border border-[#B7A0D1] bg-[#E0D5EB] p-4 text-sm text-[#4C3766]">
                    No upcoming pickup slots are open right now. Please select Immediate Order or
                    check back once staff publish new slots.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {upcomingSlots.map((slot) => {
                      const booked = bookingCounts[slot.id];
                      const isFull = booked !== undefined && booked >= slot.capacity;
                      const isSelected = selectedSlot?.id === slot.id;
                      const remaining =
                        booked !== undefined ? Math.max(0, slot.capacity - booked) : null;

                      return (
                        <button
                          key={slot.id}
                          type="button"
                          disabled={isFull}
                          onClick={() => setSelectedSlot(slot)}
                          className={`rounded-xl border p-3.5 text-left transition-all disabled:cursor-not-allowed disabled:opacity-55 ${
                            isSelected
                              ? 'border-[#6336A5] bg-[#C9B7DD]/60 ring-1 ring-[#6336A5]'
                              : 'border-[#B7A0D1] bg-[#C9B7DD] hover:border-[#6336A5]/40'
                          }`}
                        >
                          <p className="text-xs font-medium text-[#4C3766]">
                            {formatDate(slot.slot_date)}
                          </p>
                          <p className="mt-0.5 font-mono text-sm font-bold text-[#29183D] tabular-nums">
                            {formatTime(slot.start_time)} – {formatTime(slot.end_time)}
                          </p>
                          <p
                            className={`mt-1 text-xs font-medium tabular-nums ${
                              isFull ? 'text-[#DC2626]' : 'text-[#15803D]'
                            }`}
                          >
                            {isFull
                              ? 'Slot full'
                              : remaining !== null
                              ? `${remaining} of ${slot.capacity} spots left`
                              : `Capacity: ${slot.capacity} orders`}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </section>

          {/* 2. Payment Method */}
          <section className="rounded-2xl border border-[#B7A0D1] bg-[#C9B7DD] p-5 sm:p-6">
            <h2 className="text-base font-bold text-[#29183D]">2. Payment Method</h2>
            <p className="mt-1 text-xs leading-relaxed text-[#4C3766]">
              Prototype notice: no online payment gateway is connected and no transaction is charged
              here. Payment is recorded as pending and settled according to the canteen&apos;s
              collection process.
            </p>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setPaymentMethod('upi')}
                className={`rounded-xl border p-4 text-left transition-all ${
                  paymentMethod === 'upi'
                    ? 'border-[#6336A5] bg-[#C9B7DD]/60 ring-1 ring-[#6336A5]'
                    : 'border-[#B7A0D1] bg-[#C9B7DD] hover:border-[#6336A5]/40'
                }`}
              >
                <div className="flex items-center gap-2 text-sm font-bold text-[#29183D]">
                  <Smartphone className="h-4 w-4 text-[#6336A5]" />
                  <span>UPI</span>
                </div>
                <p className="mt-1 text-xs text-[#4C3766]">
                  Record payment via UPI at the canteen counter during collection.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod('cash')}
                className={`rounded-xl border p-4 text-left transition-all ${
                  paymentMethod === 'cash'
                    ? 'border-[#6336A5] bg-[#C9B7DD]/60 ring-1 ring-[#6336A5]'
                    : 'border-[#B7A0D1] bg-[#C9B7DD] hover:border-[#6336A5]/40'
                }`}
              >
                <div className="flex items-center gap-2 text-sm font-bold text-[#29183D]">
                  <Wallet className="h-4 w-4 text-[#6336A5]" />
                  <span>Cash at Collection</span>
                </div>
                <p className="mt-1 text-xs text-[#4C3766]">
                  Pay cash when picking up your food using your order token.
                </p>
              </button>
            </div>
          </section>
        </div>

        {/* Right: Order Summary */}
        <aside className="lg:col-span-5">
          <div className="sticky top-20 rounded-2xl border border-[#B7A0D1] bg-[#C9B7DD] p-5 sm:p-6">
            <h2 className="text-base font-bold text-[#29183D]">Order Summary</h2>
            <ul className="mt-4 divide-y divide-[#F0EAF7]">
              {items.map(({ item, quantity }) => (
                <li key={item.id} className="flex items-center gap-3 py-3 first:pt-0">
                  <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-[#B7A0D1]">
                    <FoodImage
                      key={`${item.id}-${item.image_url ?? 'placeholder'}`}
                      src={item.image_url}
                      alt={item.name}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-[#29183D]">{item.name}</p>
                    <p className="text-xs text-[#4C3766] tabular-nums">
                      {formatCurrency(item.price)} each
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.id, quantity - 1)}
                      className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#B7A0D1] text-[#43206F] hover:bg-[#C9B7DD]"
                      aria-label={`Decrease ${item.name}`}
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="min-w-[20px] text-center font-mono text-xs font-bold tabular-nums">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const res = updateQuantity(item.id, quantity + 1);
                        if (!res.ok && res.reason) {
                          showToast('Stock limit', res.reason, 'error');
                        }
                      }}
                      disabled={quantity >= item.stock_quantity}
                      className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#B7A0D1] text-[#43206F] hover:bg-[#C9B7DD] disabled:opacity-40"
                      aria-label={`Increase ${item.name}`}
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      className="ml-1 rounded-lg p-1.5 text-[#7B6E94] hover:bg-[#FEE2E2] hover:text-[#DC2626]"
                      aria-label={`Remove ${item.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>

            <div className="mt-4 space-y-2 border-t border-[#B7A0D1] pt-4 text-sm">
              <div className="flex justify-between text-[#4C3766]">
                <span>Order type</span>
                <span className="font-medium text-[#29183D]">
                  {orderType === 'preorder' ? 'Advance Pre-order' : 'Immediate Order'}
                </span>
              </div>
              {orderType === 'preorder' && selectedSlot && (
                <div className="flex justify-between text-[#4C3766]">
                  <span>Pickup window</span>
                  <span className="text-right font-mono text-xs font-medium text-[#29183D] tabular-nums">
                    {formatDate(selectedSlot.slot_date)}, {formatTime(selectedSlot.start_time)}–
                    {formatTime(selectedSlot.end_time)}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-[#4C3766]">
                <span>Payment</span>
                <span className="font-medium text-[#29183D]">
                  {paymentMethod === 'upi' ? 'UPI (Counter)' : 'Cash at Collection'}
                </span>
              </div>
              <div className="flex items-baseline justify-between border-t border-[#F0EAF7] pt-3">
                <span className="font-bold text-[#29183D]">Estimated Total</span>
                <span className="font-mono text-xl font-bold text-[#43206F] tabular-nums">
                  {formatCurrency(subtotal)}
                </span>
              </div>
              <p className="text-[11px] leading-relaxed text-[#7B6E94]">
                Final prices and stock are validated on the server via{' '}
                <code className="font-mono">place_order()</code>.
              </p>
            </div>

            <button
              type="button"
              onClick={handlePlaceOrder}
              disabled={submitting || (orderType === 'preorder' && !selectedSlot)}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#6336A5] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#43206F] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Placing Order...</span>
                </>
              ) : (
                <span>Place Order</span>
              )}
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
