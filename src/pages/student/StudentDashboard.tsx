import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  UtensilsCrossed,
  ArrowRight,
  Bell,
  ClipboardList,
  MessageSquare,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '@/src/contexts/AuthContext';
import { supabase } from '@/src/lib/supabase';
import { fetchNotifications, fetchStudentOrders } from '@/src/services/canteenService';
import type { AppNotification, Order } from '@/src/types/database';
import { OrderStatusText } from '@/src/components/common/StatusText';
import { PageLoader } from '@/src/components/common/LoadingState';
import { EmptyState } from '@/src/components/common/EmptyState';
import {
  formatCurrency,
  formatDateTime,
  formatTime,
  formatToken,
  getFriendlyErrorMessage,
} from '@/src/utils/format';

const ACTIVE_STATUSES = new Set(['placed', 'accepted', 'preparing', 'ready']);

export function StudentDashboard() {
  const { user, profile } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!user?.id) return;
    try {
      setError(null);
      const [ordersData, notifData] = await Promise.all([
        fetchStudentOrders(user.id),
        fetchNotifications(user.id),
      ]);
      setOrders(ordersData);
      setNotifications(notifData);
    } catch (err) {
      setError(getFriendlyErrorMessage(err, 'Unable to load your dashboard data.'));
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    void loadData();

    if (!user?.id) return;
    const channel = supabase
      .channel(`student-dashboard-${user.id}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'orders', filter: `student_id=eq.${user.id}` },
        () => {
          void loadData();
        }
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${user.id}` },
        () => {
          void loadData();
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [user?.id, loadData]);

  const activeOrder = orders.find((o) => ACTIVE_STATUSES.has(o.status)) ?? null;
  const recentOrders = orders.slice(0, 4);
  const unreadNotifications = notifications.filter((n) => !n.is_read);
  const firstName = (profile?.full_name || 'Student').split(' ')[0];

  if (loading) {
    return <PageLoader label="Loading your canteen overview..." />;
  }

  return (
    <div className="space-y-8">
      {/* Header Welcome */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-[#6336A5]">
            {profile?.student_id ? `Student ID: ${profile.student_id}` : 'Student Dashboard'}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#29183D] sm:text-3xl">
            Welcome back, {firstName}
          </h1>
          <p className="mt-1 text-sm text-[#4C3766]">
            Check live menu availability, track active tokens, or pre-order ahead of peak hours.
          </p>
        </div>
        <Link
          to="/student/menu"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#6336A5] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#43206F] whitespace-nowrap shrink-0"
        >
          <UtensilsCrossed className="h-4 w-4" />
          <span>Browse Menu</span>
        </Link>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-4 text-sm text-[#991B1B]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]" />
          <div className="flex-1">
            <p>{error}</p>
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                void loadData();
              }}
              className="mt-2 text-xs font-semibold text-[#DC2626] underline"
            >
              Try again
            </button>
          </div>
        </div>
      )}

      {/* Active Order Spotlight */}
      <section className="rounded-2xl border border-[#B7A0D1] bg-[#C9B7DD] p-6">
        {activeOrder ? (
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-5">
              <div className="flex h-20 w-20 shrink-0 flex-col items-center justify-center rounded-2xl bg-[#C9B7DD] text-[#43206F]">
                <span className="text-[11px] font-medium">Token</span>
                <span className="font-mono text-2xl font-bold tracking-tight tabular-nums">
                  {formatToken(activeOrder.token_number)}
                </span>
              </div>
              <div className="min-w-0">
                <p className="text-xs font-medium text-[#4C3766]">
                  Active order &middot; {activeOrder.order_type === 'preorder' ? 'Pre-order' : 'Immediate'}
                </p>
                <div className="mt-1">
                  <OrderStatusText status={activeOrder.status} />
                </div>
                <p className="mt-2 text-sm text-[#29183D] tabular-nums">
                  {formatCurrency(activeOrder.total_amount)} &middot;{' '}
                  {activeOrder.order_items?.length ?? 0} item
                  {(activeOrder.order_items?.length ?? 0) === 1 ? '' : 's'}
                  {activeOrder.pickup_slots && (
                    <>
                      {' '}
                      &middot; Pickup {formatTime(activeOrder.pickup_slots.start_time)}–
                      {formatTime(activeOrder.pickup_slots.end_time)}
                    </>
                  )}
                </p>
              </div>
            </div>
            <Link
              to={`/student/orders/${activeOrder.id}`}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#6336A5] px-4 py-2.5 text-sm font-semibold text-[#6336A5] transition-colors hover:bg-[#C9B7DD] whitespace-nowrap shrink-0"
            >
              <span>Track Order</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-bold text-[#29183D]">No active order right now</h2>
              <p className="mt-1 text-sm text-[#4C3766]">
                Ready for breakfast, lunch, or a quick snack? Browse live canteen stock and get an
                instant token.
              </p>
            </div>
            <Link
              to="/student/menu"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#6336A5] hover:text-[#43206F] whitespace-nowrap shrink-0"
            >
              <span>Order now</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        )}
      </section>

      {/* Summary Shortcuts Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Link
          to="/student/orders"
          className="group rounded-2xl border border-[#B7A0D1] bg-[#C9B7DD] p-5 transition-colors hover:border-[#6336A5]/40"
        >
          <ClipboardList className="h-5 w-5 text-[#6336A5]" />
          <p className="mt-3 font-mono text-2xl font-bold text-[#29183D] tabular-nums">
            {orders.length}
          </p>
          <p className="mt-0.5 text-sm text-[#4C3766]">Total orders placed</p>
        </Link>

        <Link
          to="/student/notifications"
          className="group rounded-2xl border border-[#B7A0D1] bg-[#C9B7DD] p-5 transition-colors hover:border-[#6336A5]/40"
        >
          <Bell className="h-5 w-5 text-[#6336A5]" />
          <p className="mt-3 font-mono text-2xl font-bold text-[#29183D] tabular-nums">
            {unreadNotifications.length}
          </p>
          <p className="mt-0.5 text-sm text-[#4C3766]">Unread notifications</p>
        </Link>

        <Link
          to="/student/feedback"
          className="group rounded-2xl border border-[#B7A0D1] bg-[#C9B7DD] p-5 transition-colors hover:border-[#6336A5]/40"
        >
          <MessageSquare className="h-5 w-5 text-[#6336A5]" />
          <p className="mt-3 text-base font-bold text-[#29183D]">Share Feedback</p>
          <p className="mt-1 text-sm text-[#4C3766]">Rate food taste, hygiene, or packaging</p>
        </Link>
      </div>

      {/* Recent Orders + Notifications Split */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="lg:col-span-7">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#29183D]">Recent Orders</h2>
            <Link
              to="/student/orders"
              className="text-xs font-semibold text-[#6336A5] hover:text-[#43206F]"
            >
              View all
            </Link>
          </div>

          {recentOrders.length === 0 ? (
            <EmptyState
              icon={ClipboardList}
              title="No orders yet"
              description="Once you place an order, your token number, receipt, and live status will appear here."
              action={
                <Link
                  to="/student/menu"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#6336A5] px-4 py-2 text-sm font-semibold text-white hover:bg-[#43206F]"
                >
                  Explore Menu
                </Link>
              }
            />
          ) : (
            <div className="divide-y divide-[#F0EAF7] rounded-2xl border border-[#B7A0D1] bg-[#C9B7DD]">
              {recentOrders.map((order) => (
                <Link
                  key={order.id}
                  to={`/student/orders/${order.id}`}
                  className="flex items-center justify-between gap-4 px-5 py-4 transition-colors hover:bg-[#E0D5EB]"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                      <span className="font-mono text-sm font-bold text-[#43206F] tabular-nums">
                        Token {formatToken(order.token_number)}
                      </span>
                      <span className="text-[#D8CEEB]" aria-hidden="true">
                        &middot;
                      </span>
                      <OrderStatusText status={order.status} />
                    </div>
                    <p className="mt-1 truncate text-xs text-[#4C3766]">
                      {formatDateTime(order.created_at)} &middot;{' '}
                      {order.order_items?.map((i) => `${i.quantity}× ${i.item_name}`).join(', ') ||
                        'Order details'}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="font-mono text-sm font-bold text-[#29183D] tabular-nums">
                      {formatCurrency(order.total_amount)}
                    </p>
                    <p className="text-[11px] text-[#7B6E94]">
                      {order.order_type === 'preorder' ? 'Pre-order' : 'Immediate'}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        <section className="lg:col-span-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#29183D]">Latest Alerts</h2>
            <Link
              to="/student/notifications"
              className="text-xs font-semibold text-[#6336A5] hover:text-[#43206F]"
            >
              Open inbox
            </Link>
          </div>

          {notifications.length === 0 ? (
            <EmptyState
              icon={Bell}
              title="All caught up"
              description="Order confirmations and ready-for-collection notifications will show up here automatically."
            />
          ) : (
            <div className="divide-y divide-[#F0EAF7] rounded-2xl border border-[#B7A0D1] bg-[#C9B7DD]">
              {notifications.slice(0, 4).map((note) => (
                <div key={note.id} className="px-5 py-4">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-semibold text-[#29183D]">{note.title}</p>
                    {!note.is_read && (
                      <span className="shrink-0 text-[11px] font-semibold text-[#6336A5]">
                        Unread
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#4C3766]">{note.message}</p>
                  <p className="mt-1.5 text-[11px] text-[#7B6E94]">
                    {formatDateTime(note.created_at)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
