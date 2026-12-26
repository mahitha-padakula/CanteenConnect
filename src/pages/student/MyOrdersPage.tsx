import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ClipboardList, ArrowRight, AlertCircle } from 'lucide-react';
import { useAuth } from '@/src/contexts/AuthContext';
import { supabase } from '@/src/lib/supabase';
import { fetchStudentOrders } from '@/src/services/canteenService';
import type { Order } from '@/src/types/database';
import { OrderStatusText } from '@/src/components/common/StatusText';
import { PageLoader } from '@/src/components/common/LoadingState';
import { EmptyState } from '@/src/components/common/EmptyState';
import {
  formatCurrency,
  formatDate,
  formatDateTime,
  formatTime,
  formatToken,
  getFriendlyErrorMessage,
} from '@/src/utils/format';

type FilterTab = 'all' | 'active' | 'completed';
const ACTIVE_SET = new Set(['placed', 'accepted', 'preparing', 'ready']);

export function MyOrdersPage() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [tab, setTab] = useState<FilterTab>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadOrders = useCallback(async () => {
    if (!user?.id) return;
    try {
      setError(null);
      const data = await fetchStudentOrders(user.id);
      setOrders(data);
    } catch (err) {
      setError(getFriendlyErrorMessage(err, 'Unable to load your order history.'));
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    void loadOrders();
    if (!user?.id) return;

    const channel = supabase
      .channel(`student-orders-list-${user.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'orders', filter: `student_id=eq.${user.id}` },
        () => {
          void loadOrders();
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [user?.id, loadOrders]);

  const filtered = useMemo(() => {
    if (tab === 'active') return orders.filter((o) => ACTIVE_SET.has(o.status));
    if (tab === 'completed') return orders.filter((o) => !ACTIVE_SET.has(o.status));
    return orders;
  }, [orders, tab]);

  if (loading) return <PageLoader label="Loading your orders..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#29183D] sm:text-3xl">My Orders</h1>
          <p className="mt-1 text-sm text-[#4C3766]">
            Live order updates and complete order history for your student account.
          </p>
        </div>

        <div className="inline-flex gap-1 rounded-xl bg-[#C9B7DD] p-1 self-start" role="tablist">
          {([
            ['all', 'All'],
            ['active', 'Active'],
            ['completed', 'Past'],
          ] as [FilterTab, string][]).map(([key, label]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={tab === key}
              onClick={() => setTab(key)}
              className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                tab === key ? 'bg-[#C9B7DD] text-[#43206F] shadow-sm' : 'text-[#4C3766] hover:text-[#43206F]'
              }`}
            >
              {label}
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
          icon={ClipboardList}
          title={tab === 'all' ? 'No orders placed yet' : `No ${tab} orders`}
          description={
            tab === 'all'
              ? 'Place your first order from the campus menu to see it tracked live here.'
              : 'Orders matching this filter will appear here automatically.'
          }
          action={
            <Link
              to="/student/menu"
              className="rounded-xl bg-[#6336A5] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#43206F]"
            >
              Browse Menu
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((order) => (
            <article
              key={order.id}
              className="rounded-2xl border border-[#B7A0D1] bg-[#C9B7DD] p-5 transition-colors hover:border-[#6336A5]/40"
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="font-mono text-lg font-bold text-[#43206F] tabular-nums">
                      Token {formatToken(order.token_number)}
                    </span>
                    <span className="text-[#D8CEEB]" aria-hidden="true">
                      &middot;
                    </span>
                    <OrderStatusText status={order.status} />
                  </div>

                  <p className="text-xs text-[#4C3766]">
                    {formatDateTime(order.created_at)} &middot;{' '}
                    {order.order_type === 'preorder' ? 'Advance Pre-order' : 'Immediate Order'}{' '}
                    &middot; {order.payment_method.toUpperCase()}
                    {order.pickup_slots && (
                      <>
                        {' '}
                        &middot; Pickup {formatDate(order.pickup_slots.slot_date)}{' '}
                        {formatTime(order.pickup_slots.start_time)}–
                        {formatTime(order.pickup_slots.end_time)}
                      </>
                    )}
                  </p>

                  {order.order_items && order.order_items.length > 0 && (
                    <ul className="mt-2 space-y-1 border-t border-[#F0EAF7] pt-2.5 text-sm text-[#29183D]">
                      {order.order_items.map((line) => (
                        <li key={line.id} className="flex justify-between gap-4">
                          <span>
                            <span className="font-mono text-xs text-[#4C3766] tabular-nums">
                              {line.quantity}×
                            </span>{' '}
                            {line.item_name}
                          </span>
                          <span className="font-mono text-xs text-[#4C3766] tabular-nums">
                            {formatCurrency(line.subtotal)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="flex items-center justify-between gap-4 border-t border-[#F0EAF7] pt-3 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
                  <div className="sm:text-right">
                    <p className="text-[11px] text-[#7B6E94]">Total</p>
                    <p className="font-mono text-lg font-bold text-[#29183D] tabular-nums">
                      {formatCurrency(order.total_amount)}
                    </p>
                  </div>
                  <Link
                    to={`/student/orders/${order.id}`}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#6336A5] px-4 py-2 text-xs font-semibold text-[#6336A5] transition-colors hover:bg-[#C9B7DD] whitespace-nowrap"
                  >
                    <span>Track &amp; Details</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
