/**
 * Vista principal de la Carta Digital:
 * - Banner alegre de bienvenida con slogan "Aquí no te hagas palta, ¡pide nomas!"
 * - Carrusel destacado "Los favoritos de Antonio" con fotos reales
 * - Selector único e interactivo de Cajas Visuales de Categoría (sin listas repetidas):
 *   toca una caja ("Pa' empezar", "Pa' picar", "Cómete un Lomazo", etc.) para ver
 *   sus platos al instante con animación fluida, o toca "Toda la carta" para ver todo.
 * - Filtros rápidos por proteína y ocasión
 */
import React, {useCallback, useMemo, useRef, useState} from 'react';
import {AnimatePresence, motion} from 'motion/react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Dices,
  Flame,
  Heart,
  LayoutGrid,
  MapPin,
  Plus,
  QrCode,
  Sparkles,
  Star,
  Users,
} from 'lucide-react';
import {DishImage} from '../../components/DishImage';
import {ProductCard} from '../../components/ProductCard';
import {ProteinIcon} from '../../components/ProteinIcons';
import {useAppStore} from '../../store/useAppStore';
import type {Product, ProteinType} from '../../types/menu';
import {formatPrice} from '../../utils/format';

type QuickFilter =
  | 'all'
  | ProteinType
  | 'compartir'
  | 'combos'
  | 'favoritos';

const QUICK_FILTERS: Array<{id: QuickFilter; label: string; protein?: ProteinType}> = [
  {id: 'all', label: 'Todos'},
  {id: 'cerdo', label: 'Cerdo', protein: 'cerdo'},
  {id: 'lomo', label: 'Lomo', protein: 'lomo'},
  {id: 'pollo', label: 'Pollo', protein: 'pollo'},
  {id: 'cordero', label: 'Cordero', protein: 'cordero'},
  {id: 'trucha', label: 'Trucha', protein: 'trucha'},
  {id: 'cuy', label: 'Cuy', protein: 'cuy'},
  {id: 'compartir', label: 'Para compartir'},
  {id: 'combos', label: 'Combos'},
  {id: 'favoritos', label: 'Favoritos'},
];

const FAVORITE_HIGHLIGHT_IDS = [
  'papi-antonio',
  'el-clasico',
  'la-clasica-costilla',
  'papa-tia-huancaina',
];

const CRAVING_HOOKS: Record<string, string> = {
  'papi-antonio': '¡Se deshacen solas en salsa BBQ!',
  'el-clasico': 'Salteado al toque a fuego alto',
  'la-clasica-costilla': 'Crocantes por fuera, jugosas dentro',
  'papa-tia-huancaina': 'Full crema huancaína casera',
};

export const MenuView: React.FC = () => {
  const categories = useAppStore((s) => s.categories);
  const products = useAppStore((s) => s.products);
  const settings = useAppStore((s) => s.settings);
  const cart = useAppStore((s) => s.cart);
  const favorites = useAppStore((s) => s.favorites);
  const tableLockedFromQR = useAppStore((s) => s.tableLockedFromQR);
  const tableNumber = useAppStore((s) => s.customer.tableNumber);
  const openProductSheet = useAppStore((s) => s.openProductSheet);
  const addToCart = useAppStore((s) => s.addToCart);
  const toggleFavorite = useAppStore((s) => s.toggleFavorite);

  const [activeFilter, setActiveFilter] = useState<QuickFilter>('all');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');

  const resultsAnchorRef = useRef<HTMLDivElement | null>(null);
  const boxRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const featuredProducts = useMemo(() => {
    const curated = FAVORITE_HIGHLIGHT_IDS.map((id) =>
      products.find((p) => p.id === id)
    ).filter((p): p is Product => !!p);
    if (curated.length > 0) return curated;
    return products.filter((p) => p.popular).slice(0, 4);
  }, [products]);

  const heroSignatureDish = useMemo(() => {
    return (
      products.find((p) => p.id === 'papi-antonio' && p.available) ||
      products.find((p) => p.popular && p.available) ||
      products.find((p) => p.available) ||
      null
    );
  }, [products]);

  // Productos filtrados por proteína/ocasión (para calcular conteos de cajas y platos)
  const proteinFilteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (activeFilter === 'all') return true;
      if (activeFilter === 'compartir') {
        return p.tags.includes('Para compartir') || p.categoryId === 'trios-y-duos';
      }
      if (activeFilter === 'combos') {
        return (
          p.categoryId === 'combinados-barrio' || p.categoryId === 'trios-y-duos'
        );
      }
      if (activeFilter === 'favoritos') {
        return favorites.includes(p.id) || p.popular;
      }
      return p.protein.includes(activeFilter);
    });
  }, [products, activeFilter, favorites]);

  const categoriesWithItems = useMemo(() => {
    return categories.filter((cat) =>
      proteinFilteredProducts.some((p) => p.categoryId === cat.id)
    );
  }, [categories, proteinFilteredProducts]);

  // Si se selecciona una categoría específica, mostramos únicamente esa caja para no abrumar
  const displayedCategories = useMemo(() => {
    if (selectedCategoryId === 'all') return categoriesWithItems;
    const match = categoriesWithItems.filter((c) => c.id === selectedCategoryId);
    return match.length > 0 ? match : categoriesWithItems;
  }, [categoriesWithItems, selectedCategoryId]);

  const handleSelectCategoryBox = useCallback(
    (categoryId: string) => {
      const nextId =
        categoryId !== 'all' && selectedCategoryId === categoryId
          ? 'all'
          : categoryId;
      setSelectedCategoryId(nextId);

      boxRefs.current[nextId]?.scrollIntoView({
        behavior: 'smooth',
        inline: 'center',
        block: 'nearest',
      });
    },
    [selectedCategoryId]
  );

  const handleQuickAdd = useCallback(
    (product: Product) => {
      const hasRequired = product.optionGroups.some((g) => g.required);
      if (hasRequired) {
        openProductSheet(product.id);
        return;
      }
      addToCart({
        product,
        selectedOptions: [],
        note: '',
        quantity: 1,
      });
    },
    [addToCart, openProductSheet]
  );

  const handleSurpriseMe = useCallback(() => {
    const candidates = products.filter(
      (p) =>
        p.available &&
        !['guarniciones-extras', 'bebidas-sanos', 'refrescantes', 'bebidas-cerveza'].includes(
          p.categoryId
        )
    );
    if (candidates.length === 0) return;
    const pool = candidates.filter((p) => p.popular);
    const list = pool.length > 0 ? pool : candidates;
    const picked = list[Math.floor(Math.random() * list.length)];
    openProductSheet(picked.id);
  }, [products, openProductSheet]);

  const getProductCartCount = (productId: string) =>
    cart
      .filter((c) => c.productId === productId)
      .reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="pb-32">
      {/* Hero fotográfico con personalidad de barrio e invitación directa a pedir */}
      <motion.section
        initial={{opacity: 0, y: 12}}
        animate={{opacity: 1, y: 0}}
        transition={{duration: 0.38, ease: [0.16, 1, 0.3, 1]}}
        className="px-4 pt-4 pb-3"
      >
        <div className="relative overflow-hidden rounded-3xl bg-[#1E1F18] text-[#FAF7F0] shadow-[0_14px_34px_rgba(31,31,27,0.22)] border border-[#4FA33A]/30">
          {/* Fotografía real de brasas y glaseado BBQ al fondo */}
          <img
            src={heroSignatureDish?.image || '/photos/costillas-bbq.jpg'}
            alt="Lomos al wok y costillas BBQ en Antonio"
            loading="eager"
            className="absolute inset-0 w-full h-full object-cover object-center opacity-50 scale-105"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-b from-[#1E1F18]/85 via-[#1E1F18]/78 to-[#1E1F18]/96"
          />
          <div
            aria-hidden="true"
            className="absolute -right-10 -top-10 w-44 h-44 rounded-full bg-[#F7922A]/20 blur-2xl pointer-events-none"
          />

          <div className="relative z-10 p-4 sm:p-5">
            {/* Estado de mesa QR o cocina encendida en vivo */}
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/12 backdrop-blur-xs border border-white/15 text-[11px] font-bold text-[#FDE68A]">
                <motion.span
                  animate={{scale: [1, 1.25, 1], opacity: [0.85, 1, 0.85]}}
                  transition={{duration: 1.8, repeat: Infinity, ease: 'easeInOut'}}
                  className="inline-flex"
                >
                  <Flame className="w-3.5 h-3.5 text-[#F7922A] fill-[#F7922A]" />
                </motion.span>
                <span>Wok encendido · Al toque</span>
              </div>

              {tableLockedFromQR && tableNumber ? (
                <motion.div
                  initial={{opacity: 0, scale: 0.9}}
                  animate={{opacity: 1, scale: 1}}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#4FA33A] text-white text-[11px] font-bold shadow"
                >
                  <QrCode className="w-3.5 h-3.5" />
                  <span>Mesa {tableNumber}</span>
                </motion.div>
              ) : (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#D9DAD0]/90">
                  <MapPin className="w-3.5 h-3.5 text-[#EE3C8C]" />
                  <span>El Tambo</span>
                </span>
              )}
            </div>

            <div className="text-center">
              <motion.h1
                initial={{opacity: 0, y: 8}}
                animate={{opacity: 1, y: 0}}
                transition={{duration: 0.35, delay: 0.05}}
                className="font-script text-[26px] sm:text-[29px] text-white leading-tight drop-shadow-sm text-balance"
              >
                ¡Oye causa! Aquí no te hagas palta,
              </motion.h1>
              <motion.div
                initial={{opacity: 0, scale: 0.85, rotate: -4}}
                animate={{opacity: 1, scale: 1, rotate: -2}}
                transition={{type: 'spring', stiffness: 320, damping: 20, delay: 0.12}}
                className="mt-1 inline-block"
              >
                <span className="ribbon-tag px-5 py-1 rounded-xl bg-gradient-to-r from-[#EE3C8C] via-[#F7922A] to-[#4FA33A] text-white font-script text-[27px] sm:text-[30px] leading-none shadow-lg">
                  ¡pide nomas!
                </span>
              </motion.div>

              <p className="mt-2.5 text-xs sm:text-sm font-medium text-[#E5E6DD]">
                {settings.welcomeMessage}
              </p>
            </div>

            {/* Gancho de antojo en 1 toque */}
            {heroSignatureDish && (
              <motion.div
                initial={{opacity: 0, y: 10}}
                animate={{opacity: 1, y: 0}}
                transition={{duration: 0.35, delay: 0.18}}
                className="mt-3.5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/18 p-2.5 flex items-center gap-2.5 shadow-inner"
              >
                <button
                  type="button"
                  onClick={() => openProductSheet(heroSignatureDish.id)}
                  className="shrink-0 rounded-xl overflow-hidden cursor-pointer"
                  aria-label={`Ver ${heroSignatureDish.name}`}
                >
                  <DishImage
                    src={heroSignatureDish.image}
                    alt={heroSignatureDish.name}
                    priority
                    className="w-14 h-14 rounded-xl border border-white/20"
                  />
                </button>

                <button
                  type="button"
                  onClick={() => openProductSheet(heroSignatureDish.id)}
                  className="flex-1 min-w-0 text-left cursor-pointer"
                >
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#F7922A]">
                    Antojo del momento
                  </p>
                  <p className="font-display text-lg leading-tight text-white uppercase truncate">
                    {heroSignatureDish.name} · {formatPrice(heroSignatureDish.price)}
                  </p>
                  <p className="text-[11px] text-[#D9DAD0]/85 truncate">
                    {CRAVING_HOOKS[heroSignatureDish.id] || heroSignatureDish.tagline}
                  </p>
                </button>

                <motion.button
                  type="button"
                  whileTap={{scale: 0.92}}
                  onClick={() => handleQuickAdd(heroSignatureDish)}
                  className="shrink-0 min-h-[42px] px-3 rounded-xl bg-[#4FA33A] hover:bg-[#439130] text-white font-bold text-xs flex items-center gap-1 shadow-md cursor-pointer"
                >
                  <span>¡Lo quiero!</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </motion.button>
              </motion.div>
            )}

            {/* Barra de confianza + botón "¿No te decides?" */}
            <div className="mt-3 pt-2.5 border-t border-white/12 flex items-center justify-between gap-2 text-[11px]">
              <span className="inline-flex items-center gap-1 font-semibold text-[#86EFAC]">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>Directo a tu mesa o WhatsApp</span>
              </span>

              <motion.button
                type="button"
                whileTap={{scale: 0.93}}
                onClick={handleSurpriseMe}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/14 hover:bg-white/22 text-white font-bold cursor-pointer transition-colors"
              >
                <Dices className="w-3.5 h-3.5 text-[#3BB8E0]" />
                <span>¡Sorpréndeme!</span>
              </motion.button>
            </div>
          </div>
        </div>

        {/* Aviso temporal configurable desde /admin */}
        {settings.notice.trim() && (
          <motion.div
            initial={{opacity: 0, y: 8}}
            animate={{opacity: 1, y: 0}}
            role="note"
            className="mt-3 p-3.5 rounded-2xl bg-[#FFFBEB] dark:bg-[#35372C] border border-[#F7922A]/50 text-[#1F1F1B] dark:text-[#F2F2EC] text-sm font-medium flex items-center gap-2.5 text-left shadow-xs"
          >
            <AlertTriangle className="w-4 h-4 text-[#F7922A] shrink-0" />
            <span>{settings.notice}</span>
          </motion.div>
        )}
      </motion.section>

      {/* Carrusel destacado "Los que salen volando hoy" */}
      {activeFilter === 'all' && featuredProducts.length > 0 && (
        <section aria-label="Los que salen volando hoy" className="mt-1 mb-4">
          <div className="px-4 flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-xl bg-gradient-to-br from-[#EE3C8C]/20 to-[#F7922A]/25 text-[#EA580C] dark:text-[#F7922A] flex items-center justify-center">
                <Flame className="w-4 h-4 fill-current" />
              </span>
              <h2 className="font-display text-2xl tracking-wide text-[#1F1F1B] dark:text-[#F2F2EC]">
                Los que salen volando hoy
              </h2>
            </div>
            <span className="text-xs font-semibold text-[#52524A] dark:text-[#ABADA9]">
              Desliza →
            </span>
          </div>

          <div className="flex gap-3 overflow-x-auto no-scrollbar px-4 py-1.5 snap-x snap-mandatory">
            {featuredProducts.map((item, idx) => {
              const cat = categories.find((c) => c.id === item.categoryId);
              const inCart = getProductCartCount(item.id);
              const hookLine = CRAVING_HOOKS[item.id] || item.tagline;
              return (
                <motion.div
                  key={item.id}
                  initial={{opacity: 0, y: 14, scale: 0.96}}
                  animate={{opacity: 1, y: 0, scale: 1}}
                  transition={{
                    duration: 0.35,
                    delay: 0.08 + idx * 0.06,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  whileHover={{y: -3}}
                  whileTap={{scale: 0.97}}
                  onClick={() => openProductSheet(item.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      openProductSheet(item.id);
                    }
                  }}
                  className="group snap-start shrink-0 w-52 rounded-2xl bg-white dark:bg-[#34362B] p-2.5 text-left shadow-[0_6px_18px_rgba(31,31,27,0.08)] hover:shadow-[0_12px_26px_rgba(31,31,27,0.14)] border border-[#F7922A]/25 dark:border-white/10 cursor-pointer transition-shadow"
                >
                  <div className="relative h-28 w-full rounded-xl overflow-hidden bg-[#FFF7ED] dark:bg-[#23241C]">
                    <DishImage
                      src={item.image}
                      alt={item.name}
                      priority
                      className="w-full h-full rounded-xl border-0"
                      imgClassName="group-hover:scale-108 transition-transform duration-300"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/65 to-transparent pointer-events-none"
                    />
                    <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-black/65 backdrop-blur-xs text-[#FDE68A] text-[10px] font-bold inline-flex items-center gap-1">
                      <Star className="w-2.5 h-2.5 fill-[#F7922A] text-[#F7922A]" />
                      <span>Top</span>
                    </span>
                    <span
                      style={{
                        background: cat?.color || '#4FA33A',
                        color: cat?.textColor || '#FFFFFF',
                      }}
                      className="absolute bottom-2 left-2 px-2.5 py-0.5 rounded-lg font-display text-base tabular-nums shadow"
                    >
                      {formatPrice(item.price)}
                    </span>
                    {item.available && (
                      <motion.button
                        type="button"
                        whileTap={{scale: 0.85}}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleQuickAdd(item);
                        }}
                        aria-label={`Agregar ${item.name}`}
                        className="absolute bottom-2 right-2 min-w-[34px] h-8 px-2 rounded-lg bg-[#4FA33A] text-white text-xs font-bold flex items-center justify-center gap-1 shadow cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5 stroke-[2.8]" />
                        {inCart > 0 && <span className="tabular-nums">{inCart}</span>}
                      </motion.button>
                    )}
                  </div>
                  <h3 className="font-display text-lg leading-tight mt-2 text-[#1F1F1B] dark:text-[#F2F2EC] truncate uppercase">
                    {item.name}
                  </h3>
                  <p className="text-[11px] font-semibold text-[#EE3C8C] dark:text-[#F7922A] truncate mt-0.5">
                    {hookLine}
                  </p>
                </motion.div>
              );
            })}
          </div>
        </section>
      )}

      {/* Selector ÚNICO e interactivo de Cajas Visuales de Categoría (sin listas repetidas) */}
      <section aria-label="Categorías de la carta" className="mb-2">
        <div className="px-4 flex items-center justify-between mb-1.5">
          <h2 className="font-display text-2xl tracking-wide text-[#1F1F1B] dark:text-[#F2F2EC]">
            ¿Qué se te antoja hoy?
          </h2>
          {selectedCategoryId !== 'all' ? (
            <motion.button
              type="button"
              whileTap={{scale: 0.94}}
              onClick={() => handleSelectCategoryBox('all')}
              className="text-xs font-bold text-[#4FA33A] dark:text-[#86EFAC] inline-flex items-center gap-1 cursor-pointer"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Ver toda la carta</span>
            </motion.button>
          ) : (
            <span className="text-xs font-semibold text-[#52524A] dark:text-[#ABADA9]">
              Elige una caja →
            </span>
          )}
        </div>

        <div
          role="tablist"
          aria-label="Categorías visuales"
          className="flex gap-3 overflow-x-auto no-scrollbar px-4 py-2.5 snap-x snap-mandatory"
        >
          {/* Caja "Toda la carta" */}
          <motion.button
            ref={(el) => {
              boxRefs.current['all'] = el;
            }}
            type="button"
            role="tab"
            aria-selected={selectedCategoryId === 'all'}
            whileHover={{y: -3, scale: 1.02}}
            whileTap={{scale: 0.94}}
            onClick={() => handleSelectCategoryBox('all')}
            className={`group snap-start relative shrink-0 w-[138px] h-[104px] rounded-2xl overflow-hidden text-left cursor-pointer transition-shadow ${
              selectedCategoryId === 'all'
                ? 'shadow-[0_10px_24px_rgba(79,163,58,0.28)]'
                : 'shadow-sm opacity-90 hover:opacity-100'
            }`}
          >
            <img
              src="/photos/lomo-saltado.jpg"
              alt="Toda la carta"
              loading="eager"
              className={`absolute inset-0 w-full h-full object-cover transition-transform duration-500 ${
                selectedCategoryId === 'all' ? 'scale-110' : 'group-hover:scale-108'
              }`}
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#1F1F1B]/90 via-[#1F1F1B]/45 to-black/15"
            />
            {selectedCategoryId === 'all' && (
              <motion.span
                layoutId="activeCategoryBoxFrame"
                transition={{type: 'spring', stiffness: 380, damping: 28}}
                className="absolute inset-0 rounded-2xl ring-[3px] ring-inset ring-[#4FA33A] pointer-events-none"
              />
            )}
            <div className="relative z-10 h-full p-2.5 flex flex-col justify-between">
              <div className="flex items-center justify-between gap-1">
                <span className="px-2 py-0.5 rounded-md bg-[#4FA33A] text-white text-[10px] font-bold shadow-xs">
                  {proteinFilteredProducts.length} platos
                </span>
                {selectedCategoryId === 'all' && (
                  <motion.span
                    initial={{scale: 0}}
                    animate={{scale: 1}}
                    className="w-5 h-5 rounded-full bg-[#4FA33A] text-white flex items-center justify-center shadow"
                  >
                    <Check className="w-3 h-3 stroke-[3]" />
                  </motion.span>
                )}
              </div>
              <div>
                <p className="font-display text-[19px] leading-[1.02] text-white uppercase drop-shadow-sm">
                  Toda la carta
                </p>
                <p className="text-[10px] font-semibold text-[#86EFAC] mt-0.5">
                  Ver completo
                </p>
              </div>
            </div>
          </motion.button>

          {/* Cajas visuales interactivas por categoría */}
          {categoriesWithItems.map((cat, idx) => {
            const catItems = proteinFilteredProducts.filter(
              (p) => p.categoryId === cat.id
            );
            const coverImg = catItems[0]?.image || '/photos/lomo-saltado.jpg';
            const minPrice = Math.min(...catItems.map((i) => i.price));
            const isActive = selectedCategoryId === cat.id;

            return (
              <motion.button
                key={cat.id}
                ref={(el) => {
                  boxRefs.current[cat.id] = el;
                }}
                type="button"
                role="tab"
                aria-selected={isActive}
                initial={{opacity: 0, y: 12, scale: 0.95}}
                animate={{
                  opacity: 1,
                  y: isActive ? -3 : 0,
                  scale: isActive ? 1.03 : 1,
                }}
                transition={{
                  duration: 0.32,
                  delay: Math.min(idx * 0.035, 0.24),
                }}
                whileHover={{y: -3, scale: 1.02}}
                whileTap={{scale: 0.94}}
                onClick={() => handleSelectCategoryBox(cat.id)}
                className={`group snap-start relative shrink-0 w-[152px] h-[104px] rounded-2xl overflow-hidden text-left cursor-pointer transition-shadow ${
                  isActive
                    ? 'shadow-[0_12px_26px_rgba(31,31,27,0.22)]'
                    : 'shadow-sm opacity-92 hover:opacity-100'
                }`}
              >
                <img
                  src={coverImg}
                  alt={cat.name}
                  loading="eager"
                  className={`absolute inset-0 w-full h-full object-cover transition-transform duration-500 ${
                    isActive ? 'scale-110' : 'group-hover:scale-108'
                  }`}
                />
                {/* Scrim oscuro inferior para que el nombre resaltado siempre sea súper legible */}
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-black/10"
                />
                {/* Barra superior viva del color de la categoría */}
                <span
                  aria-hidden="true"
                  style={{background: cat.color}}
                  className="absolute top-0 inset-x-0 h-1.5"
                />

                {isActive && (
                  <motion.span
                    layoutId="activeCategoryBoxFrame"
                    transition={{type: 'spring', stiffness: 380, damping: 28}}
                    style={{borderColor: '#FFFFFF'}}
                    className="absolute inset-0 rounded-2xl ring-[3px] ring-inset ring-white shadow-inner pointer-events-none"
                  />
                )}

                <div className="relative z-10 h-full p-2.5 flex flex-col justify-between">
                  <div className="flex items-center justify-between gap-1 pt-0.5">
                    <span
                      style={{
                        background: cat.color,
                        color: cat.textColor || '#FFFFFF',
                      }}
                      className="px-2 py-0.5 rounded-md text-[10px] font-bold shadow-xs"
                    >
                      {catItems.length} {catItems.length === 1 ? 'opción' : 'platos'}
                    </span>

                    {isActive && (
                      <motion.span
                        initial={{scale: 0}}
                        animate={{scale: 1}}
                        className="w-5 h-5 rounded-full bg-white text-[#1F1F1B] flex items-center justify-center shadow"
                      >
                        <Check className="w-3 h-3 stroke-[3]" />
                      </motion.span>
                    )}
                  </div>

                  <div>
                    <p className="font-display text-[19px] leading-[1.02] text-white uppercase drop-shadow-sm line-clamp-2">
                      {cat.name}
                    </p>
                    <p className="text-[10px] font-bold text-[#FDE68A] mt-0.5 tabular-nums">
                      Desde {formatPrice(minPrice)}
                    </p>
                  </div>
                </div>
              </motion.button>
            );
          })}
        </div>
      </section>

      {/* Filtros rápidos por proteína / ocasión */}
      <div className="px-4 pt-1 pb-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
        {QUICK_FILTERS.map((flt) => {
          const active = activeFilter === flt.id;
          return (
            <motion.button
              key={flt.id}
              type="button"
              whileTap={{scale: 0.93}}
              onClick={() => setActiveFilter(flt.id)}
              className={`shrink-0 min-h-[36px] px-3 py-1 rounded-xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
                active
                  ? 'bg-[#4FA33A] text-white shadow-xs'
                  : 'bg-white dark:bg-[#34362B] text-[#3D3D35] dark:text-[#D9DAD0]/85 border border-[#1F1F1B]/10 dark:border-[#D9DAD0]/10'
              }`}
            >
              {flt.protein && (
                <ProteinIcon
                  type={flt.protein}
                  className={`w-3.5 h-3.5 ${active ? 'text-white' : ''}`}
                />
              )}
              {flt.id === 'compartir' && <Users className="w-3.5 h-3.5" />}
              {flt.id === 'combos' && <Sparkles className="w-3.5 h-3.5" />}
              {flt.id === 'favoritos' && <Heart className="w-3.5 h-3.5" />}
              <span>{flt.label}</span>
            </motion.button>
          );
        })}
      </div>

      {/* Platos mostrados según la caja seleccionada */}
      <div ref={resultsAnchorRef} className="mt-1">
        {displayedCategories.length === 0 ? (
          <motion.div
            initial={{opacity: 0, scale: 0.96}}
            animate={{opacity: 1, scale: 1}}
            className="px-4 py-14 text-center"
          >
            <Flame className="w-10 h-10 mx-auto text-[#F7922A] mb-2" />
            <p className="font-display text-2xl text-[#1F1F1B] dark:text-[#F2F2EC]">
              No hay platos con este filtro
            </p>
            <p className="text-sm text-[#52524A] dark:text-[#ABADA9] mt-1">
              Prueba cambiando de proteína o vuelve a mostrar toda la carta.
            </p>
            <button
              type="button"
              onClick={() => {
                setActiveFilter('all');
                setSelectedCategoryId('all');
              }}
              className="mt-4 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#4FA33A] text-white text-sm font-semibold cursor-pointer"
            >
              Ver toda la carta
            </button>
          </motion.div>
        ) : (
          <AnimatePresence mode="wait">
            <motion.div
              key={`${selectedCategoryId}-${activeFilter}`}
              initial={{opacity: 0, y: 12}}
              animate={{opacity: 1, y: 0}}
              exit={{opacity: 0, y: -8}}
              transition={{duration: 0.24, ease: [0.16, 1, 0.3, 1]}}
              className="space-y-2"
            >
              {displayedCategories.map((cat, idx) => {
                const catProducts = proteinFilteredProducts.filter(
                  (p) => p.categoryId === cat.id
                );
                const isWarmBand = idx % 2 === 1;

                return (
                  <section
                    key={cat.id}
                    data-category-id={cat.id}
                    aria-labelledby={`cat-heading-${cat.id}`}
                    className={`px-4 py-5 ${
                      isWarmBand
                        ? 'bg-[#F2EFE6] dark:bg-[#23241C]/80 border-y border-[#1F1F1B]/6 dark:border-white/5'
                        : ''
                    }`}
                  >
                    {/* Cabecera destacada en caja con fotografía real y nombre grande */}
                    <motion.div
                      initial={{opacity: 0, y: 10, scale: 0.98}}
                      whileInView={{opacity: 1, y: 0, scale: 1}}
                      viewport={{once: true, amount: 0.12}}
                      transition={{duration: 0.32, ease: [0.16, 1, 0.3, 1]}}
                      style={{
                        background: cat.color,
                        color: cat.textColor || '#FFFFFF',
                      }}
                      className="mb-4 relative overflow-hidden rounded-2xl p-3.5 shadow-[0_8px_22px_rgba(31,31,27,0.12)] border border-black/8 dark:border-white/15 flex items-center gap-3.5"
                    >
                      <DishImage
                        src={catProducts[0]?.image || '/photos/lomo-saltado.jpg'}
                        alt={cat.name}
                        className="w-16 h-16 sm:w-[70px] sm:h-[70px] rounded-xl shadow-md ring-2 ring-white/45 shrink-0"
                      />

                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <h2
                            id={`cat-heading-${cat.id}`}
                            className="font-display text-[26px] sm:text-[28px] leading-[0.98] tracking-wide uppercase drop-shadow-2xs"
                          >
                            {cat.name}
                          </h2>
                          <span
                            className={`shrink-0 px-2.5 py-0.5 rounded-lg text-[11px] font-bold ${
                              cat.textColor === '#1F1F1B'
                                ? 'bg-black/12 text-[#1F1F1B]'
                                : 'bg-black/22 text-white'
                            }`}
                          >
                            {catProducts.length}{' '}
                            {catProducts.length === 1 ? 'opción' : 'platos'}
                          </span>
                        </div>
                        {cat.subtitle && (
                          <p
                            className={`font-script text-sm sm:text-base leading-snug mt-1 ${
                              cat.textColor === '#1F1F1B'
                                ? 'text-[#1F1F1B]/85'
                                : 'text-white/95'
                            }`}
                          >
                            {cat.subtitle}
                          </p>
                        )}
                      </div>
                    </motion.div>

                    {/* Lista de platos */}
                    <div className="space-y-3">
                      {catProducts.map((product, pIdx) => (
                        <ProductCard
                          key={product.id}
                          product={product}
                          category={cat}
                          index={pIdx}
                          isFavorite={favorites.includes(product.id)}
                          cartCount={getProductCartCount(product.id)}
                          onSelect={() => openProductSheet(product.id)}
                          onQuickAdd={() => handleQuickAdd(product)}
                          onToggleFavorite={() => toggleFavorite(product.id)}
                        />
                      ))}
                    </div>
                  </section>
                );
              })}
            </motion.div>
          </AnimatePresence>
        )}
      </div>
    </div>
  );
};
