export const ORIGINAL_LOGO_SRC = '/assets/aistudio/new_logo_c2a29daa.png';

interface CircularLogoProps {
  className?: string;
  alt?: string;
  glow?: boolean;
}

/**
 * Displays the user's original unmodified gold-and-black circular Smart Campus
 * Canteen logo inside a circular frame without filters, recoloring, cropping,
 * or distortion.
 */
export function CircularLogo({
  className = 'h-11 w-11',
  alt = 'Smart Campus Canteen logo',
  glow = false,
}: CircularLogoProps) {
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-black ${
        glow
          ? 'ring-2 ring-[#DDAA38]/70 shadow-[0_18px_48px_-12px_rgba(31,16,53,0.72),0_0_30px_-8px_rgba(221,170,56,0.48)]'
          : 'ring-1 ring-[#DDAA38]/60 shadow-[0_4px_14px_-4px_rgba(31,16,53,0.45)]'
      } ${className}`}
    >
      <img
        src={ORIGINAL_LOGO_SRC}
        alt={alt}
        className="h-full w-full object-contain select-none"
      />
    </span>
  );
}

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
      <CircularLogo className={SIZE_CLASSES[size]} />
      {!compact && (
        <span
          className={`font-[var(--font-display)] font-bold tracking-tight ${
            stacked ? 'flex flex-col leading-[1.08]' : 'text-[17px]'
          }`}
        >
          {stacked ? (
            <>
              <span className={`text-[15px] ${inverted ? 'text-[#F3ECFA]' : 'text-[#29183D]'}`}>
                Smart Campus
              </span>
              <span className={`text-[15px] ${inverted ? 'text-[#DDAA38]' : 'text-[#43206F]'}`}>
                Canteen
              </span>
            </>
          ) : (
            <span className={inverted ? 'text-[#F3ECFA]' : 'text-[#29183D]'}>
              Smart Campus{' '}
              <span className={inverted ? 'text-[#DDAA38]' : 'text-[#43206F]'}>Canteen</span>
            </span>
          )}
        </span>
      )}
    </span>
  );
}
