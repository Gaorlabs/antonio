/**
 * Gesto nativo Pull-to-Refresh (deslizar hacia abajo al inicio de la vista)
 * para recargar la carta y la página tanto en navegadores móviles como en PWA instalada.
 */
import React, {useEffect, useRef, useState} from 'react';
import {AnimatePresence, motion} from 'motion/react';
import {RefreshCw} from 'lucide-react';
import {triggerHaptic} from '../utils/format';

interface PullToRefreshProps {
  disabled?: boolean;
  onRefresh: () => Promise<void> | void;
  children: React.ReactNode;
}

const PULL_THRESHOLD = 64;
const MAX_PULL = 112;

export const PullToRefresh: React.FC<PullToRefreshProps> = ({
  disabled = false,
  onRefresh,
  children,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const startYRef = useRef<number | null>(null);
  const startXRef = useRef<number | null>(null);
  const pullingRef = useRef(false);
  const pullDistanceRef = useRef(0);
  const refreshingRef = useRef(false);
  const crossedThresholdRef = useRef(false);

  const [pullDistance, setPullDistance] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const getScrollTop = () =>
      window.scrollY ||
      document.documentElement.scrollTop ||
      document.body.scrollTop ||
      0;

    const resetPull = () => {
      startYRef.current = null;
      startXRef.current = null;
      pullingRef.current = false;
      crossedThresholdRef.current = false;
      pullDistanceRef.current = 0;
      setPullDistance(0);
    };

    const onTouchStart = (e: TouchEvent) => {
      if (disabled || refreshingRef.current || e.touches.length !== 1) return;
      if (getScrollTop() > 2) return;

      // No activar si hay un diálogo/sheet abierto encima
      const target = e.target as HTMLElement | null;
      if (target?.closest('[role="dialog"]')) return;

      startYRef.current = e.touches[0].clientY;
      startXRef.current = e.touches[0].clientX;
      pullingRef.current = false;
      crossedThresholdRef.current = false;
    };

    const onTouchMove = (e: TouchEvent) => {
      if (
        disabled ||
        refreshingRef.current ||
        startYRef.current === null ||
        startXRef.current === null
      ) {
        return;
      }

      if (getScrollTop() > 2 && !pullingRef.current) {
        startYRef.current = null;
        startXRef.current = null;
        return;
      }

      const touch = e.touches[0];
      const dy = touch.clientY - startYRef.current;
      const dx = touch.clientX - startXRef.current;

      // Si el usuario desliza horizontalmente (carrusel), cancelar pull-to-refresh
      if (!pullingRef.current && Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 8) {
        resetPull();
        return;
      }

      if (dy > 10 && Math.abs(dy) > Math.abs(dx) * 1.15) {
        pullingRef.current = true;
        if (e.cancelable) {
          e.preventDefault();
        }
        // Resistencia elástica suave estilo iOS / Android
        const damped = Math.min(MAX_PULL, Math.pow(dy - 10, 0.85) * 1.35);
        pullDistanceRef.current = damped;
        setPullDistance(damped);

        if (damped >= PULL_THRESHOLD && !crossedThresholdRef.current) {
          crossedThresholdRef.current = true;
          triggerHaptic(10);
        } else if (damped < PULL_THRESHOLD) {
          crossedThresholdRef.current = false;
        }
      } else if (pullingRef.current && dy <= 0) {
        resetPull();
      }
    };

    const onTouchEnd = () => {
      if (!pullingRef.current) {
        startYRef.current = null;
        startXRef.current = null;
        return;
      }

      const finalPull = pullDistanceRef.current;
      if (finalPull >= PULL_THRESHOLD && !refreshingRef.current) {
        refreshingRef.current = true;
        setIsRefreshing(true);
        setPullDistance(58);
        triggerHaptic([12, 20]);
        Promise.resolve(onRefresh()).catch(() => {
          refreshingRef.current = false;
          setIsRefreshing(false);
          resetPull();
        });
      } else {
        resetPull();
      }
    };

    el.addEventListener('touchstart', onTouchStart, {passive: true});
    el.addEventListener('touchmove', onTouchMove, {passive: false});
    el.addEventListener('touchend', onTouchEnd, {passive: true});
    el.addEventListener('touchcancel', resetPull, {passive: true});

    return () => {
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchmove', onTouchMove);
      el.removeEventListener('touchend', onTouchEnd);
      el.removeEventListener('touchcancel', resetPull);
    };
  }, [disabled, onRefresh]);

  const readyToReload = pullDistance >= PULL_THRESHOLD;
  const showIndicator = pullDistance > 8 || isRefreshing;

  return (
    <div ref={containerRef} className="relative flex-1 flex flex-col">
      {/* Indicador elástico Pull-to-Refresh */}
      <AnimatePresence>
        {showIndicator && (
          <motion.div
            initial={{opacity: 0, y: -16, scale: 0.9}}
            animate={{
              opacity: isRefreshing ? 1 : Math.min(1, pullDistance / 36),
              y: isRefreshing ? 12 : Math.max(-8, pullDistance - 44),
              scale: readyToReload || isRefreshing ? 1 : 0.94,
            }}
            exit={{opacity: 0, y: -16, scale: 0.9}}
            transition={{duration: 0.14}}
            aria-live="polite"
            className="pointer-events-none fixed top-14 left-1/2 -translate-x-1/2 z-40 print:hidden"
          >
            <div
              className={`px-3.5 py-2 rounded-full shadow-lg border text-xs font-bold flex items-center gap-2 transition-colors ${
                readyToReload || isRefreshing
                  ? 'bg-[#4FA33A] text-white border-white/25'
                  : 'bg-[#2A2B22] text-[#F2F2EC] border-white/15'
              }`}
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`}
                style={
                  !isRefreshing
                    ? {transform: `rotate(${Math.round((pullDistance / PULL_THRESHOLD) * 220)}deg)`}
                    : undefined
                }
              />
              <span>
                {isRefreshing
                  ? 'Recargando carta...'
                  : readyToReload
                    ? 'Suelta para actualizar'
                    : 'Jala para actualizar'}
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Desplazamiento elástico sutil del contenido */}
      <div
        className="flex-1 flex flex-col"
        style={{
          transform:
            pullDistance > 0
              ? `translate3d(0, ${Math.round(pullDistance * 0.45)}px, 0)`
              : undefined,
          transition: pullDistance === 0 ? 'transform 220ms cubic-bezier(0.16, 1, 0.3, 1)' : undefined,
        }}
      >
        {children}
      </div>
    </div>
  );
};
