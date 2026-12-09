/**
 * Íconos pequeños de proteína fieles a la carta impresa (cerdo, cordero, pollo, lomo, trucha, cuy).
 */
import React from 'react';
import type {ProteinType} from '../types/menu';

const PROTEIN_LABELS: Record<ProteinType, string> = {
  cerdo: 'Cerdo',
  cordero: 'Cordero',
  pollo: 'Pollo',
  lomo: 'Lomo',
  trucha: 'Trucha',
  cuy: 'Cuy',
};

export const ProteinIcon: React.FC<{
  type: ProteinType;
  className?: string;
  showLabel?: boolean;
}> = ({type, className = 'w-4 h-4', showLabel = false}) => {
  const renderSvg = () => {
    switch (type) {
      case 'cerdo':
        return (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={className} aria-hidden="true">
            <circle cx="12" cy="13" r="6.5" />
            <path d="M7.5 8.5 5 5.5l4 .8M16.5 8.5 19 5.5l-4 .8" strokeLinecap="round" strokeLinejoin="round" />
            <ellipse cx="12" cy="14.5" rx="2.6" ry="1.8" />
            <circle cx="11" cy="14.5" r=".4" fill="currentColor" />
            <circle cx="13" cy="14.5" r=".4" fill="currentColor" />
          </svg>
        );
      case 'cordero':
        return (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={className} aria-hidden="true">
            <path d="M8 10a4 4 0 0 1 8 0c1.5.5 2 2 1.2 3.3A4.5 4.5 0 0 1 12 18a4.5 4.5 0 0 1-5.2-4.7C6 12 6.5 10.5 8 10Z" />
            <path d="M6.5 10.5C4.5 9.5 4 7.5 5.5 6.5M17.5 10.5c2-1 2.5-3 1-4" strokeLinecap="round" />
          </svg>
        );
      case 'pollo':
        return (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={className} aria-hidden="true">
            <path d="M13.5 6.5c2.2 0 4 1.8 4 4 0 1.4-.7 2.6-1.8 3.3L10 19.5a2 2 0 0 1-2.8-2.8l5.7-5.7a4 4 0 0 1 .6-4.5Z" />
            <circle cx="6.2" cy="18.2" r="1.2" />
            <circle cx="8" cy="20" r="1.2" />
          </svg>
        );
      case 'lomo':
        return (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={className} aria-hidden="true">
            <path d="M6 12c0-3.5 3.2-6 7.5-6 3 0 5.5 1.8 5.5 4.5 0 3.2-2.6 6.5-7 6.5-3.6 0-6-2-6-5Z" />
            <circle cx="14" cy="10.5" r="1.4" />
          </svg>
        );
      case 'trucha':
        return (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={className} aria-hidden="true">
            <path d="M3 12c3.2-4 8.5-4.5 13-1.5L21 8v8l-5-2.5C11.5 16.5 6.2 16 3 12Z" strokeLinejoin="round" />
            <circle cx="7.5" cy="11.5" r=".7" fill="currentColor" />
          </svg>
        );
      case 'cuy':
        return (
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={className} aria-hidden="true">
            <path d="M5 14c0-3.2 2.8-5.5 6.8-5.5 3.8 0 6.7 2 6.7 5 0 2.2-1.8 3.5-4.5 3.5H8.5C6.5 17 5 15.8 5 14Z" />
            <circle cx="15.5" cy="12" r=".7" fill="currentColor" />
            <path d="M12.5 8.5c.3-1.3 1.4-2 2.2-1.4" strokeLinecap="round" />
          </svg>
        );
    }
  };

  return (
    <span
      className="inline-flex items-center gap-1 text-[#52524A] dark:text-[#ABADA9]"
      title={PROTEIN_LABELS[type]}
    >
      {renderSvg()}
      {showLabel && <span className="text-xs font-medium">{PROTEIN_LABELS[type]}</span>}
    </span>
  );
};
