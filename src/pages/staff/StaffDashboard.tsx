import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ClipboardList,
  UtensilsCrossed,
  CalendarClock,
  BarChart3,
  AlertCircle,
  ArrowRight,
  AlertTriangle,
} from 'lucide-react';
import { supabase } from '@/src/lib/supabase';
import { fetchAllOrders, fetchMenuItems } from '@/src/services/canteenService';
import type { MenuItem, Order } from '@/src/types/database';
import { OrderStatusText } from '@/src/components/common/StatusText';
import { PageLoader } from '@/src/components/common/LoadingState';
import { EmptyState } from '@/src/components/common/EmptyState';
import {
  CATEGORY_LABELS,
  formatCurrency,
  formatDateTime,
  formatToken,
  getFriendlyErrorMessage,
} from '@/src/utils/format';

export function StaffDashboard() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      setError(null);
      const [ordersData, menuData] = await Promise.all([fetchAllOrders(), fetchMenuItems()]);
      setOrders(ordersData);
      setMenuItems(menuData);
    } catch (err) {
      setError(getFriendlyErrorMessage(err, 'Unable to load staff dashboard metrics.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();

    const channel = supabase
      .channel('staff-dashboard-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, () => {
        void loadData();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'menu_items' }, () => {
        void loadData();
      })
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [loadData]);

  const counts = useMemo(() => {
    const map = { placed: 0, preparing: 0, ready: 0, collected: 0, not_collected: 0 };
    for (const order of orders) {
      if (order.status === 'placed') map.placed += 1;
      else if (order.status === 'preparing' || order.status === 'accepted') map.preparing += 1;
      else if (order.status === 'ready') map.ready += 1;
      else if (order.status === 'collected') map.collected += 1;
      else if (order.status === 'not_collected') map.not_collected += 1;
    }
    return map;
  }, [orders]);

  const popularItems = useMemo(() => {
    const totals = new Map<string, number>();
    for (const order of orders) {
      if (order.status === 'cancelled') continue;
      for (const item of order.order_items ?? []) {
        totals.set(item.item_name, (totals.get(item.item_name) ?? 0) + Number(item.quantity));
      }
    }
    return Array.from(totals.entries())
      .map(([name, quantity]) => ({ name, quantity }))
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 5);
  }, [orders]);

  const stockWarnings = useMemo(() => {
    return menuItems
      .filter((item) => item.is_enabled && item.stock_quantity <= 5)
      .sort((a, b) => a.stock_quantity - b.stock_quantity)
      .slice(0, 6);
  }, [menuItems]);

  if (loading) return <PageLoader label="Loading staff operations overview..." />;

  const statCards = [
    { label: 'New Orders', value: counts.placed, accent: 'text-[#B45309]' },
    { label: 'Preparing', value: counts.preparing, accent: 'text-[#6336A5]' },
    { label: 'Ready', value: counts.ready, accent: 'text-[#15803D]' },
    { label: 'Collected', value: counts.collected, accent: 'text-[#15803D]' },
    { label: 'Uncollected', value: counts.not_collected, accent: 'text-[#DC2626]' },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#29183D] sm:text-3xl">
            Staff Dashboard
          </h1>
          <p className="mt-1 text-sm text-[#4C3766]">
            Live queue counts, recent orders, stock alerts, and quick operational links.
          </p>
        </div>
        <Link
          to="/staff/orders"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#6336A5] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#43206F] whitespace-nowrap shrink-0"
        >
          <ClipboardList className="h-4 w-4" />
          <span>Manage Orders</span>
        </Link>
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

      {/* 5-Column Summary KPI Row */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {statCards.map((card) => (
          <div key={card.label} className="rounded-2xl border border-[#B7A0D1] bg-[#C9B7DD] p-5">
            <p className="text-xs font-medium text-[#4C3766]">{card.label}</p>
            <p className={`mt-2 font-mono text-3xl font-bold tabular-nums ${card.accent}`}>
              {card.value}
            </p>
          </div>
        ))}
      </div>

      {/* Main Content Split */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Recent Orders */}
        <section className="lg:col-span-7">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#29183D]">Recent Orders</h2>
            <Link
              to="/staff/orders"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#6336A5] hover:text-[#43206F]"
            >
              <span>Open queue</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {orders.length === 0 ? (
            <EmptyState
              icon={ClipboardList}
              title="No orders received yet"
              description="New student orders will appear here automatically via Supabase Realtime."
            />
          ) : (
            <div className="divide-y divide-[#F0EAF7] rounded-2xl border border-[#B7A0D1] bg-[#C9B7DD]">
              {orders.slice(0, 6).map((order) => (
                <div
                  key={order.id}
                  className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono text-sm font-bold text-[#43206F] tabular-nums">
                        Token {formatToken(order.token_number)}
                      </span>
                      <span className="text-[#D8CEEB]" aria-hidden="true">
                        &middot;
                      </span>
                      <span className="text-sm font-medium text-[#29183D]">
                        {order.profiles?.full_name || 'Student'}
                      </span>
                    </div>
                    <p className="mt-1 truncate text-xs text-[#4C3766]">
                      {formatDateTime(order.created_at)} &middot;{' '}
                      {order.order_items?.map((i) => `${i.quantity}× ${i.item_name}`).join(', ') ||
                        'Order'}
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end sm:gap-1">
                    <OrderStatusText status={order.status} />
                    <span className="font-mono text-xs font-bold text-[#29183D] tabular-nums">
                      {formatCurrency(order.total_amount)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Popular Items + Stock Warnings */}
        <div className="space-y-6 lg:col-span-5">
          <section>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#29183D]">Popular Items</h2>
              <Link
                to="/staff/analytics"
                className="text-xs font-semibold text-[#6336A5] hover:text-[#43206F]"
              >
                Analytics
              </Link>
            </div>
            <div className="rounded-2xl border border-[#B7A0D1] bg-[#C9B7DD] p-5">
              {popularItems.length === 0 ? (
                <p className="text-sm text-[#4C3766]">
                  Popular items will calculate automatically once orders are placed.
                </p>
              ) : (
                <ul className="divide-y divide-[#F0EAF7]">
                  {popularItems.map((entry, idx) => (
                    <li
                      key={entry.name}
                      className="flex items-center justify-between py-2.5 first:pt-0 last:pb-0 text-sm"
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <span className="font-mono text-xs font-semibold text-[#7B6E94] tabular-nums">
                          {idx + 1}.
                        </span>
                        <span className="truncate font-medium text-[#29183D]">{entry.name}</span>
                      </span>
                      <span className="shrink-0 font-mono text-xs font-bold text-[#43206F] tabular-nums">
                        {entry.quantity} sold
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          <section>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#29183D]">Stock Warnings</h2>
              <Link
                to="/staff/menu"
                className="text-xs font-semibold text-[#6336A5] hover:text-[#43206F]"
              >
                Update stock
              </Link>
            </div>
            <div className="rounded-2xl border border-[#B7A0D1] bg-[#C9B7DD] p-5">
              {stockWarnings.length === 0 ? (
                <p className="text-sm text-[#4C3766]">
                  All enabled menu items currently have more than 5 portions in stock.
                </p>
              ) : (
                <ul className="divide-y divide-[#F0EAF7]">
                  {stockWarnings.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0 text-sm"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium text-[#29183D]">{item.name}</p>
                        <p className="text-xs text-[#7B6E94]">
                          {CATEGORY_LABELS[item.category] ?? item.category}
                        </p>
                      </div>
                      <span
                        className={`inline-flex shrink-0 items-center gap-1 font-mono text-xs font-bold tabular-nums ${
                          item.stock_quantity === 0 ? 'text-[#DC2626]' : 'text-[#B45309]'
                        }`}
                      >
                        <AlertTriangle className="h-3.5 w-3.5" />
                        <span>
                          {item.stock_quantity === 0
                            ? 'Sold Out'
                            : `${item.stock_quantity} left`}
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        </div>
      </div>

      {/* Quick Actions */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Link
          to="/staff/menu"
          className="flex items-center gap-3 rounded-2xl border border-[#B7A0D1] bg-[#C9B7DD] p-4 transition-colors hover:border-[#6336A5]/40"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#C9B7DD] text-[#6336A5]">
            <UtensilsCrossed className="h-5 w-5" />
          </span>
          <div>
            <p className="text-sm font-bold text-[#29183D]">Menu &amp; Stock</p>
            <p className="text-xs text-[#4C3766]">Add items or update portions</p>
          </div>
        </Link>

        <Link
          to="/staff/slots"
          className="flex items-center gap-3 rounded-2xl border border-[#B7A0D1] bg-[#C9B7DD] p-4 transition-colors hover:border-[#6336A5]/40"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#C9B7DD] text-[#6336A5]">
            <CalendarClock className="h-5 w-5" />
          </span>
          <div>
            <p className="text-sm font-bold text-[#29183D]">Pickup Slots</p>
            <p className="text-xs text-[#4C3766]">Schedule pre-order windows</p>
          </div>
        </Link>

        <Link
          to="/staff/analytics"
          className="flex items-center gap-3 rounded-2xl border border-[#B7A0D1] bg-[#C9B7DD] p-4 transition-colors hover:border-[#6336A5]/40"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#C9B7DD] text-[#6336A5]">
            <BarChart3 className="h-5 w-5" />
          </span>
          <div>
            <p className="text-sm font-bold text-[#29183D]">Demand Analytics</p>
            <p className="text-xs text-[#4C3766]">Review uncollected &amp; volume trends</p>
          </div>
        </Link>
      </section>
    </div>
  );
}
