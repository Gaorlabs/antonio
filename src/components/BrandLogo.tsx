/**
 * Logo principal de ANTONIO con slot editable en /public/brand/logo.svg
 * y ornamentos vegetales sutiles inspirados en la portada del PDF.
 */
import React, {useState} from 'react';

interface BrandLogoProps {
  className?: string;
  light?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  className = 'h-12 w-auto',
  light = true,
}) => {
  const [svgFailed, setSvgFailed] = useState(false);

  if (svgFailed) {
    return (
      <span
        className={`font-display tracking-wider select-none ${
          light ? 'text-[#D9DAD0]' : 'text-[#1F1F1B] dark:text-[#D9DAD0]'
        } ${className}`}
      >
        ANTONIO
      </span>
    );
  }

  return (
    <img
      src="/brand/logo.svg"
      alt="ANTONIO – Lomos & Costillas"
      onError={() => setSvgFailed(true)}
      className={`${className} ${
        light ? '' : 'brightness-[0.15] dark:brightness-100'
      } select-none object-contain`}
    />
  );
};

/** Ornamento fino de líneas vegetales para portada y cabeceras */
export const BotanicalSwirl: React.FC<{className?: string}> = ({className = ''}) => (
  <svg
    viewBox="0 0 180 110"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.6"
    className={className}
    aria-hidden="true"
  >
    <path d="M12 88 C38 86, 54 62, 82 54 C112 46, 134 62, 166 44" strokeLinecap="round" />
    <path d="M58 64 C42 40, 62 18, 92 24 C112 28, 114 48, 88 52" strokeLinecap="round" />
    <path d="M72 36 C82 32, 92 36, 94 44" strokeLinecap="round" />
    <circle cx="136" cy="24" r="6" />
    <circle cx="154" cy="18" r="3.5" />
    <circle cx="34" cy="38" r="4" />
  </svg>
);
