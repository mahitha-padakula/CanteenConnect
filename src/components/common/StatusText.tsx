import {
  CheckCircle2,
  Clock,
  Flame,
  PackageCheck,
  XCircle,
  AlertTriangle,
} from 'lucide-react';
import type { OrderStatus } from '@/src/types/database';
import { ORDER_STATUS_META } from '@/src/utils/format';

export function OrderStatusText({ status }: { status: OrderStatus }) {
  const meta = ORDER_STATUS_META[status] ?? ORDER_STATUS_META.placed;

  const Icon =
    status === 'placed'
      ? Clock
      : status === 'accepted'
      ? CheckCircle2
      : status === 'preparing'
      ? Flame
      : status === 'ready'
      ? PackageCheck
      : status === 'collected'
      ? CheckCircle2
      : status === 'not_collected'
      ? AlertTriangle
      : XCircle;

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap ${meta.colorClass}`}>
      <Icon className="h-3.5 w-3.5 shrink-0" />
      <span>{meta.label}</span>
    </span>
  );
}

export function PaymentStatusText({ status }: { status: 'pending' | 'paid' }) {
  if (status === 'paid') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#15803D] whitespace-nowrap">
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
        <span>Paid</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#B45309] whitespace-nowrap">
      <Clock className="h-3.5 w-3.5 shrink-0" />
      <span>Pending</span>
    </span>
  );
}
