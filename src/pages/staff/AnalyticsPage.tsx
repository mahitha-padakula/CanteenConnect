import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { BarChart3, AlertCircle, Info } from 'lucide-react';
import { fetchAllOrders, fetchMenuItems } from '@/src/services/canteenService';
import type { MenuItem, Order } from '@/src/types/database';
import { PageLoader } from '@/src/components/common/LoadingState';
import { EmptyState } from '@/src/components/common/EmptyState';
import { CATEGORY_LABELS, formatDate, getFriendlyErrorMessage } from '@/src/utils/format';

type DateRange = 'all' | 'today' | '7d' | '30d';

export function AnalyticsPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [range, setRange] = useState<DateRange>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      setError(null);
      const [ordersData, menuData] = await Promise.all([fetchAllOrders(), fetchMenuItems()]);
      setOrders(ordersData);
      setMenuItems(menuData);
    } catch (err) {
      setError(getFriendlyErrorMessage(err, 'Unable to load analytics data.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filteredOrders = useMemo(() => {
    if (range === 'all') return orders;
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const cutoff =
      range === 'today'
        ? startOfToday
        : range === '7d'
        ? startOfToday - 6 * 86400000
        : startOfToday - 29 * 86400000;

    return orders.filter((order) => new Date(order.created_at).getTime() >= cutoff);
  }, [orders, range]);

  const menuCategoryById = useMemo(() => {
    const map = new Map<number, string>();
    for (const item of menuItems) {
      map.set(item.id, CATEGORY_LABELS[item.category] ?? item.category);
    }
    return map;
  }, [menuItems]);

  const summary = useMemo(() => {
    let collected = 0;
    let notCollected = 0;
    let cancelled = 0;
    let orderedQty = 0;
    let collectedQty = 0;

    for (const order of filteredOrders) {
      const qtySum = (order.order_items ?? []).reduce((s, i) => s + Number(i.quantity), 0);
      if (order.status === 'cancelled') {
        cancelled += 1;
        continue;
      }
      orderedQty += qtySum;
      if (order.status === 'collected') {
        collected += 1;
        collectedQty += qtySum;
      } else if (order.status === 'not_collected') {
        notCollected += 1;
      }
    }

    return {
      total: filteredOrders.length,
      collected,
      notCollected,
      cancelled,
      orderedQty,
      collectedQty,
    };
  }, [filteredOrders]);

  const ordersByDate = useMemo(() => {
    const map = new Map<string, { date: string; label: string; orders: number; collected: number; uncollected: number }>();
    for (const order of filteredOrders) {
      const key = order.order_date || order.created_at.slice(0, 10);
      const existing = map.get(key) ?? {
        date: key,
        label: formatDate(key).replace(/ \d{4}$/, ''),
        orders: 0,
        collected: 0,
        uncollected: 0,
      };
      existing.orders += 1;
      if (order.status === 'collected') existing.collected += 1;
      if (order.status === 'not_collected') existing.uncollected += 1;
      map.set(key, existing);
    }
    return Array.from(map.values()).sort((a, b) => a.date.localeCompare(b.date)).slice(-14);
  }, [filteredOrders]);

  const ordersByCategory = useMemo(() => {
    const map = new Map<string, { category: string; ordered: number; collected: number }>();
    for (const order of filteredOrders) {
      if (order.status === 'cancelled') continue;
      for (const item of order.order_items ?? []) {
        const cat = menuCategoryById.get(item.food_item_id) ?? 'Other';
        const existing = map.get(cat) ?? { category: cat, ordered: 0, collected: 0 };
        existing.ordered += Number(item.quantity);
        if (order.status === 'collected') {
          existing.collected += Number(item.quantity);
        }
        map.set(cat, existing);
      }
    }
    return Array.from(map.values()).sort((a, b) => b.ordered - a.ordered);
  }, [filteredOrders, menuCategoryById]);

  const popularItems = useMemo(() => {
    const map = new Map<string, { name: string; ordered: number; collected: number }>();
    for (const order of filteredOrders) {
      if (order.status === 'cancelled') continue;
      for (const item of order.order_items ?? []) {
        const existing = map.get(item.item_name) ?? {
          name: item.item_name,
          ordered: 0,
          collected: 0,
        };
        existing.ordered += Number(item.quantity);
        if (order.status === 'collected') {
          existing.collected += Number(item.quantity);
        }
        map.set(item.item_name, existing);
      }
    }
    return Array.from(map.values())
      .sort((a, b) => b.ordered - a.ordered)
      .slice(0, 8);
  }, [filteredOrders]);

  if (loading) return <PageLoader label="Calculating operational analytics..." />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#29183D] sm:text-3xl">
            Demand Analytics
          </h1>
          <p className="mt-1 text-sm text-[#4C3766]">
            Calculated directly from live Supabase order records to monitor demand and collection
            patterns.
          </p>
        </div>

        <div className="inline-flex gap-1 rounded-xl bg-[#C9B7DD] p-1 self-start">
          {([
            ['today', 'Today'],
            ['7d', '7 Days'],
            ['30d', '30 Days'],
            ['all', 'All Time'],
          ] as [DateRange, string][]).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setRange(key)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                range === key ? 'bg-[#C9B7DD] text-[#43206F] shadow-sm' : 'text-[#4C3766] hover:text-[#43206F]'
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

      {/* Disclaimer */}
      <div className="flex items-start gap-2.5 rounded-xl border border-[#B7A0D1] bg-[#C9B7DD] px-4 py-3 text-xs leading-relaxed text-[#4C3766]">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#6336A5]" />
        <span>
          Uncollected orders are tracked to help staff review pickup patterns and potential food
          wastage risks. An uncollected order does not automatically mean food was wasted.
        </span>
      </div>

      {filteredOrders.length === 0 ? (
        <EmptyState
          icon={BarChart3}
          title="Insufficient order data"
          description="No orders were recorded in the selected date range. Charts will appear automatically once orders exist in Supabase."
        />
      ) : (
        <>
          {/* Summary Stats */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-6">
            {[
              { label: 'Total Orders', value: summary.total, tone: 'text-[#43206F]' },
              { label: 'Collected', value: summary.collected, tone: 'text-[#15803D]' },
              { label: 'Not Collected', value: summary.notCollected, tone: 'text-[#DC2626]' },
              { label: 'Cancelled', value: summary.cancelled, tone: 'text-[#4C3766]' },
              { label: 'Units Ordered', value: summary.orderedQty, tone: 'text-[#29183D]' },
              { label: 'Units Collected', value: summary.collectedQty, tone: 'text-[#15803D]' },
            ].map((stat) => (
              <div key={stat.label} className="rounded-2xl border border-[#B7A0D1] bg-[#C9B7DD] p-4">
                <p className="text-xs font-medium text-[#4C3766]">{stat.label}</p>
                <p className={`mt-1.5 font-mono text-2xl font-bold tabular-nums ${stat.tone}`}>
                  {stat.value}
                </p>
              </div>
            ))}
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <section className="rounded-2xl border border-[#B7A0D1] bg-[#C9B7DD] p-5">
              <h2 className="text-base font-bold text-[#29183D]">Orders by Date</h2>
              <p className="mt-0.5 text-xs text-[#4C3766]">
                Total orders vs collected and uncollected counts.
              </p>
              <div className="mt-4 h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={ordersByDate} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#B7A0D1" />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#4C3766' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#4C3766' }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#C9B7DD',
                        borderRadius: '12px',
                        border: '1px solid #B7A0D1',
                        color: '#29183D',
                        fontSize: '12px',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Bar dataKey="orders" name="Total" fill="#6336A5" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="collected" name="Collected" fill="#43206F" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="uncollected" name="Not Collected" fill="#DDAA38" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="rounded-2xl border border-[#B7A0D1] bg-[#C9B7DD] p-5">
              <h2 className="text-base font-bold text-[#29183D]">Quantities by Category</h2>
              <p className="mt-0.5 text-xs text-[#4C3766]">
                Ordered portions vs collected portions (excludes cancelled).
              </p>
              <div className="mt-4 h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={ordersByCategory} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#B7A0D1" />
                    <XAxis dataKey="category" tick={{ fontSize: 11, fill: '#4C3766' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#4C3766' }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#C9B7DD',
                        borderRadius: '12px',
                        border: '1px solid #B7A0D1',
                        color: '#29183D',
                        fontSize: '12px',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Bar dataKey="ordered" name="Ordered" fill="#6336A5" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="collected" name="Collected" fill="#43206F" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
          </div>

          {/* Popular Items Table */}
          <section className="rounded-2xl border border-[#B7A0D1] bg-[#C9B7DD] p-5">
            <h2 className="text-base font-bold text-[#29183D]">
              Popular Food Items (Ordered vs Collected)
            </h2>
            {popularItems.length === 0 ? (
              <p className="mt-3 text-sm text-[#4C3766]">No non-cancelled item records yet.</p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#B7A0D1] text-xs font-semibold text-[#4C3766]">
                      <th className="py-2.5 pr-4">Dish</th>
                      <th className="px-4 py-2.5 text-right">Ordered Qty</th>
                      <th className="px-4 py-2.5 text-right">Collected Qty</th>
                      <th className="py-2.5 pl-4 text-right">Collection Share</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0EAF7]">
                    {popularItems.map((item) => {
                      const share =
                        item.ordered > 0 ? Math.round((item.collected / item.ordered) * 100) : 0;
                      return (
                        <tr key={item.name}>
                          <td className="py-3 pr-4 font-medium text-[#29183D]">{item.name}</td>
                          <td className="px-4 py-3 text-right font-mono text-[#29183D] tabular-nums">
                            {item.ordered}
                          </td>
                          <td className="px-4 py-3 text-right font-mono text-[#15803D] tabular-nums">
                            {item.collected}
                          </td>
                          <td className="py-3 pl-4 text-right font-mono text-[#4C3766] tabular-nums">
                            {share}%
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
