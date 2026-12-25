import { useState } from 'react';
import { isSafeUrl } from '@/src/utils/format';

const PLACEHOLDER_SRC = '/src/assets/images/menu_food_placeholder_1798135157167.jpg';

interface FoodImageProps {
  src: string | null | undefined;
  alt: string;
  className?: string;
}

export function FoodImage({ src, alt, className = 'h-full w-full object-cover' }: FoodImageProps) {
  const [failed, setFailed] = useState(false);
  const validSrc = !failed && isSafeUrl(src) ? (src as string).trim() : PLACEHOLDER_SRC;

  return (
    <img
      src={validSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => {
        if (!failed) setFailed(true);
      }}
      className={className}
      loading="lazy"
    />
  );
}
