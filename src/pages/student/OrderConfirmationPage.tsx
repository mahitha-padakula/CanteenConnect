import { Link, useLocation } from 'react-router-dom';
import { CheckCircle2, ArrowRight, ClipboardList } from 'lucide-react';
import type { PickupSlot, PlaceOrderResult } from '@/src/types/database';
import { EmptyState } from '@/src/components/common/EmptyState';
import {
  PAYMENT_METHOD_LABELS,
  formatCurrency,
  formatDate,
  formatDateTime,
  formatTime,
  formatToken,
} from '@/src/utils/format';

interface ConfirmationState {
  orderResult?: PlaceOrderResult;
  slot?: PickupSlot | null;
}

export function OrderConfirmationPage() {
  const location = useLocation();
  const state = (location.state as ConfirmationState | null) ?? null;
  const order = state?.orderResult;
  const slot = state?.slot;

  if (!order) {
    return (
      <EmptyState
        icon={ClipboardList}
        title="No recent order confirmation"
        description="View your recent orders and active tokens inside My Orders."
        action={
          <Link
            to="/student/orders"
            className="rounded-xl bg-[#6336A5] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#43206F]"
          >
            Go to My Orders
          </Link>
        }
      />
    );
  }

  return (
    <div className="mx-auto max-w-xl">
      <div className="overflow-hidden rounded-2xl border border-[#B7A0D1] bg-[#C9B7DD] shadow-sm">
        <div className="bg-[#43206F] px-6 py-8 text-center text-white">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-white/15">
            <CheckCircle2 className="h-7 w-7 text-white" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Order Placed Successfully</h1>
          <p className="mt-1 text-sm text-[#F3ECFA]">
            Keep this token ready when collecting your order from the counter.
          </p>

          <div className="mx-auto mt-6 inline-flex flex-col items-center rounded-2xl bg-[#C9B7DD] px-10 py-4 text-[#43206F]">
            <span className="text-xs font-semibold text-[#4C3766]">Your Token Number</span>
            <span className="mt-0.5 font-mono text-4xl font-bold tracking-tight tabular-nums">
              {formatToken(order.token_number)}
            </span>
          </div>
        </div>

        <div className="space-y-4 p-6">
          <dl className="divide-y divide-[#F0EAF7] text-sm">
            <div className="flex justify-between gap-4 py-2.5">
              <dt className="text-[#4C3766]">Order ID</dt>
              <dd className="truncate font-mono text-xs font-medium text-[#29183D]">{order.order_id}</dd>
            </div>
            <div className="flex justify-between gap-4 py-2.5">
              <dt className="text-[#4C3766]">Order Type</dt>
              <dd className="font-semibold text-[#29183D]">
                {order.order_type === 'preorder' ? 'Advance Pre-order' : 'Immediate Order'}
              </dd>
            </div>
            {(slot || order.scheduled_pickup_at || order.pickup_time) && (
              <div className="flex justify-between gap-4 py-2.5">
                <dt className="text-[#4C3766]">Pickup Time</dt>
                <dd className="text-right font-mono text-xs font-semibold text-[#29183D] tabular-nums">
                  {slot
                    ? `${formatDate(slot.slot_date)}, ${formatTime(slot.start_time)} – ${formatTime(slot.end_time)}`
                    : order.scheduled_pickup_at
                    ? formatDateTime(order.scheduled_pickup_at)
                    : order.pickup_time}
                </dd>
              </div>
            )}
            <div className="flex justify-between gap-4 py-2.5">
              <dt className="text-[#4C3766]">Payment Method</dt>
              <dd className="font-medium text-[#29183D]">
                {PAYMENT_METHOD_LABELS[order.payment_method] ?? order.payment_method}
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-4 pt-3">
              <dt className="font-bold text-[#29183D]">Total Amount</dt>
              <dd className="font-mono text-xl font-bold text-[#43206F] tabular-nums">
                {formatCurrency(order.total_amount)}
              </dd>
            </div>
          </dl>

          <p className="rounded-xl bg-[#E0D5EB] p-3 text-xs leading-relaxed text-[#4C3766]">
            Prototype reminder: no online UPI payment was charged. Please settle payment at the
            canteen counter per the collection instructions.
          </p>

          <div className="flex flex-col gap-2.5 pt-2 sm:flex-row">
            <Link
              to={`/student/orders/${order.order_id}`}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#6336A5] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#43206F]"
            >
              <span>View Order Status</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/student/menu"
              className="flex items-center justify-center rounded-xl border border-[#B7A0D1] bg-[#C9B7DD] px-5 py-3 text-sm font-semibold text-[#29183D] transition-colors hover:bg-[#E0D5EB]"
            >
              Back to Menu
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
