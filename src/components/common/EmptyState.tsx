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
    <div className="flex flex-col items-center justify-center rounded-2xl border border-[#E8E1F2] bg-white px-6 py-12 text-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[#F3E8FF] text-[#6D28D9]">
        <Icon className="h-6 w-6" />
      </div>
      <h3 className="text-base font-semibold text-[#1F1635]">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm leading-relaxed text-[#5B4E73]">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
