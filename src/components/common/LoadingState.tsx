import { Loader2 } from 'lucide-react';

export function PageLoader({ label = 'Loading...' }: { label?: string }) {
  return (
    <div className="flex min-h-[320px] flex-col items-center justify-center gap-3 text-sm text-[#5B4E73]">
      <Loader2 className="h-6 w-6 animate-spin text-[#6D28D9]" />
      <span>{label}</span>
    </div>
  );
}

export function CardGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="overflow-hidden rounded-2xl border border-[#E8E1F2] bg-white"
        >
          <div className="aspect-[4/3] w-full animate-pulse bg-[#F3E8FF]/60" />
          <div className="space-y-3 p-4">
            <div className="h-3 w-20 animate-pulse rounded bg-[#F3E8FF]" />
            <div className="h-5 w-2/3 animate-pulse rounded bg-[#EDE9F5]" />
            <div className="h-3.5 w-full animate-pulse rounded bg-[#FAF8FD]" />
            <div className="flex items-center justify-between pt-2">
              <div className="h-5 w-16 animate-pulse rounded bg-[#EDE9F5]" />
              <div className="h-9 w-28 animate-pulse rounded-xl bg-[#F3E8FF]" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
