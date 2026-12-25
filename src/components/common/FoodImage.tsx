import { useEffect, useState } from 'react';
import { isSafeUrl } from '@/src/utils/format';

const PLACEHOLDER_SRC = '/src/assets/images/menu_food_placeholder_1798135157167.jpg';

interface FoodImageProps {
  src: string | null | undefined;
  alt: string;
  className?: string;
}

export function FoodImage({ src, alt, className = 'h-full w-full object-cover' }: FoodImageProps) {
  const normalizedSrc = typeof src === 'string' ? src.trim() : '';
  const [failed, setFailed] = useState(false);

  // Reset error state whenever this component receives a different image URL
  useEffect(() => {
    setFailed(false);
  }, [normalizedSrc]);

  const validSrc = !failed && isSafeUrl(normalizedSrc) ? normalizedSrc : PLACEHOLDER_SRC;

  return (
    <img
      key={validSrc}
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
