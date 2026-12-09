/**
 * Pestaña de búsqueda en tiempo real:
 * tolerante a tildes y mayúsculas ("causa", "limeña", "cuy", "trucha"),
 * con sugerencias rápidas y acceso directo al detalle del plato.
 */
import React, {useMemo, useState} from 'react';
import {AnimatePresence, motion} from 'motion/react';
import {Search, UtensilsCrossed, X} from 'lucide-react';
import {ProductCard} from '../../components/ProductCard';
import {useAppStore} from '../../store/useAppStore';
import type {Product} from '../../types/menu';
import {normalizeText} from '../../utils/format';

const SUGGESTED_TERMS = ['Lomo', 'Costillas', 'Trucha', 'Cuy', 'Causa', 'Huancaína', 'Maracuyá', 'Chaufa'];

export const SearchView: React.FC = () => {
  const products = useAppStore((s) => s.products);
  const categories = useAppStore((s) => s.categories);
  const cart = useAppStore((s) => s.cart);
  const favorites = useAppStore((s) => s.favorites);
  const openProductSheet = useAppStore((s) => s.openProductSheet);
  const addToCart = useAppStore((s) => s.addToCart);
  const toggleFavorite = useAppStore((s) => s.toggleFavorite);

  const [query, setQuery] = useState('');

  const results = useMemo(() => {
    const q = normalizeText(query);
    if (!q) return [];
    return products.filter((p) => {
      const cat = categories.find((c) => c.id === p.categoryId);
      const haystack = normalizeText(
        `${p.name} ${p.tagline} ${p.description} ${p.protein.join(' ')} ${p.tags.join(' ')} ${cat?.name || ''}`
      );
      return haystack.includes(q);
    });
  }, [query, products, categories]);

  const handleQuickAdd = (product: Product) => {
    if (product.optionGroups.some((g) => g.required)) {
      openProductSheet(product.id);
      return;
    }
    addToCart({
      product,
      selectedOptions: [],
      note: '',
      quantity: 1,
    });
  };

  return (
    <div className="px-4 pt-4 pb-28 min-h-[75dvh]">
      <motion.div initial={{opacity: 0, y: 8}} animate={{opacity: 1, y: 0}}>
        <h1 className="font-display text-3xl text-[#1F1F1B] dark:text-[#F2F2EC] tracking-wide">
          Buscar en la carta
        </h1>
        <p className="text-sm text-[#52524A] dark:text-[#ABADA9] mt-0.5">
          Encuentra tu plato por nombre, ingrediente o proteína.
        </p>
      </motion.div>

      {/* Input de búsqueda */}
      <div className="relative mt-4">
        <Search className="w-5 h-5 text-[#52524A] dark:text-[#ABADA9] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Ej: causa, cuy, lomo, cusqueña..."
          aria-label="Buscar platos o bebidas"
          autoFocus
          className="w-full min-h-[48px] pl-11 pr-11 py-2.5 rounded-2xl bg-white dark:bg-[#34362B] border border-[#1F1F1B]/15 dark:border-[#D9DAD0]/15 text-[15px] text-[#1F1F1B] dark:text-[#F2F2EC] placeholder:text-[#6A6A60] focus:outline-none focus:ring-2 focus:ring-[#4FA33A] shadow-xs"
        />
        <AnimatePresence>
          {query && (
            <motion.button
              initial={{opacity: 0, scale: 0.7}}
              animate={{opacity: 1, scale: 1}}
              exit={{opacity: 0, scale: 0.7}}
              type="button"
              onClick={() => setQuery('')}
              aria-label="Limpiar búsqueda"
              className="absolute right-2 top-1/2 -translate-y-1/2 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-[#52524A] dark:text-[#ABADA9] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </motion.button>
          )}
        </AnimatePresence>
      </div>

      {/* Sugerencias rápidas cuando no hay texto */}
      {!query.trim() && (
        <div className="mt-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#52524A] dark:text-[#ABADA9] mb-2.5">
            Búsquedas populares
          </p>
          <div className="flex flex-wrap gap-2">
            {SUGGESTED_TERMS.map((term, idx) => (
              <motion.button
                key={term}
                type="button"
                initial={{opacity: 0, y: 8}}
                animate={{opacity: 1, y: 0}}
                transition={{duration: 0.25, delay: idx * 0.03}}
                whileTap={{scale: 0.93}}
                onClick={() => setQuery(term)}
                className="min-h-[40px] px-3.5 py-2 rounded-xl bg-white dark:bg-[#34362B] border border-[#1F1F1B]/10 dark:border-[#D9DAD0]/10 text-sm font-medium text-[#1F1F1B] dark:text-[#F2F2EC] cursor-pointer hover:border-[#4FA33A] shadow-xs"
              >
                {term}
              </motion.button>
            ))}
          </div>
        </div>
      )}

      {/* Resultados o estado vacío */}
      {query.trim() && (
        <div className="mt-5">
          <p className="text-xs font-semibold text-[#52524A] dark:text-[#ABADA9] mb-3">
            {results.length === 0
              ? `Sin resultados para "${query}"`
              : `${results.length} ${results.length === 1 ? 'plato encontrado' : 'platos encontrados'}`}
          </p>

          {results.length === 0 ? (
            <motion.div
              initial={{opacity: 0, scale: 0.96}}
              animate={{opacity: 1, scale: 1}}
              className="py-12 text-center rounded-2xl bg-white/85 dark:bg-[#34362B]/60 p-6 border border-[#1F1F1B]/8"
            >
              <UtensilsCrossed className="w-10 h-10 mx-auto text-[#ABADA9] mb-2" />
              <p className="font-display text-2xl text-[#1F1F1B] dark:text-[#F2F2EC]">
                No encontramos ese plato
              </p>
              <p className="text-sm text-[#52524A] dark:text-[#ABADA9] mt-1">
                Intenta con palabras como “lomo”, “costillas”, “cuy” o “trucha”.
              </p>
            </motion.div>
          ) : (
            <div className="space-y-3">
              {results.map((product, idx) => {
                const cat =
                  categories.find((c) => c.id === product.categoryId) ||
                  categories[0];
                const count = cart
                  .filter((c) => c.productId === product.id)
                  .reduce((s, c) => s + c.quantity, 0);
                return (
                  <ProductCard
                    key={product.id}
                    product={product}
                    category={cat}
                    index={idx}
                    isFavorite={favorites.includes(product.id)}
                    cartCount={count}
                    onSelect={() => openProductSheet(product.id)}
                    onQuickAdd={() => handleQuickAdd(product)}
                    onToggleFavorite={() => toggleFavorite(product.id)}
                  />
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
