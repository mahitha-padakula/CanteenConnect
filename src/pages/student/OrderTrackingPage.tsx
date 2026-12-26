import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, AlertCircle, XCircle, Loader2, PackageCheck } from 'lucide-react';
import { supabase } from '@/src/lib/supabase';
import { cancelOrderRpc, fetchOrderById } from '@/src/services/canteenService';
import type { Order } from '@/src/types/database';
import { useToast } from '@/src/contexts/ToastContext';
import { OrderProgressTracker } from '@/src/components/student/OrderProgressTracker';
import { OrderStatusText, PaymentStatusText } from '@/src/components/common/StatusText';
import { PageLoader } from '@/src/components/common/LoadingState';
import { EmptyState } from '@/src/components/common/EmptyState';
import {
  PAYMENT_METHOD_LABELS,
  formatCurrency,
  formatDate,
  formatDateTime,
  formatTime,
  formatToken,
  getFriendlyErrorMessage,
} from '@/src/utils/format';

export function OrderTrackingPage() {
  const { orderId } = useParams<{ orderId: string }>();
  const { showToast } = useToast();

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);

  const loadOrder = useCallback(async () => {
    if (!orderId) return;
    try {
      setError(null);
      const data = await fetchOrderById(orderId);
      setOrder(data);
    } catch (err) {
      setError(getFriendlyErrorMessage(err, 'Unable to load order tracking details.'));
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    void loadOrder();
    if (!orderId) return;

    const channel = supabase
      .channel(`order-track-${orderId}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'orders', filter: `id=eq.${orderId}` },
        (payload) => {
          const next = payload.new as { status?: string; token_number?: string | number };
          void loadOrder();
          if (next?.status === 'ready') {
            showToast(
              `Token ${formatToken(next.token_number)} is ready`,
              'Head to the canteen counter to collect your order.',
              'success'
            );
          }
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [orderId, loadOrder, showToast]);

  const canAttemptCancel = order && (order.status === 'placed' || order.status === 'accepted');

  const handleConfirmCancel = async () => {
    if (!order || cancelling) return;
    setCancelling(true);
    setCancelError(null);
    try {
      await cancelOrderRpc(order.id, cancelReason.trim() || 'Cancelled by student');
      setShowCancelModal(false);
      setCancelReason('');
      showToast('Order cancelled', `Token ${formatToken(order.token_number)} has been cancelled.`, 'info');
      await loadOrder();
    } catch (err) {
      const msg = getFriendlyErrorMessage(
        err,
        'Unable to cancel this order. Preparation may have already started.'
      );
      setCancelError(msg);
      showToast('Cancellation failed', msg, 'error');
    } finally {
      setCancelling(false);
    }
  };

  if (loading) return <PageLoader label="Loading live order status..." />;

  if (error || !order) {
    return (
      <div className="space-y-4">
        <Link
          to="/student/orders"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#6336A5] hover:text-[#43206F]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to My Orders</span>
        </Link>
        <EmptyState
          icon={AlertCircle}
          title="Order not found"
          description={error || 'This order could not be found or belongs to another account.'}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            to="/student/orders"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#6336A5] hover:text-[#43206F]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to My Orders</span>
          </Link>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#29183D]">
            Order Tracking
          </h1>
        </div>
        <OrderStatusText status={order.status} />
      </div>

      {/* Prominent Ready Banner */}
      {order.status === 'ready' && (
        <div className="flex items-start gap-3 rounded-2xl border border-[#BBF7D0] bg-[#F0FDF4] p-5 text-[#166534]">
          <PackageCheck className="mt-0.5 h-6 w-6 shrink-0 text-[#15803D]" />
          <div>
            <h2 className="text-base font-bold">Your order is ready for collection</h2>
            <p className="mt-1 text-sm">
              Show token <strong className="font-mono">{formatToken(order.token_number)}</strong> at
              the canteen pickup counter.
            </p>
          </div>
        </div>
      )}

      {/* Token Header + Live Tracker */}
      <section className="rounded-2xl border border-[#B7A0D1] bg-[#C9B7DD] p-6">
        <div className="flex flex-col gap-4 border-b border-[#F0EAF7] pb-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-medium text-[#4C3766]">Daily Order Token</p>
            <p className="mt-0.5 font-mono text-4xl font-bold tracking-tight text-[#43206F] tabular-nums sm:text-5xl">
              {formatToken(order.token_number)}
            </p>
          </div>
          <div className="text-sm text-[#4C3766] sm:text-right">
            <p>
              Placed {formatDateTime(order.created_at)}
            </p>
            <p className="mt-1 font-mono text-xs text-[#7B6E94]">ID: {order.id}</p>
          </div>
        </div>

        <div className="pt-6">
          <OrderProgressTracker
            status={order.status}
            cancellationReason={order.cancellation_reason}
          />
        </div>
      </section>

      {/* Order Details + Receipt */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-2xl border border-[#B7A0D1] bg-[#C9B7DD] p-6 lg:col-span-7">
          <h2 className="text-base font-bold text-[#29183D]">Items Ordered</h2>
          <div className="mt-4 divide-y divide-[#F0EAF7]">
            {(order.order_items ?? []).map((line) => (
              <div key={line.id} className="flex items-center justify-between gap-4 py-3">
                <div>
                  <p className="text-sm font-semibold text-[#29183D]">{line.item_name}</p>
                  <p className="text-xs text-[#4C3766] tabular-nums">
                    {line.quantity} × {formatCurrency(line.unit_price)}
                  </p>
                </div>
                <p className="font-mono text-sm font-bold text-[#29183D] tabular-nums">
                  {formatCurrency(line.subtotal)}
                </p>
              </div>
            ))}
          </div>
          <div className="mt-3 flex items-baseline justify-between border-t border-[#B7A0D1] pt-4">
            <span className="font-bold text-[#29183D]">Total Amount</span>
            <span className="font-mono text-xl font-bold text-[#43206F] tabular-nums">
              {formatCurrency(order.total_amount)}
            </span>
          </div>
        </section>

        <section className="space-y-4 rounded-2xl border border-[#B7A0D1] bg-[#C9B7DD] p-6 lg:col-span-5">
          <h2 className="text-base font-bold text-[#29183D]">Pickup &amp; Payment</h2>
          <dl className="divide-y divide-[#F0EAF7] text-sm">
            <div className="flex justify-between gap-4 py-2.5">
              <dt className="text-[#4C3766]">Order Type</dt>
              <dd className="font-semibold text-[#29183D]">
                {order.order_type === 'preorder' ? 'Advance Pre-order' : 'Immediate Order'}
              </dd>
            </div>
            {(order.pickup_slots || order.scheduled_pickup_at || order.pickup_time) && (
              <div className="flex justify-between gap-4 py-2.5">
                <dt className="text-[#4C3766]">Pickup Window</dt>
                <dd className="text-right font-mono text-xs font-semibold text-[#29183D] tabular-nums">
                  {order.pickup_slots
                    ? `${formatDate(order.pickup_slots.slot_date)}, ${formatTime(order.pickup_slots.start_time)}–${formatTime(order.pickup_slots.end_time)}`
                    : order.scheduled_pickup_at
                    ? formatDateTime(order.scheduled_pickup_at)
                    : order.pickup_time}
                </dd>
              </div>
            )}
            <div className="flex justify-between gap-4 py-2.5">
              <dt className="text-[#4C3766]">Payment Method</dt>
              <dd className="text-right font-medium text-[#29183D]">
                {PAYMENT_METHOD_LABELS[order.payment_method] ?? order.payment_method}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4 py-2.5">
              <dt className="text-[#4C3766]">Payment Status</dt>
              <dd>
                <PaymentStatusText status={order.payment_status} />
              </dd>
            </div>
          </dl>

          {canAttemptCancel && (
            <div className="border-t border-[#F0EAF7] pt-4">
              <button
                type="button"
                onClick={() => {
                  setCancelError(null);
                  setShowCancelModal(true);
                }}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-2.5 text-sm font-semibold text-[#DC2626] transition-colors hover:bg-[#FEE2E2]"
              >
                <XCircle className="h-4 w-4" />
                <span>Cancel Order</span>
              </button>
              <p className="mt-2 text-xs text-[#7B6E94]">
                Cancellation is allowed only before kitchen preparation starts.
              </p>
            </div>
          )}
        </section>
      </div>

      {/* Cancel Reason Modal */}
      {showCancelModal && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-[#29183D]/40 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#B7A0D1] bg-[#C9B7DD] p-6 shadow-xl">
            <h2 className="text-lg font-bold text-[#29183D]">
              Cancel Token {formatToken(order.token_number)}?
            </h2>
            <p className="mt-1.5 text-sm text-[#4C3766]">
              This will submit a cancellation request through the canteen backend. You can add a
              brief reason below.
            </p>
            <textarea
              rows={3}
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="Optional reason (e.g., class running late)"
              className="mt-4 w-full rounded-xl border border-[#B7A0D1] p-3 text-sm text-[#29183D] placeholder:text-[#9689AD] focus:border-[#6336A5] focus:outline-none focus:ring-2 focus:ring-[#6336A5]/15"
            />
            {cancelError && (
              <p className="mt-2.5 rounded-lg bg-[#FEF2F2] p-2.5 text-xs text-[#991B1B]">
                {cancelError}
              </p>
            )}
            <div className="mt-5 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
              <button
                type="button"
                disabled={cancelling}
                onClick={() => setShowCancelModal(false)}
                className="rounded-xl border border-[#B7A0D1] bg-[#C9B7DD] px-4 py-2.5 text-sm font-semibold text-[#29183D] hover:bg-[#E0D5EB]"
              >
                Keep Order
              </button>
              <button
                type="button"
                disabled={cancelling}
                onClick={handleConfirmCancel}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#DC2626] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#B91C1C] disabled:opacity-60"
              >
                {cancelling && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>{cancelling ? 'Cancelling...' : 'Confirm Cancel'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
