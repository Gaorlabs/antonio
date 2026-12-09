/**
 * Mini-sheet de upsell tras agregar un plato principal:
 * "¿Agregas papas fritas / arroz / ensalada?" con agregado en 1 toque.
 */
import React from 'react';
import {AnimatePresence, motion} from 'motion/react';
import {Check, Plus, X} from 'lucide-react';
import {useAppStore} from '../store/useAppStore';
import {formatPrice} from '../utils/format';

export const UpsellSheet: React.FC = () => {
  const upsellVisible = useAppStore((s) => s.upsellVisible);
  const upsellSourceName = useAppStore((s) => s.upsellSourceName);
  const products = useAppStore((s) => s.products);
  const cart = useAppStore((s) => s.cart);
  const addToCart = useAppStore((s) => s.addToCart);
  const closeUpsell = useAppStore((s) => s.closeUpsell);

  const extras = products.filter(
    (p) => p.categoryId === 'guarniciones-extras' && p.available
  );

  if (extras.length === 0) return null;

  return (
    <AnimatePresence>
      {upsellVisible && (
        <motion.div
          initial={{opacity: 0, y: 60}}
          animate={{opacity: 1, y: 0}}
          exit={{opacity: 0, y: 60}}
          transition={{duration: 0.22, ease: [0.16, 1, 0.3, 1]}}
          className="fixed bottom-[76px] left-1/2 -translate-x-1/2 z-40 w-[calc(100%-24px)] max-w-[456px] rounded-2xl bg-[#2A2B22] text-[#F2F2EC] shadow-2xl border border-[#4FA33A]/40 p-3.5"
        >
          <div className="flex items-start justify-between gap-2 mb-2.5">
            <div>
              <p className="text-xs font-semibold text-[#86EFAC]">
                Agregado: {upsellSourceName}
              </p>
              <h4 className="font-display text-lg tracking-wide mt-0.5">
                ¿Agregas guarnición extra?
              </h4>
            </div>
            <button
              type="button"
              onClick={closeUpsell}
              aria-label="Cerrar sugerencia"
              className="min-w-[36px] min-h-[36px] rounded-full hover:bg-white/10 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {extras.map((extra) => {
              const inCartCount = cart
                .filter((c) => c.productId === extra.id)
                .reduce((acc, c) => acc + c.quantity, 0);

              return (
                <button
                  key={extra.id}
                  type="button"
                  onClick={() =>
                    addToCart({
                      product: extra,
                      selectedOptions: [],
                      note: '',
                      quantity: 1,
                      triggerUpsell: false,
                    })
                  }
                  className="min-h-[56px] p-2 rounded-xl bg-[#35372C] hover:bg-[#3F4134] border border-white/10 text-left flex flex-col justify-between cursor-pointer active:scale-95 transition-transform"
                >
                  <span className="text-xs font-semibold leading-tight line-clamp-2">
                    {extra.name}
                  </span>
                  <span className="mt-1 flex items-center justify-between text-xs font-bold text-[#86EFAC] tabular-nums">
                    <span>{formatPrice(extra.price)}</span>
                    {inCartCount > 0 ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      <Plus className="w-3.5 h-3.5" />
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
