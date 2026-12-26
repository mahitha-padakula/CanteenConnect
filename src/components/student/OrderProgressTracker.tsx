import { Check, AlertTriangle, XCircle } from 'lucide-react';
import type { OrderStatus } from '@/src/types/database';

const STEPS: { key: OrderStatus; label: string; description: string }[] = [
  { key: 'placed', label: 'Placed', description: 'Order received' },
  { key: 'accepted', label: 'Accepted', description: 'Confirmed by kitchen' },
  { key: 'preparing', label: 'Preparing', description: 'Being cooked fresh' },
  { key: 'ready', label: 'Ready for Collection', description: 'Pick up at counter' },
  { key: 'collected', label: 'Collected', description: 'Handed over' },
];

export function OrderProgressTracker({
  status,
  cancellationReason,
}: {
  status: OrderStatus;
  cancellationReason?: string | null;
}) {
  if (status === 'cancelled') {
    return (
      <div className="rounded-2xl border border-[#FECACA] bg-[#FEF2F2] p-5">
        <div className="flex items-start gap-3">
          <XCircle className="mt-0.5 h-6 w-6 shrink-0 text-[#DC2626]" />
          <div>
            <h3 className="text-base font-bold text-[#991B1B]">Order Cancelled</h3>
            <p className="mt-1 text-sm text-[#7F1D1D]">
              {cancellationReason
                ? `Reason: ${cancellationReason}`
                : 'This order was cancelled before preparation began.'}
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (status === 'not_collected') {
    return (
      <div className="rounded-2xl border border-[#FECACA] bg-[#FEF2F2] p-5">
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 h-6 w-6 shrink-0 text-[#DC2626]" />
          <div>
            <h3 className="text-base font-bold text-[#991B1B]">Marked as Not Collected</h3>
            <p className="mt-1 text-sm text-[#7F1D1D]">
              This order was prepared and marked ready, then recorded as not collected at the counter.
              Please speak with canteen staff if you have any questions.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const currentIdx = Math.max(0, STEPS.findIndex((step) => step.key === status));

  return (
    <div className="w-full">
      {/* Desktop horizontal tracker */}
      <ol className="hidden grid-cols-5 gap-2 md:grid" aria-label="Order progress">
        {STEPS.map((step, idx) => {
          const isCompleted = idx < currentIdx || (status === 'collected' && idx === currentIdx);
          const isCurrent = idx === currentIdx && status !== 'collected';
          return (
            <li key={step.key} className="relative flex flex-col items-center text-center">
              {idx < STEPS.length - 1 && (
                <div
                  className={`absolute left-1/2 top-4 h-0.5 w-full ${
                    idx < currentIdx ? 'bg-[#6336A5]' : 'bg-[#E8E1F2]'
                  }`}
                  aria-hidden="true"
                />
              )}
              <span
                className={`relative z-10 flex h-8 w-8 items-center justify-center rounded-full border-2 text-xs font-bold transition-colors ${
                  isCompleted
                    ? 'border-[#6336A5] bg-[#6336A5] text-white'
                    : isCurrent
                    ? status === 'ready'
                      ? 'border-[#15803D] bg-[#15803D] text-white ring-4 ring-[#DCFCE7]'
                      : 'border-[#6336A5] bg-[#C9B7DD] text-[#6336A5] ring-4 ring-[#B7A0D1]'
                    : 'border-[#B7A0D1] bg-[#C9B7DD] text-[#9689AD]'
                }`}
              >
                {isCompleted ? <Check className="h-4 w-4" /> : idx + 1}
              </span>
              <span
                className={`mt-2.5 text-xs font-semibold ${
                  isCurrent
                    ? status === 'ready'
                      ? 'text-[#15803D]'
                      : 'text-[#43206F]'
                    : isCompleted
                    ? 'text-[#29183D]'
                    : 'text-[#7B6E94]'
                }`}
              >
                {step.label}
              </span>
              <span className="mt-0.5 text-[11px] text-[#7B6E94]">{step.description}</span>
            </li>
          );
        })}
      </ol>

      {/* Mobile vertical tracker */}
      <ol className="space-y-4 md:hidden" aria-label="Order progress">
        {STEPS.map((step, idx) => {
          const isCompleted = idx < currentIdx || (status === 'collected' && idx === currentIdx);
          const isCurrent = idx === currentIdx && status !== 'collected';
          return (
            <li key={step.key} className="relative flex items-start gap-3.5">
              {idx < STEPS.length - 1 && (
                <div
                  className={`absolute left-[13px] top-7 h-[calc(100%+4px)] w-0.5 ${
                    idx < currentIdx ? 'bg-[#6336A5]' : 'bg-[#E8E1F2]'
                  }`}
                  aria-hidden="true"
                />
              )}
              <span
                className={`relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 text-xs font-bold ${
                  isCompleted
                    ? 'border-[#6336A5] bg-[#6336A5] text-white'
                    : isCurrent
                    ? status === 'ready'
                      ? 'border-[#15803D] bg-[#15803D] text-white ring-4 ring-[#DCFCE7]'
                      : 'border-[#6336A5] bg-[#C9B7DD] text-[#6336A5] ring-4 ring-[#B7A0D1]'
                    : 'border-[#B7A0D1] bg-[#C9B7DD] text-[#9689AD]'
                }`}
              >
                {isCompleted ? <Check className="h-3.5 w-3.5" /> : idx + 1}
              </span>
              <div className="pt-0.5">
                <p
                  className={`text-sm font-semibold ${
                    isCurrent
                      ? status === 'ready'
                        ? 'text-[#15803D]'
                        : 'text-[#43206F]'
                      : isCompleted
                      ? 'text-[#29183D]'
                      : 'text-[#7B6E94]'
                  }`}
                >
                  {step.label}
                </p>
                <p className="text-xs text-[#7B6E94]">{step.description}</p>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
