import { useCallback, useEffect, useMemo, useState } from 'react';
import { Search, ClipboardList, AlertCircle, RefreshCw } from 'lucide-react';
import { supabase } from '@/src/lib/supabase';
import { fetchAllOrders, updateOrderStatusRpc } from '@/src/services/canteenService';
import { useToast } from '@/src/contexts/ToastContext';
import type { Order, OrderStatus } from '@/src/types/database';
import { OrderStatusText, PaymentStatusText } from '@/src/components/common/StatusText';
import { ConfirmDialog } from '@/src/components/common/ConfirmDialog';
import { PageLoader } from '@/src/components/common/LoadingState';
import { EmptyState } from '@/src/components/common/EmptyState';
import {
  ALLOWED_STAFF_TRANSITIONS,
  formatCurrency,
  formatDate,
  formatDateTime,
  formatTime,
  formatToken,
  getFriendlyErrorMessage,
} from '@/src/utils/format';

type StatusFilter = 'all' | OrderStatus;

const TRANSITION_LABELS: Record<OrderStatus, string> = {
  placed: 'Placed',
  accepted: 'Accept Order',
  preparing: 'Start Preparing',
  ready: 'Mark Ready',
  collected: 'Mark Collected',
  not_collected: 'Mark Not Collected',
  cancelled: 'Cancel',
};

const FILTER_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'placed', label: 'Placed' },
  { value: 'accepted', label: 'Accepted' },
  { value: 'preparing', label: 'Preparing' },
  { value: 'ready', label: 'Ready' },
  { value: 'collected', label: 'Collected' },
  { value: 'not_collected', label: 'Not Collected' },
  { value: 'cancelled', label: 'Cancelled' },
];

export function StaffOrdersPage() {
  const { showToast } = useToast();
  const [orders, setOrders] = useState<Order[]>([]);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [pendingAction, setPendingAction] = useState<{
    order: Order;
    nextStatus: OrderStatus;
  } | null>(null);
  const [updating, setUpdating] = useState(false);

  const loadOrders = useCallback(async () => {
    try {
      setError(null);
      const data = await fetchAllOrders();
      setOrders(data);
    } catch (err) {
      setError(getFriendlyErrorMessage(err, 'Unable to load orders from Supabase.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOrders();

    const channel = supabase
      .channel('staff-orders-queue-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, (payload) => {
        void loadOrders();
        if (payload.eventType === 'INSERT') {
          const row = payload.new as { token_number?: string | number };
          showToast(
            'New order received',
            `Token ${formatToken(row.token_number)} has entered the queue.`,
            'info'
          );
        }
      })
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [loadOrders, showToast]);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((order) => {
      if (statusFilter !== 'all' && order.status !== statusFilter) return false;
      if (!q) return true;
      return (
        String(order.token_number).toLowerCase().includes(q) ||
        (order.profiles?.full_name ?? '').toLowerCase().includes(q) ||
        (order.profiles?.student_id ?? '').toLowerCase().includes(q) ||
        (order.order_items ?? []).some((i) => i.item_name.toLowerCase().includes(q))
      );
    });
  }, [orders, statusFilter, search]);

  const confirmStatusUpdate = async () => {
    if (!pendingAction || updating) return;
    setUpdating(true);
    try {
      await updateOrderStatusRpc(pendingAction.order.id, pendingAction.nextStatus);
      showToast(
        'Status updated',
        `Token ${formatToken(pendingAction.order.token_number)} moved to ${pendingAction.nextStatus.replace('_', ' ')}.`,
        'success'
      );
      setPendingAction(null);
      await loadOrders();
    } catch (err) {
      showToast(
        'Update failed',
        getFriendlyErrorMessage(err, 'Could not update order status.'),
        'error'
      );
    } finally {
      setUpdating(false);
    }
  };

  if (loading) return <PageLoader label="Loading live order queue..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#29183D] sm:text-3xl">
            Order Management
          </h1>
          <p className="mt-1 text-sm text-[#4C3766]">
            Workflow enforced via <code className="font-mono text-xs">update_order_status()</code>:
            Placed &rarr; Accepted &rarr; Preparing &rarr; Ready &rarr; Collected / Not Collected.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadOrders()}
          className="inline-flex items-center gap-2 rounded-xl border border-[#B7A0D1] bg-[#C9B7DD] px-4 py-2 text-xs font-semibold text-[#43206F] transition-colors hover:bg-[#C9B7DD] self-start whitespace-nowrap"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>Refresh Queue</span>
        </button>
      </div>

      {/* Filters */}
      <div className="space-y-3">
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7B6E94]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search token, student name, ID, or item..."
            className="w-full rounded-xl border border-[#B7A0D1] bg-[#C9B7DD] py-2.5 pl-10 pr-4 text-sm text-[#29183D] placeholder:text-[#9689AD] focus:border-[#6336A5] focus:outline-none focus:ring-2 focus:ring-[#6336A5]/15"
          />
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {FILTER_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setStatusFilter(opt.value)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                statusFilter === opt.value
                  ? 'bg-[#6336A5] text-white'
                  : 'border border-[#B7A0D1] bg-[#C9B7DD] text-[#4C3766] hover:border-[#6336A5]/40'
              }`}
            >
              {opt.label}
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

      {filteredOrders.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No orders match this view"
          description="Incoming orders will appear here automatically as students place them."
        />
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden overflow-x-auto rounded-2xl border border-[#B7A0D1] bg-[#C9B7DD] xl:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#B7A0D1] bg-[#E0D5EB] text-xs font-semibold text-[#4C3766]">
                  <th className="px-4 py-3">Token</th>
                  <th className="px-4 py-3">Student</th>
                  <th className="px-4 py-3">Items</th>
                  <th className="px-4 py-3">Type &amp; Pickup</th>
                  <th className="px-4 py-3 text-right">Total</th>
                  <th className="px-4 py-3">Payment</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0EAF7]">
                {filteredOrders.map((order) => {
                  const allowed = ALLOWED_STAFF_TRANSITIONS[order.status] ?? [];
                  return (
                    <tr key={order.id} className="align-top transition-colors hover:bg-[#E0D5EB]/70">
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <p className="font-mono text-sm font-bold text-[#43206F] tabular-nums">
                          {formatToken(order.token_number)}
                        </p>
                        <p className="text-[11px] text-[#7B6E94]">{formatDate(order.order_date)}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-[#29183D]">
                          {order.profiles?.full_name || 'Student'}
                        </p>
                        <p className="font-mono text-[11px] text-[#7B6E94]">
                          {order.profiles?.student_id || 'ID unavailable'}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 max-w-[230px]">
                        <ul className="space-y-0.5 text-xs text-[#29183D]">
                          {(order.order_items ?? []).map((item) => (
                            <li key={item.id}>
                              <span className="font-mono font-semibold text-[#4C3766] tabular-nums">
                                {item.quantity}×
                              </span>{' '}
                              {item.item_name}
                            </li>
                          ))}
                        </ul>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[#4C3766] whitespace-nowrap">
                        <p className="font-semibold text-[#29183D]">
                          {order.order_type === 'preorder' ? 'Pre-order' : 'Immediate'}
                        </p>
                        {order.pickup_slots ? (
                          <p className="font-mono text-[11px] tabular-nums">
                            {formatTime(order.pickup_slots.start_time)}–
                            {formatTime(order.pickup_slots.end_time)}
                          </p>
                        ) : order.scheduled_pickup_at ? (
                          <p className="text-[11px]">{formatDateTime(order.scheduled_pickup_at)}</p>
                        ) : (
                          <p className="text-[11px]">{formatDateTime(order.created_at)}</p>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-sm font-bold text-[#29183D] tabular-nums whitespace-nowrap">
                        {formatCurrency(order.total_amount)}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <p className="text-xs font-medium uppercase text-[#4C3766]">
                          {order.payment_method}
                        </p>
                        <PaymentStatusText status={order.payment_status} />
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <OrderStatusText status={order.status} />
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="flex flex-wrap justify-end gap-1.5">
                          {allowed.length === 0 ? (
                            <span className="text-xs text-[#9689AD]">Final</span>
                          ) : (
                            allowed.map((next) => (
                              <button
                                key={next}
                                type="button"
                                onClick={() => setPendingAction({ order, nextStatus: next })}
                                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                                  next === 'not_collected'
                                    ? 'border border-[#FECACA] bg-[#FEF2F2] text-[#DC2626] hover:bg-[#FEE2E2]'
                                    : next === 'ready' || next === 'collected'
                                    ? 'bg-[#15803D] text-white hover:bg-[#166534]'
                                    : 'bg-[#6336A5] text-white hover:bg-[#43206F]'
                                }`}
                              >
                                {TRANSITION_LABELS[next]}
                              </button>
                            ))
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile & Tablet Cards */}
          <div className="space-y-4 xl:hidden">
            {filteredOrders.map((order) => {
              const allowed = ALLOWED_STAFF_TRANSITIONS[order.status] ?? [];
              return (
                <article
                  key={order.id}
                  className="rounded-2xl border border-[#B7A0D1] bg-[#C9B7DD] p-4 sm:p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#F0EAF7] pb-3">
                    <div>
                      <p className="font-mono text-lg font-bold text-[#43206F] tabular-nums">
                        Token {formatToken(order.token_number)}
                      </p>
                      <p className="text-xs text-[#4C3766]">
                        {order.profiles?.full_name || 'Student'}
                        {order.profiles?.student_id ? ` · ${order.profiles.student_id}` : ''}
                      </p>
                    </div>
                    <OrderStatusText status={order.status} />
                  </div>

                  <ul className="mt-3 space-y-1 text-sm text-[#29183D]">
                    {(order.order_items ?? []).map((item) => (
                      <li key={item.id} className="flex justify-between gap-3">
                        <span>
                          <span className="font-mono text-xs font-semibold text-[#4C3766] tabular-nums">
                            {item.quantity}×
                          </span>{' '}
                          {item.item_name}
                        </span>
                        <span className="font-mono text-xs text-[#4C3766] tabular-nums">
                          {formatCurrency(item.subtotal)}
                        </span>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#F0EAF7] pt-3 text-xs text-[#4C3766]">
                    <span>
                      {order.order_type === 'preorder' ? 'Pre-order' : 'Immediate'} &middot;{' '}
                      {order.payment_method.toUpperCase()} ({order.payment_status})
                    </span>
                    <span className="font-mono text-sm font-bold text-[#29183D] tabular-nums">
                      {formatCurrency(order.total_amount)}
                    </span>
                  </div>

                  {order.pickup_slots && (
                    <p className="mt-1.5 text-xs text-[#4C3766] tabular-nums">
                      Pickup: {formatDate(order.pickup_slots.slot_date)}{' '}
                      {formatTime(order.pickup_slots.start_time)}–
                      {formatTime(order.pickup_slots.end_time)}
                    </p>
                  )}

                  {allowed.length > 0 && (
                    <div className="mt-4 flex flex-wrap gap-2">
                      {allowed.map((next) => (
                        <button
                          key={next}
                          type="button"
                          onClick={() => setPendingAction({ order, nextStatus: next })}
                          className={`flex-1 rounded-xl px-4 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                            next === 'not_collected'
                              ? 'border border-[#FECACA] bg-[#FEF2F2] text-[#DC2626] hover:bg-[#FEE2E2]'
                              : next === 'ready' || next === 'collected'
                              ? 'bg-[#15803D] text-white hover:bg-[#166534]'
                              : 'bg-[#6336A5] text-white hover:bg-[#43206F]'
                          }`}
                        >
                          {TRANSITION_LABELS[next]}
                        </button>
                      ))}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </>
      )}

      <ConfirmDialog
        open={Boolean(pendingAction)}
        title={
          pendingAction
            ? `${TRANSITION_LABELS[pendingAction.nextStatus]} for Token ${formatToken(pendingAction.order.token_number)}?`
            : ''
        }
        description={
          pendingAction?.nextStatus === 'not_collected'
            ? 'This marks the order as uncollected. Use this only after the collection window has passed.'
            : 'This will update the order status through the Supabase RPC function and notify the student in real time.'
        }
        confirmLabel={pendingAction ? TRANSITION_LABELS[pendingAction.nextStatus] : 'Confirm'}
        destructive={pendingAction?.nextStatus === 'not_collected'}
        loading={updating}
        onConfirm={confirmStatusUpdate}
        onCancel={() => setPendingAction(null)}
      />
    </div>
  );
}
