/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Punto de entrada principal de la PWA ANTONIO – Lomos & Costillas.
 * - Mobile-first extremo (max-w 480px centrado sobre fondo de marca en escritorio)
 * - Code splitting para ruta /admin
 * - Soporte QR ?mesa=N y shortcuts PWA ?tab=carta|pedido|info
 * - Splash screen animado, hojas inferiores arrastrables y barra nativa inferior
 */
import React, {Suspense, lazy, useEffect, useState} from 'react';
import {AnimatePresence, motion} from 'motion/react';
import {ArrowRight, Moon, QrCode, ShoppingBag, Sun} from 'lucide-react';
import {BottomTabBar} from './components/BottomTabBar';
import {BrandLogo} from './components/BrandLogo';
import {
  OfflineBanner,
  PWAInstallBanner,
  PWAInstallButton,
  SWUpdateToast,
} from './components/PWABanners';
import {ProductDetailSheet} from './components/ProductDetailSheet';
import {PullToRefresh} from './components/PullToRefresh';
import {QRLocalSheet} from './components/QRLocalSheet';
import {SplashScreen} from './components/SplashScreen';
import {UpsellSheet} from './components/UpsellSheet';
import {CartView} from './features/cart/CartView';
import {InfoView} from './features/info/InfoView';
import {MenuView} from './features/menu/MenuView';
import {SearchView} from './features/search/SearchView';
import {MainTab, useAppStore} from './store/useAppStore';
import {
  formatPrice,
  getCartItemUnitPrice,
  getRestaurantOpenStatus,
} from './utils/format';

// Carga diferida del panel administrativo para mantener el bundle principal ligero
const LazyAdminPanel = lazy(() =>
  import('./features/admin/AdminPanel').then((m) => ({default: m.AdminPanel}))
);

function MenuSkeleton() {
  return (
    <div className="px-4 py-6 space-y-4 animate-pulse" aria-busy="true">
      <div className="h-7 w-44 mx-auto rounded-lg bg-[#ABADA9]/40" />
      <div className="h-10 w-36 mx-auto rounded-xl bg-[#4FA33A]/30" />
      <div className="flex gap-3 overflow-hidden pt-2">
        <div className="w-44 h-36 rounded-2xl bg-[#ABADA9]/35 shrink-0" />
        <div className="w-44 h-36 rounded-2xl bg-[#ABADA9]/35 shrink-0" />
      </div>
      <div className="space-y-3 pt-4">
        <div className="h-28 rounded-2xl bg-[#F2F2EC]/60 dark:bg-[#34362B]" />
        <div className="h-28 rounded-2xl bg-[#F2F2EC]/60 dark:bg-[#34362B]" />
        <div className="h-28 rounded-2xl bg-[#F2F2EC]/60 dark:bg-[#34362B]" />
      </div>
    </div>
  );
}

class AppErrorBoundary extends React.Component<
  {children: React.ReactNode},
  {hasError: boolean}
> {
  constructor(props: {children: React.ReactNode}) {
    super(props);
    this.state = {hasError: false};
  }
  static getDerivedStateFromError() {
    return {hasError: true};
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-dvh bg-[#2A2B22] text-[#D9DAD0] flex flex-col items-center justify-center p-6 text-center">
          <h1 className="font-display text-3xl text-white">ANTONIO – Lomos &amp; Costillas</h1>
          <p className="mt-2 text-sm text-[#ABADA9]">
            Ocurrió un inconveniente al cargar la vista.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-4 px-5 py-3 rounded-xl bg-[#4FA33A] text-white font-semibold text-sm cursor-pointer"
          >
            Recargar carta
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <AppErrorBoundary>
      <AppContent />
    </AppErrorBoundary>
  );
}

function AppContent() {
  const showSplash = useAppStore((s) => s.showSplash);
  const activeTab = useAppStore((s) => s.activeTab);
  const menuLoaded = useAppStore((s) => s.menuLoaded);
  const products = useAppStore((s) => s.products);
  const categories = useAppStore((s) => s.categories);
  const settings = useAppStore((s) => s.settings);
  const cart = useAppStore((s) => s.cart);
  const upsellVisible = useAppStore((s) => s.upsellVisible);
  const selectedProductId = useAppStore((s) => s.selectedProductId);
  const isDarkResolved = useAppStore((s) => s.isDarkResolved);
  const tableNumber = useAppStore((s) => s.customer.tableNumber);

  const hydrateMenu = useAppStore((s) => s.hydrateMenu);
  const dismissSplash = useAppStore((s) => s.dismissSplash);
  const setActiveTab = useAppStore((s) => s.setActiveTab);
  const closeProductSheet = useAppStore((s) => s.closeProductSheet);
  const toggleDarkQuick = useAppStore((s) => s.toggleDarkQuick);
  const syncSystemTheme = useAppStore((s) => s.syncSystemTheme);
  const applyQRTable = useAppStore((s) => s.applyQRTable);

  const [isAdminRoute, setIsAdminRoute] = useState(
    typeof window !== 'undefined' && window.location.pathname.startsWith('/admin')
  );
  const [qrSheetOpen, setQrSheetOpen] = useState(false);

  // Hidratación inicial de carta, parámetros URL (?mesa=N, ?tab=...) y tema oscuro
  useEffect(() => {
    void hydrateMenu();
    syncSystemTheme();

    const params = new URLSearchParams(window.location.search);
    const mesa = params.get('mesa');
    if (mesa && mesa.trim()) {
      applyQRTable(mesa.trim());
    }
    const tabParam = params.get('tab') as MainTab | null;
    if (tabParam && ['carta', 'buscar', 'pedido', 'info'].includes(tabParam)) {
      setActiveTab(tabParam);
    }

    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onSystemThemeChange = () => syncSystemTheme();
    mq.addEventListener('change', onSystemThemeChange);

    const onPopState = () => {
      setIsAdminRoute(window.location.pathname.startsWith('/admin'));
    };
    window.addEventListener('popstate', onPopState);

    return () => {
      mq.removeEventListener('change', onSystemThemeChange);
      window.removeEventListener('popstate', onPopState);
    };
  }, [hydrateMenu, syncSystemTheme, applyQRTable, setActiveTab]);

  const openAdmin = () => {
    window.history.pushState({}, '', '/admin');
    setIsAdminRoute(true);
  };

  const exitAdmin = () => {
    window.history.pushState({}, '', '/');
    setIsAdminRoute(false);
  };

  const handlePullToRefresh = async () => {
    try {
      sessionStorage.setItem('antonio_skip_splash_once', '1');
      sessionStorage.setItem('antonio_return_tab', activeTab);
      if ('caches' in window) {
        await Promise.all([
          window.caches.delete('antonio-api-menu-v2').catch(() => false),
          window.caches.delete('antonio-images-v3').catch(() => false),
        ]);
      }
    } catch {
      // Continuar con recarga aunque falle storage/cache
    }
    window.setTimeout(() => {
      window.location.reload();
    }, 260);
  };

  const selectedProduct =
    products.find((p) => p.id === selectedProductId) || null;
  const selectedCategory = selectedProduct
    ? categories.find((c) => c.id === selectedProduct.categoryId) || null
    : null;

  const openStatus = getRestaurantOpenStatus(settings);
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const cartSubtotal = cart.reduce(
    (sum, item) => sum + getCartItemUnitPrice(item) * item.quantity,
    0
  );
  const showFloatingCartBar =
    cartCount > 0 &&
    activeTab !== 'pedido' &&
    !upsellVisible &&
    !selectedProductId &&
    !qrSheetOpen &&
    !showSplash;

  if (isAdminRoute) {
    return (
      <div className="min-h-dvh antonio-cover-pattern">
        <Suspense fallback={<MenuSkeleton />}>
          <LazyAdminPanel onExit={exitAdmin} />
        </Suspense>
      </div>
    );
  }

  return (
    <div className="min-h-dvh w-full antonio-cover-pattern flex justify-center print:bg-white print:block">
      {/* Contenedor mobile-first extremo (max-width 480px en escritorio) */}
      <div className="relative w-full max-w-[480px] min-h-dvh paper-texture text-[#1F1F1B] dark:text-[#D9DAD0] shadow-2xl flex flex-col print:shadow-none print:max-w-none">
        {/* Toast actualización PWA */}
        <SWUpdateToast />

        {/* Splash screen portada */}
        <AnimatePresence>
          {showSplash && (
            <SplashScreen
              onEnter={dismissSplash}
              tableNumber={tableNumber || undefined}
            />
          )}
        </AnimatePresence>

        {/* Banner discreto si no hay internet */}
        <OfflineBanner />

        {/* Top Bar compacto (56px, dentro del presupuesto sticky <=15%) */}
        <header className="sticky top-0 z-30 h-14 pt-safe px-3 sm:px-4 bg-[#2A2B22] text-[#D9DAD0] flex items-center justify-between gap-2 border-b border-white/10 shadow-sm shrink-0 print:hidden">
          <button
            type="button"
            onClick={() => setActiveTab('carta')}
            className="flex items-center gap-2 cursor-pointer shrink-0"
            aria-label="Ir al inicio de la carta"
          >
            <BrandLogo className="h-6 sm:h-7 w-auto" light />
          </button>

          <div className="flex items-center gap-1.5 shrink-0">
            <span
              className={`text-[11px] font-semibold px-2 py-1 rounded-md whitespace-nowrap ${
                openStatus.isOpen
                  ? 'bg-[#4FA33A]/20 text-[#86EFAC]'
                  : 'bg-[#5A1E3B]/60 text-[#FECDD3]'
              }`}
            >
              <span className="sm:hidden">
                {openStatus.isOpen ? 'Abierto' : 'Cerrado'}
              </span>
              <span className="hidden sm:inline">{openStatus.label}</span>
            </span>

            <PWAInstallButton variant="header" />

            <motion.button
              type="button"
              whileTap={{scale: 0.88}}
              onClick={() => setQrSheetOpen(true)}
              aria-label="Crear código QR para ver la carta en el local"
              title="Crear QR para el local"
              className="min-w-[36px] min-h-[36px] sm:min-w-[38px] sm:min-h-[38px] rounded-xl bg-white/10 hover:bg-white/15 flex items-center justify-center cursor-pointer transition-colors"
            >
              <QrCode className="w-4 h-4 text-[#86EFAC]" />
            </motion.button>

            <motion.button
              type="button"
              whileTap={{scale: 0.88, rotate: 18}}
              onClick={toggleDarkQuick}
              aria-label={
                isDarkResolved ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'
              }
              className="min-w-[36px] min-h-[36px] sm:min-w-[38px] sm:min-h-[38px] rounded-xl bg-white/10 hover:bg-white/15 flex items-center justify-center cursor-pointer transition-colors"
            >
              {isDarkResolved ? (
                <Sun className="w-4 h-4 text-[#F7922A]" />
              ) : (
                <Moon className="w-4 h-4 text-[#D9DAD0]" />
              )}
            </motion.button>
          </div>
        </header>

        {/* Contenido principal con Pull-to-Refresh nativo y transiciones ligeras */}
        <PullToRefresh
          disabled={showSplash || !!selectedProductId || qrSheetOpen}
          onRefresh={handlePullToRefresh}
        >
          <main className={`flex-1 ${qrSheetOpen ? 'print:hidden' : ''}`}>
            {!menuLoaded ? (
              <MenuSkeleton />
            ) : (
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeTab}
                  initial={{opacity: 0, y: 10, scale: 0.99}}
                  animate={{opacity: 1, y: 0, scale: 1}}
                  exit={{opacity: 0, y: -8, scale: 0.99}}
                  transition={{duration: 0.2, ease: [0.16, 1, 0.3, 1]}}
                >
                  {activeTab === 'carta' && <MenuView />}
                  {activeTab === 'buscar' && <SearchView />}
                  {activeTab === 'pedido' && <CartView />}
                  {activeTab === 'info' && (
                    <InfoView
                      onOpenAdmin={openAdmin}
                      onOpenQR={() => setQrSheetOpen(true)}
                    />
                  )}
                </motion.div>
              </AnimatePresence>
            )}
          </main>
        </PullToRefresh>

        {/* Barra flotante persistente para invitar a confirmar el pedido */}
        <AnimatePresence>
          {showFloatingCartBar && (
            <motion.div
              initial={{opacity: 0, y: 24, scale: 0.96}}
              animate={{opacity: 1, y: 0, scale: 1}}
              exit={{opacity: 0, y: 20, scale: 0.96}}
              transition={{type: 'spring', stiffness: 380, damping: 28}}
              className="fixed bottom-[74px] left-1/2 -translate-x-1/2 z-35 w-[calc(100%-24px)] max-w-[456px] print:hidden"
            >
              <motion.button
                type="button"
                whileTap={{scale: 0.97}}
                onClick={() => setActiveTab('pedido')}
                className="w-full min-h-[52px] px-4 py-2.5 rounded-2xl bg-gradient-to-r from-[#4FA33A] to-[#2BB7A8] text-white shadow-[0_10px_26px_rgba(79,163,58,0.38)] border border-white/25 flex items-center justify-between gap-3 cursor-pointer"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                    <ShoppingBag className="w-4 h-4" />
                  </span>
                  <div className="text-left leading-tight">
                    <p className="text-[11px] font-bold text-white/90 uppercase tracking-wide">
                      {cartCount} {cartCount === 1 ? 'plato en tu orden' : 'platos en tu orden'}
                    </p>
                    <p className="font-display text-xl leading-none tabular-nums">
                      {formatPrice(cartSubtotal)}
                    </p>
                  </div>
                </div>

                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#1F1F1B]/25 text-xs font-bold shrink-0">
                  <span>Confirmar pedido</span>
                  <ArrowRight className="w-4 h-4" />
                </span>
              </motion.button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Banner de instalación PWA (Android / iOS) sin solaparse con otras barras */}
        <PWAInstallBanner
          hideFloating={
            showFloatingCartBar ||
            upsellVisible ||
            qrSheetOpen ||
            !!selectedProductId ||
            showSplash
          }
        />

        {/* Mini-sheet de upsell de guarniciones */}
        <UpsellSheet />

        {/* Sheet directo de generador QR para mesas y el local */}
        <QRLocalSheet
          isOpen={qrSheetOpen}
          onClose={() => setQrSheetOpen(false)}
        />

        {/* Bottom Sheet arrastrable de detalle de plato */}
        <ProductDetailSheet
          product={selectedProduct}
          category={selectedCategory}
          onClose={closeProductSheet}
        />

        {/* Barra de navegación inferior fija estilo nativo */}
        <div className="print:hidden">
          <BottomTabBar />
        </div>
      </div>
    </div>
  );
}
