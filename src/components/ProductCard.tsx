/**
 * Tarjeta de plato luminosa, alegre y con micro-interacciones fluidas:
 * - Entrada en viewport suave (opacity + y)
 * - Hover/tap táctil tipo app nativa + zoom sutil en la fotografía real
 * - Pop animado al marcar favorito o sumar al pedido
 */
import React from 'react';
import {Heart, Plus} from 'lucide-react';
import {motion} from 'motion/react';
import type {Category, Product} from '../types/menu';
import {formatPrice, getProductPriceRange} from '../utils/format';
import {DishImage} from './DishImage';
import {ProteinIcon} from './ProteinIcons';

interface ProductCardProps {
  product: Product;
  category: Category;
  isFavorite: boolean;
  cartCount: number;
  index?: number;
  onSelect: () => void;
  onQuickAdd: () => void;
  onToggleFavorite: () => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  category,
  isFavorite,
  cartCount,
  index = 0,
  onSelect,
  onQuickAdd,
  onToggleFavorite,
}) => {
  const {min, max} = getProductPriceRange(product);
  const priceLabel =
    min !== max ? `${formatPrice(min)} – ${formatPrice(max)}` : formatPrice(min);
  const hasRequiredOptions = product.optionGroups.some((g) => g.required);
  const isLongDesc = product.description.length > 78;

  return (
    <motion.article
      layout="position"
      initial={{opacity: 0, y: 16}}
      whileInView={{opacity: 1, y: 0}}
      viewport={{once: true, amount: 0.08}}
      transition={{
        duration: 0.3,
        delay: Math.min(index * 0.045, 0.22),
        ease: [0.16, 1, 0.3, 1],
      }}
      whileHover={product.available ? {y: -2} : undefined}
      whileTap={product.available ? {scale: 0.985} : undefined}
      className={`group relative rounded-2xl bg-white dark:bg-[#34362B] border p-3.5 transition-shadow ${
        product.available
          ? product.popular
            ? 'border-[#F7922A]/35 dark:border-[#F7922A]/30 shadow-[0_6px_20px_rgba(247,146,42,0.1)] hover:shadow-[0_10px_28px_rgba(31,31,27,0.14)]'
            : 'border-[#1F1F1B]/8 dark:border-[#D9DAD0]/12 shadow-[0_4px_16px_rgba(31,31,27,0.06)] hover:shadow-[0_10px_28px_rgba(31,31,27,0.12)]'
          : 'border-[#1F1F1B]/8 dark:border-[#D9DAD0]/12 opacity-60 grayscale-[40%]'
      }`}
    >
      <div className="flex gap-3.5 items-start">
        {/* Fotografía real del plato + botón favorito animado */}
        <div className="relative shrink-0">
          <button
            type="button"
            onClick={onSelect}
            className="block rounded-2xl overflow-hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4FA33A] cursor-pointer"
            aria-label={`Ver detalle de ${product.name}`}
          >
            <DishImage
              src={product.image}
              alt={product.name}
              className="w-24 h-24 sm:w-26 sm:h-26 rounded-2xl shadow-xs"
              imgClassName="group-hover:scale-108 transition-transform duration-300"
            />
          </button>
          <motion.button
            type="button"
            whileTap={{scale: 0.8}}
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavorite();
            }}
            aria-label={isFavorite ? 'Quitar de favoritos' : 'Guardar en favoritos'}
            className="absolute -top-2 -left-2 min-w-[38px] min-h-[38px] flex items-center justify-center rounded-full bg-white dark:bg-[#2A2B22] shadow-md border border-black/8 dark:border-white/15 cursor-pointer"
          >
            <motion.span
              key={isFavorite ? 'fav-on' : 'fav-off'}
              initial={false}
              animate={isFavorite ? {scale: [1, 1.38, 1]} : {scale: 1}}
              transition={{duration: 0.28}}
              className="inline-flex"
            >
              <Heart
                className={`w-4 h-4 transition-colors ${
                  isFavorite
                    ? 'fill-[#EE3C8C] text-[#EE3C8C]'
                    : 'text-[#8C8C82] dark:text-[#ABADA9]'
                }`}
              />
            </motion.span>
          </motion.button>
        </div>

        {/* Contenido textual */}
        <div
          onClick={onSelect}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onSelect();
            }
          }}
          className="flex-1 min-w-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#4FA33A] rounded-lg"
        >
          {/* Etiquetas unboxed tipográficas de alto contraste */}
          {(product.tags.length > 0 || !product.available || product.popular) && (
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-bold tracking-wide mb-0.5">
              {!product.available ? (
                <span className="text-[#DC2626] dark:text-[#FCA5A5] uppercase">
                  Agotado por hoy
                </span>
              ) : (
                <>
                  {product.popular && (
                    <span className="text-[#EA580C] dark:text-[#FDBA74]">
                      ★ Top de la casa
                    </span>
                  )}
                  {product.tags.map((tag, idx) => (
                    <React.Fragment key={tag}>
                      {(idx > 0 || product.popular) && (
                        <span aria-hidden="true" className="text-[#ABADA9]">
                          ·
                        </span>
                      )}
                      <span
                        className={
                          tag === 'Picante'
                            ? 'text-[#EA580C] dark:text-[#FDBA74]'
                            : tag === 'Especialidad de la casa'
                              ? 'text-[#EE3C8C] dark:text-[#F472B6]'
                              : tag === 'La más pedida'
                                ? 'text-[#4FA33A] dark:text-[#86EFAC]'
                                : 'text-[#0284C7] dark:text-[#3BB8E0]'
                        }
                      >
                        {tag}
                      </span>
                    </React.Fragment>
                  ))}
                </>
              )}
            </div>
          )}

          <h3 className="font-display text-[22px] leading-[1.06] text-[#1F1F1B] dark:text-[#F2F2EC] uppercase">
            {product.name}
          </h3>

          {/* Subtítulo manuscrito + íconos de proteína */}
          <div className="flex items-center flex-wrap gap-2 mt-0.5">
            {product.tagline && (
              <p className="font-script text-[14px] text-[#5A1E3B] dark:text-[#F7922A] leading-snug">
                {product.tagline}
              </p>
            )}
            {product.protein.length > 0 && (
              <span className="inline-flex items-center gap-1">
                {product.protein.map((p) => (
                  <ProteinIcon key={p} type={p} className="w-3.5 h-3.5" />
                ))}
              </span>
            )}
          </div>

          <p className="mt-1.5 text-sm leading-snug text-[#4A4A42] dark:text-[#D9DAD0]/85 line-clamp-2 selectable-text">
            {product.description}
          </p>
          {isLongDesc && (
            <span className="inline-block text-xs font-bold text-[#4FA33A] dark:text-[#86EFAC] mt-0.5">
              ver más
            </span>
          )}

          {/* Fila inferior: precio destacado y botón vivo animado */}
          <div className="mt-3 flex items-center justify-between gap-2">
            <div className="flex items-baseline gap-2">
              <span className="font-display text-2xl text-[#1F1F1B] dark:text-[#F2F2EC] tabular-nums tracking-wide">
                {priceLabel}
              </span>
              {hasRequiredOptions && product.available && (
                <span className="text-[11px] font-semibold text-[#6A6A60] dark:text-[#ABADA9]">
                  elige opción
                </span>
              )}
            </div>

            {product.available && (
              <motion.button
                key={`btn-${cartCount}`}
                type="button"
                initial={cartCount > 0 ? {scale: 0.9} : false}
                animate={{scale: 1}}
                whileHover={{scale: 1.04}}
                whileTap={{scale: 0.9}}
                transition={{type: 'spring', stiffness: 420, damping: 22}}
                onClick={(e) => {
                  e.stopPropagation();
                  onQuickAdd();
                }}
                style={{
                  background: category.color,
                  color: category.textColor || '#FFFFFF',
                }}
                aria-label={
                  hasRequiredOptions
                    ? `Elegir opciones para ${product.name}`
                    : `Agregar ${product.name} al pedido`
                }
                className="min-w-[44px] min-h-[44px] px-3.5 rounded-xl flex items-center justify-center gap-1.5 font-bold text-xs shadow-sm cursor-pointer"
              >
                <Plus className="w-4 h-4 stroke-[2.8]" />
                <span>
                  {cartCount > 0
                    ? `Sumar (${cartCount})`
                    : hasRequiredOptions
                      ? 'Elegir'
                      : '¡Lo quiero!'}
                </span>
              </motion.button>
            )}
          </div>
        </div>
      </div>
    </motion.article>
  );
};
