export const ORIGINAL_LOGO_SRC = '/assets/aistudio/logo_627ac232.jpg';

interface BrandMarkProps {
  compact?: boolean;
  inverted?: boolean;
  stacked?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

const SIZE_CLASSES: Record<NonNullable<BrandMarkProps['size']>, string> = {
  sm: 'h-9 w-9',
  md: 'h-11 w-11',
  lg: 'h-16 w-16',
};

export function BrandMark({
  compact = false,
  inverted = false,
  stacked = false,
  size = 'md',
}: BrandMarkProps) {
  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none">
      <img
        src={ORIGINAL_LOGO_SRC}
        alt="Smart Campus Canteen logo"
        className={`${SIZE_CLASSES[size]} shrink-0 rounded-lg bg-black object-contain`}
      />
      {!compact && (
        <span
          className={`font-[var(--font-display)] font-bold tracking-tight ${
            stacked ? 'flex flex-col leading-[1.08]' : 'text-[17px]'
          }`}
        >
          {stacked ? (
            <>
              <span className={`text-[15px] ${inverted ? 'text-white' : 'text-[#1F1635]'}`}>
                Smart Campus
              </span>
              <span className={`text-[15px] ${inverted ? 'text-[#DDAA38]' : 'text-[#4C1D95]'}`}>
                Canteen
              </span>
            </>
          ) : (
            <span className={inverted ? 'text-white' : 'text-[#1F1635]'}>
              Smart Campus{' '}
              <span className={inverted ? 'text-[#DDAA38]' : 'text-[#4C1D95]'}>Canteen</span>
            </span>
          )}
        </span>
      )}
    </span>
  );
}
