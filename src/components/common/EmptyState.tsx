import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({ icon: Icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-[#B7A0D1] bg-[#C9B7DD] px-6 py-12 text-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[#C9B7DD] text-[#6336A5]">
        <Icon className="h-6 w-6" />
      </div>
      <h3 className="text-base font-semibold text-[#29183D]">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm leading-relaxed text-[#4C3766]">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
