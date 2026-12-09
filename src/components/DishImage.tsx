/**
 * Imagen de plato con aspect-ratio fijo, carga inmediata y respaldo estilizado
 * si ocurre algún error de red, reseteándose automáticamente cuando cambia src.
 */
import React, {useEffect, useState} from 'react';
import {UtensilsCrossed} from 'lucide-react';

interface DishImageProps {
  src: string;
  alt: string;
  className?: string;
  imgClassName?: string;
  priority?: boolean;
}

export const DishImage: React.FC<DishImageProps> = ({
  src,
  alt,
  className = 'w-24 h-24 rounded-2xl',
  imgClassName = '',
  priority = false,
}) => {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  if (!src || hasError) {
    return (
      <div
        className={`${className} bg-[#FFF1E6] text-[#F7922A] flex flex-col items-center justify-center shrink-0 overflow-hidden border border-[#F7922A]/20`}
        role="img"
        aria-label={alt}
      >
        <UtensilsCrossed className="w-7 h-7" />
      </div>
    );
  }

  return (
    <div
      className={`${className} relative bg-gradient-to-br from-[#F4EFE4] to-[#E9E2D2] dark:from-[#2C2D23] dark:to-[#22231B] overflow-hidden shrink-0 border border-black/8 dark:border-white/10`}
    >
      <img
        src={src}
        alt={alt}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        onError={() => setHasError(true)}
        className={`w-full h-full object-cover ${imgClassName}`}
      />
    </div>
  );
};
