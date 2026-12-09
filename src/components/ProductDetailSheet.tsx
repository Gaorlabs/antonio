/**
 * Bottom Sheet arrastrable de detalle de plato:
 * foto grande, descripción completa, modificadores obligatorios/opcionales con validación,
 * selector de cantidad, nota para cocina y botón sticky "Agregar S/ XX".
 */
import React, {useEffect, useMemo, useState} from 'react';
import {AnimatePresence, motion} from 'motion/react';
import {AlertCircle, Check, Heart, Minus, Plus, X} from 'lucide-react';
import {useSheetHistory} from '../hooks/useSheetHistory';
import {useAppStore} from '../store/useAppStore';
import type {Category, Product, SelectedOption} from '../types/menu';
import {formatPrice} from '../utils/format';
import {DishImage} from './DishImage';
import {ProteinIcon} from './ProteinIcons';

interface ProductDetailSheetProps {
  product: Product | null;
  category: Category | null;
  onClose: () => void;
}

export const ProductDetailSheet: React.FC<ProductDetailSheetProps> = ({
  product,
  category,
  onClose,
}) => {
  const addToCart = useAppStore((s) => s.addToCart);
  const favorites = useAppStore((s) => s.favorites);
  const toggleFavorite = useAppStore((s) => s.toggleFavorite);

  const [selections, setSelections] = useState<Record<string, string[]>>({});
  const [note, setNote] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [validationError, setValidationError] = useState<string | null>(null);

  useSheetHistory(!!product, onClose, 'product-detail');

  // Reiniciar estado al cambiar de plato
  useEffect(() => {
    if (!product) return;
    const defaults: Record<string, string[]> = {};
    for (const group of product.optionGroups) {
      defaults[group.id] = [];
    }
    setSelections(defaults);
    setNote('');
    setQuantity(1);
    setValidationError(null);
  }, [product]);

  const selectedOptionsList = useMemo<SelectedOption[]>(() => {
    if (!product) return [];
    const list: SelectedOption[] = [];
    for (const group of product.optionGroups) {
      const chosenIds = selections[group.id] || [];
      for (const optId of chosenIds) {
        const opt = group.options.find((o) => o.id === optId);
        if (opt) {
          list.push({
            groupId: group.id,
            groupLabel: group.label,
            optionId: opt.id,
            optionLabel: opt.label,
            priceDelta: opt.priceDelta,
          });
        }
      }
    }
    return list;
  }, [product, selections]);

  const unitPrice = useMemo(() => {
    if (!product) return 0;
    const extras = selectedOptionsList.reduce((acc, o) => acc + o.priceDelta, 0);
    return product.price + extras;
  }, [product, selectedOptionsList]);

  const missingRequiredGroup = useMemo(() => {
    if (!product) return null;
    for (const group of product.optionGroups) {
      if (group.required) {
        const count = (selections[group.id] || []).length;
        if (count < Math.max(1, group.min)) {
          return group;
        }
      }
    }
    return null;
  }, [product, selections]);

  const handleToggleOption = (groupId: string, optionId: string, max: number) => {
    setValidationError(null);
    setSelections((prev) => {
      const current = prev[groupId] || [];
      if (max === 1) {
        return {...prev, [groupId]: [optionId]};
      }
      if (current.includes(optionId)) {
        return {...prev, [groupId]: current.filter((id) => id !== optionId)};
      }
      if (current.length >= max) {
        return {...prev, [groupId]: [...current.slice(1), optionId]};
      }
      return {...prev, [groupId]: [...current, optionId]};
    });
  };

  const handleConfirm = () => {
    if (!product || !product.available) return;
    if (missingRequiredGroup) {
      setValidationError(`Por favor selecciona una opción en "${missingRequiredGroup.label}".`);
      return;
    }
    addToCart({
      product,
      selectedOptions: selectedOptionsList,
      note,
      quantity,
    });
    onClose();
  };

  const isFav = product ? favorites.includes(product.id) : false;

  return (
    <AnimatePresence>
      {product && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
          {/* Fondo oscuro */}
          <motion.div
            initial={{opacity: 0}}
            animate={{opacity: 1}}
            exit={{opacity: 0}}
            transition={{duration: 0.2}}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
          />

          {/* Contenedor arrastrable */}
          <motion.div
            initial={{y: '100%'}}
            animate={{y: 0}}
            exit={{y: '100%'}}
            transition={{type: 'spring', damping: 30, stiffness: 340}}
            drag="y"
            dragConstraints={{top: 0, bottom: 0}}
            dragElastic={{top: 0, bottom: 0.45}}
            onDragEnd={(_, info) => {
              if (info.offset.y > 110 || info.velocity.y > 500) {
                onClose();
              }
            }}
            role="dialog"
            aria-modal="true"
            aria-label={product.name}
            className="relative z-10 w-full max-w-[480px] max-h-[90dvh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-[#F2F2EC] dark:bg-[#2A2B22] text-[#1F1F1B] dark:text-[#D9DAD0] shadow-2xl overflow-hidden"
          >
            {/* Tirador de arrastre */}
            <div className="pt-2.5 pb-1 flex justify-center shrink-0">
              <div className="w-11 h-1.5 rounded-full bg-[#ABADA9]/70" />
            </div>

            {/* Botones superiores */}
            <div className="absolute top-3 right-3 z-20 flex items-center gap-2">
              <button
                type="button"
                onClick={() => toggleFavorite(product.id)}
                aria-label={isFav ? 'Quitar de favoritos' : 'Guardar en favoritos'}
                className="min-w-[44px] min-h-[44px] rounded-full bg-[#F2F2EC]/90 dark:bg-[#1F1F1B]/80 backdrop-blur-md flex items-center justify-center shadow cursor-pointer"
              >
                <Heart
                  className={`w-5 h-5 ${
                    isFav ? 'fill-[#EE3C8C] text-[#EE3C8C]' : 'text-[#1F1F1B] dark:text-[#D9DAD0]'
                  }`}
                />
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Cerrar detalle del plato"
                className="min-w-[44px] min-h-[44px] rounded-full bg-[#F2F2EC]/90 dark:bg-[#1F1F1B]/80 backdrop-blur-md flex items-center justify-center shadow cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Cuerpo scrollable */}
            <div className="flex-1 overflow-y-auto px-4 pb-6">
              <DishImage
                src={product.image}
                alt={product.name}
                className="w-full aspect-[4/3] rounded-2xl mt-1"
              />

              <div className="mt-4">
                {category && (
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#52524A] dark:text-[#ABADA9]">
                    {category.name}
                  </p>
                )}
                <h2 className="font-display text-3xl leading-tight text-[#1F1F1B] dark:text-[#F2F2EC] mt-0.5">
                  {product.name}
                </h2>
                {product.tagline && (
                  <p className="font-script text-lg text-[#52524A] dark:text-[#D9DAD0]/85 mt-0.5">
                    {product.tagline}
                  </p>
                )}

                {product.protein.length > 0 && (
                  <div className="flex flex-wrap items-center gap-3 mt-2.5">
                    {product.protein.map((p) => (
                      <ProteinIcon key={p} type={p} className="w-4 h-4" showLabel />
                    ))}
                  </div>
                )}

                <p className="mt-3 text-[15px] leading-relaxed text-[#3D3D35] dark:text-[#D9DAD0]/90 selectable-text">
                  {product.description}
                </p>
              </div>

              {/* Grupos de modificadores / opciones */}
              {product.optionGroups.length > 0 && (
                <div className="mt-6 space-y-5">
                  {product.optionGroups.map((group) => {
                    const selectedForGroup = selections[group.id] || [];
                    const isIncomplete =
                      group.required && selectedForGroup.length < Math.max(1, group.min);

                    return (
                      <fieldset
                        key={group.id}
                        className="rounded-2xl bg-[#E5E6DD] dark:bg-[#34362B] p-3.5 border border-[#1F1F1B]/8 dark:border-[#D9DAD0]/10"
                      >
                        <div className="flex items-center justify-between gap-2 mb-2.5">
                          <legend className="font-display text-xl tracking-wide text-[#1F1F1B] dark:text-[#F2F2EC]">
                            {group.label}
                          </legend>
                          <span
                            className={`text-xs font-semibold px-2 py-0.5 rounded-md ${
                              group.required
                                ? isIncomplete
                                  ? 'bg-[#5A1E3B] text-white'
                                  : 'bg-[#4FA33A] text-white'
                                : 'text-[#52524A] dark:text-[#ABADA9]'
                            }`}
                          >
                            {group.required
                              ? isIncomplete
                                ? 'Obligatorio · Elige 1'
                                : 'Listo'
                              : 'Opcional'}
                          </span>
                        </div>

                        <div className="space-y-2">
                          {group.options.map((option) => {
                            const checked = selectedForGroup.includes(option.id);
                            return (
                              <button
                                key={option.id}
                                type="button"
                                onClick={() =>
                                  handleToggleOption(group.id, option.id, group.max)
                                }
                                className={`w-full min-h-[48px] px-3.5 py-2.5 rounded-xl flex items-center justify-between gap-3 text-left transition-colors cursor-pointer border ${
                                  checked
                                    ? 'bg-[#2A2B22] text-[#F2F2EC] border-[#4FA33A] dark:bg-[#F2F2EC] dark:text-[#1F1F1B]'
                                    : 'bg-[#F2F2EC] dark:bg-[#2A2B22] text-[#1F1F1B] dark:text-[#D9DAD0] border-[#1F1F1B]/10 dark:border-[#D9DAD0]/15'
                                }`}
                              >
                                <span className="flex items-center gap-2.5 text-[15px] font-medium">
                                  <span
                                    className={`w-5 h-5 rounded-full flex items-center justify-center border ${
                                      checked
                                        ? 'bg-[#4FA33A] border-[#4FA33A] text-white'
                                        : 'border-[#ABADA9]'
                                    }`}
                                  >
                                    {checked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                                  </span>
                                  <span>{option.label}</span>
                                </span>
                                <span className="text-sm font-semibold tabular-nums">
                                  {option.priceDelta > 0
                                    ? `+${formatPrice(option.priceDelta)}`
                                    : formatPrice(product.price)}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </fieldset>
                    );
                  })}
                </div>
              )}

              {/* Nota opcional para cocina */}
              <div className="mt-5">
                <label
                  htmlFor="kitchen-note"
                  className="block text-sm font-semibold text-[#1F1F1B] dark:text-[#D9DAD0] mb-1.5"
                >
                  Nota para cocina (opcional)
                </label>
                <input
                  id="kitchen-note"
                  type="text"
                  maxLength={120}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Ej: Sin cebolla, poco ají, bien dorado..."
                  className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl bg-[#E5E6DD] dark:bg-[#34362B] border border-[#1F1F1B]/15 dark:border-[#D9DAD0]/15 text-[15px] text-[#1F1F1B] dark:text-[#F2F2EC] placeholder:text-[#6A6A60] focus:outline-none focus:ring-2 focus:ring-[#4FA33A]"
                />
              </div>

              {validationError && (
                <div
                  role="alert"
                  className="mt-4 p-3 rounded-xl bg-[#FEE2E2] dark:bg-[#5A1E3B] text-[#991B1B] dark:text-[#FECDD3] text-sm font-medium flex items-center gap-2"
                >
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{validationError}</span>
                </div>
              )}
            </div>

            {/* Footer fijo con selector de cantidad y botón Agregar */}
            <div className="px-4 py-3.5 pb-[calc(14px+env(safe-area-inset-bottom,0px))] bg-[#E5E6DD] dark:bg-[#1E1F18] border-t border-[#1F1F1B]/10 dark:border-[#D9DAD0]/10 flex items-center gap-3 shrink-0">
              <div className="flex items-center rounded-xl bg-[#F2F2EC] dark:bg-[#2A2B22] border border-[#1F1F1B]/10 dark:border-[#D9DAD0]/15">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Disminuir cantidad"
                  className="min-w-[44px] min-h-[48px] flex items-center justify-center cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-8 text-center font-display text-xl tabular-nums">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                  aria-label="Aumentar cantidad"
                  className="min-w-[44px] min-h-[48px] flex items-center justify-center cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                disabled={!product.available}
                onClick={handleConfirm}
                style={
                  product.available
                    ? {
                        background: category?.color || '#4FA33A',
                        color: category?.textColor || '#FFFFFF',
                      }
                    : undefined
                }
                className={`flex-1 min-h-[48px] px-4 rounded-xl font-semibold text-[15px] flex items-center justify-between shadow-md cursor-pointer transition-transform active:scale-[0.98] ${
                  !product.available
                    ? 'bg-[#ABADA9] text-[#1F1F1B] cursor-not-allowed'
                    : ''
                }`}
              >
                <span>
                  {!product.available
                    ? 'Agotado'
                    : missingRequiredGroup
                      ? 'Elige las opciones'
                      : 'Agregar'}
                </span>
                <span className="font-display text-xl tabular-nums tracking-wide">
                  {formatPrice(unitPrice * quantity)}
                </span>
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
