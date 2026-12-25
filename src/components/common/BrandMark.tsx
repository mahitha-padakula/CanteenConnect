interface BrandMarkProps {
  compact?: boolean;
  inverted?: boolean;
}

export function BrandMark({ compact = false, inverted = false }: BrandMarkProps) {
  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none">
      <span
        className={`flex h-9 w-9 items-center justify-center rounded-xl transition-transform ${
          inverted ? 'bg-white text-[#4C1D95]' : 'bg-[#6D28D9] text-white'
        }`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 13a8 8 0 0 1 16 0" />
          <path d="M2 15h20" />
          <path d="M12 5V3" />
          <path d="M6 19h12" />
        </svg>
      </span>
      {!compact && (
        <span
          className={`font-[var(--font-display)] text-[17px] font-bold tracking-tight ${
            inverted ? 'text-white' : 'text-[#1F1635]'
          }`}
        >
          Smart Campus Canteen
        </span>
      )}
    </span>
  );
}
