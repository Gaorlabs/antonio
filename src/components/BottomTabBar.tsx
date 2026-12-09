/**
 * Barra de navegación inferior fija estilo app nativa con indicador deslizante layoutId
 * y badge animado en el carrito.
 */
import React from 'react';
import {AnimatePresence, motion} from 'motion/react';
import {Info, Search, ShoppingBag, Utensils} from 'lucide-react';
import {MainTab, useAppStore} from '../store/useAppStore';

export const BottomTabBar: React.FC = () => {
  const activeTab = useAppStore((s) => s.activeTab);
  const setActiveTab = useAppStore((s) => s.setActiveTab);
  const cartCount = useAppStore((s) =>
    s.cart.reduce((sum, item) => sum + item.quantity, 0)
  );

  const tabs: Array<{
    id: MainTab;
    label: string;
    icon: React.ComponentType<{className?: string}>;
    badge?: number;
  }> = [
    {id: 'carta', label: 'Carta', icon: Utensils},
    {id: 'buscar', label: 'Buscar', icon: Search},
    {id: 'pedido', label: 'Pedido', icon: ShoppingBag, badge: cartCount},
    {id: 'info', label: 'Info', icon: Info},
  ];

  return (
    <nav
      aria-label="Navegación principal"
      className="fixed bottom-0 left-1/2 -translate-x-1/2 z-40 w-full max-w-[480px] bg-white/95 dark:bg-[#2A2B22]/95 backdrop-blur-md text-[#1F1F1B] dark:text-[#D9DAD0] border-t border-[#1F1F1B]/10 dark:border-white/10 shadow-[0_-4px_20px_rgba(0,0,0,0.06)] pb-safe"
    >
      <div className="grid grid-cols-4 h-16 items-center">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <motion.button
              key={tab.id}
              type="button"
              whileTap={{scale: 0.92}}
              onClick={() => setActiveTab(tab.id)}
              aria-current={active ? 'page' : undefined}
              className={`relative h-full min-h-[48px] flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-colors ${
                active
                  ? 'text-[#4FA33A]'
                  : 'text-[#6A6A60] dark:text-[#ABADA9] hover:text-[#1F1F1B] dark:hover:text-[#D9DAD0]'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="activeTabIndicator"
                  transition={{type: 'spring', stiffness: 450, damping: 32}}
                  className="absolute top-0 inset-x-5 h-0.5 rounded-full bg-[#4FA33A]"
                />
              )}

              <motion.div
                animate={{scale: active ? 1.08 : 1, y: active ? -1 : 0}}
                transition={{type: 'spring', stiffness: 400, damping: 24}}
                className="relative"
              >
                <Icon className={`w-[22px] h-[22px] ${active ? 'stroke-[2.5]' : 'stroke-[1.9]'}`} />
                <AnimatePresence>
                  {typeof tab.badge === 'number' && tab.badge > 0 && (
                    <motion.span
                      key={tab.badge}
                      initial={{scale: 0.5, opacity: 0}}
                      animate={{scale: [0.8, 1.22, 1], opacity: 1}}
                      exit={{scale: 0.4, opacity: 0}}
                      transition={{duration: 0.25}}
                      aria-label={`${tab.badge} productos en el pedido`}
                      className="absolute -top-1.5 -right-2.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#EE3C8C] text-white text-[10px] font-bold flex items-center justify-center tabular-nums shadow"
                    >
                      {tab.badge > 99 ? '99+' : tab.badge}
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.div>
              <span className="text-[11px] font-bold tracking-tight leading-none mt-0.5">
                {tab.label}
              </span>
            </motion.button>
          );
        })}
      </div>
    </nav>
  );
};
