/**
 * Estado global de la aplicación con Zustand + persistencia en localStorage.
 * Maneja carta, carrito, favoritos, datos del cliente, tema oscuro y pedidos pendientes offline.
 */
import {create} from 'zustand';
import {persist} from 'zustand/middleware';
import {DEFAULT_SETTINGS, INITIAL_CATEGORIES, INITIAL_PRODUCTS} from '../data/menu.data';
import {menuService} from '../services/menuService';
import type {
  CartItem,
  Category,
  CustomerInfo,
  OrderMode,
  PaymentMethod,
  PendingOrder,
  Product,
  SelectedOption,
  Settings,
} from '../types/menu';
import {track} from '../utils/analytics';
import {triggerHaptic} from '../utils/format';

export type MainTab = 'carta' | 'buscar' | 'pedido' | 'info';
export type ThemePreference = 'system' | 'light' | 'dark';

interface RemovedItemUndo {
  item: CartItem;
  index: number;
}

interface AppState {
  // Datos de la carta
  categories: Category[];
  products: Product[];
  settings: Settings;
  menuLoaded: boolean;

  // Navegación y UI
  showSplash: boolean;
  activeTab: MainTab;
  selectedProductId: string | null;
  upsellVisible: boolean;
  upsellSourceName: string;
  theme: ThemePreference;
  isDarkResolved: boolean;

  // Carrito y favoritos
  cart: CartItem[];
  lastRemoved: RemovedItemUndo | null;
  favorites: string[];

  // Checkout
  orderMode: OrderMode;
  tableLockedFromQR: boolean;
  customer: CustomerInfo;
  paymentMethod: PaymentMethod;
  cashPaidWith: string;
  pendingOrders: PendingOrder[];

  // Acciones de menú
  hydrateMenu: () => Promise<void>;
  setCategories: (categories: Category[]) => Promise<void>;
  setProducts: (products: Product[]) => Promise<void>;
  setSettings: (settings: Settings) => Promise<void>;
  resetMenuToDefault: () => Promise<void>;

  // Acciones de UI
  dismissSplash: () => void;
  setActiveTab: (tab: MainTab) => void;
  openProductSheet: (productId: string) => void;
  closeProductSheet: () => void;
  closeUpsell: () => void;
  setTheme: (theme: ThemePreference) => void;
  toggleDarkQuick: () => void;
  syncSystemTheme: () => void;

  // Acciones de carrito y favoritos
  addToCart: (params: {
    product: Product;
    selectedOptions: SelectedOption[];
    note: string;
    quantity: number;
    triggerUpsell?: boolean;
  }) => void;
  updateCartQuantity: (cartItemId: string, delta: number) => void;
  removeCartItem: (cartItemId: string) => void;
  undoRemoveCartItem: () => void;
  clearCart: () => void;
  toggleFavorite: (productId: string) => void;

  // Acciones de pedido
  setOrderMode: (mode: OrderMode) => void;
  applyQRTable: (tableNumber: string) => void;
  unlockQRTable: () => void;
  updateCustomer: (patch: Partial<CustomerInfo>) => void;
  setPaymentMethod: (method: PaymentMethod) => void;
  setCashPaidWith: (amount: string) => void;
  savePendingOrder: (order: PendingOrder) => void;
  markOrderSent: (code: string) => void;
}

function resolveDark(pref: ThemePreference): boolean {
  if (pref === 'dark') return true;
  if (pref === 'light') return false;
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  }
  return false;
}

function applyHtmlThemeClass(isDark: boolean): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (isDark) {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', isDark ? '#2A2B22' : '#2A2B22');
  }
}

function consumePullRefreshFlags(): {
  skipSplash: boolean;
  returnTab: MainTab | null;
} {
  if (typeof window === 'undefined') return {skipSplash: false, returnTab: null};
  try {
    const skip = sessionStorage.getItem('antonio_skip_splash_once') === '1';
    const tab = sessionStorage.getItem('antonio_return_tab') as MainTab | null;
    if (skip) sessionStorage.removeItem('antonio_skip_splash_once');
    if (tab) sessionStorage.removeItem('antonio_return_tab');
    const validTab =
      tab && ['carta', 'buscar', 'pedido', 'info'].includes(tab) ? tab : null;
    return {skipSplash: skip, returnTab: validTab};
  } catch {
    return {skipSplash: false, returnTab: null};
  }
}

const initialRefreshFlags = consumePullRefreshFlags();

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      categories: INITIAL_CATEGORIES,
      products: INITIAL_PRODUCTS,
      settings: DEFAULT_SETTINGS,
      menuLoaded: false,

      showSplash: !initialRefreshFlags.skipSplash,
      activeTab: initialRefreshFlags.returnTab || 'carta',
      selectedProductId: null,
      upsellVisible: false,
      upsellSourceName: '',
      theme: 'light',
      isDarkResolved: resolveDark('light'),

      cart: [],
      lastRemoved: null,
      favorites: [],

      orderMode: 'local',
      tableLockedFromQR: false,
      customer: {
        name: '',
        phone: '',
        tableNumber: '',
        pickupTime: 'En 20 min',
        address: '',
        reference: '',
      },
      paymentMethod: 'Yape',
      cashPaidWith: '',
      pendingOrders: [],

      hydrateMenu: async () => {
        const data = await menuService.getMenuData();
        const imageByProductId = new Map(
          data.products.map((p) => [p.id, p.image])
        );
        const migratedCart = get().cart.map((item) => {
          const freshImage = imageByProductId.get(item.productId);
          if (
            freshImage &&
            (!item.image ||
              item.image.startsWith('/dishes/') ||
              item.image.startsWith('/src/assets/images/'))
          ) {
            return {...item, image: freshImage};
          }
          return item;
        });
        set({
          categories: data.categories.sort((a, b) => a.order - b.order),
          products: data.products.sort((a, b) => a.order - b.order),
          settings: data.settings,
          cart: migratedCart,
          menuLoaded: true,
        });
      },

      setCategories: async (categories) => {
        const sorted = [...categories].sort((a, b) => a.order - b.order);
        set({categories: sorted});
        await menuService.saveCategories(sorted);
      },

      setProducts: async (products) => {
        const sorted = [...products].sort((a, b) => a.order - b.order);
        set({products: sorted});
        await menuService.saveProducts(sorted);
      },

      setSettings: async (settings) => {
        set({settings});
        await menuService.saveSettings(settings);
      },

      resetMenuToDefault: async () => {
        const fresh = await menuService.resetToDefault();
        set({
          categories: fresh.categories,
          products: fresh.products,
          settings: fresh.settings,
        });
      },

      dismissSplash: () => set({showSplash: false}),

      setActiveTab: (tab) => {
        triggerHaptic(6);
        set({activeTab: tab});
      },

      openProductSheet: (productId) => {
        const prod = get().products.find((p) => p.id === productId);
        if (prod) {
          track('ver_plato', {productId: prod.id, name: prod.name, price: prod.price});
        }
        triggerHaptic(8);
        set({selectedProductId: productId});
      },

      closeProductSheet: () => set({selectedProductId: null}),

      closeUpsell: () => set({upsellVisible: false}),

      setTheme: (theme) => {
        const isDark = resolveDark(theme);
        applyHtmlThemeClass(isDark);
        set({theme, isDarkResolved: isDark});
      },

      toggleDarkQuick: () => {
        const nextDark = !get().isDarkResolved;
        applyHtmlThemeClass(nextDark);
        set({theme: nextDark ? 'dark' : 'light', isDarkResolved: nextDark});
      },

      syncSystemTheme: () => {
        const pref = get().theme;
        const isDark = resolveDark(pref);
        applyHtmlThemeClass(isDark);
        set({isDarkResolved: isDark});
      },

      addToCart: ({product, selectedOptions, note, quantity, triggerUpsell = true}) => {
        const optionKey = selectedOptions
          .map((o) => `${o.groupId}:${o.optionId}`)
          .sort()
          .join('|');
        const cleanNote = note.trim();
        const cartItemId = `${product.id}__${optionKey}__${cleanNote}`;

        const current = get().cart;
        const existingIdx = current.findIndex((c) => c.cartItemId === cartItemId);

        let nextCart: CartItem[];
        if (existingIdx >= 0) {
          nextCart = current.map((item, idx) =>
            idx === existingIdx ? {...item, quantity: item.quantity + quantity} : item
          );
        } else {
          nextCart = [
            ...current,
            {
              cartItemId,
              productId: product.id,
              name: product.name,
              image: product.image,
              unitBasePrice: product.price,
              selectedOptions,
              note: cleanNote,
              quantity,
            },
          ];
        }

        triggerHaptic([14, 24, 14]);
        track('agregar_carrito', {
          productId: product.id,
          name: product.name,
          quantity,
        });

        // Mostrar upsell de guarniciones si es un plato principal (no bebidas/guarniciones)
        const skipUpsellCategories = [
          'guarniciones-extras',
          'bebidas-sanos',
          'refrescantes',
          'bebidas-cerveza',
        ];
        const shouldUpsell =
          triggerUpsell && !skipUpsellCategories.includes(product.categoryId);

        set({
          cart: nextCart,
          lastRemoved: null,
          upsellVisible: shouldUpsell,
          upsellSourceName: shouldUpsell ? product.name : '',
        });
      },

      updateCartQuantity: (cartItemId, delta) => {
        const current = get().cart;
        const idx = current.findIndex((c) => c.cartItemId === cartItemId);
        if (idx === -1) return;

        const target = current[idx];
        const nextQty = target.quantity + delta;
        if (nextQty <= 0) {
          const nextCart = current.filter((c) => c.cartItemId !== cartItemId);
          triggerHaptic(10);
          set({cart: nextCart, lastRemoved: {item: target, index: idx}});
          return;
        }

        triggerHaptic(6);
        set({
          cart: current.map((c) =>
            c.cartItemId === cartItemId ? {...c, quantity: nextQty} : c
          ),
        });
      },

      removeCartItem: (cartItemId) => {
        const current = get().cart;
        const idx = current.findIndex((c) => c.cartItemId === cartItemId);
        if (idx === -1) return;
        const removed = current[idx];
        triggerHaptic(12);
        set({
          cart: current.filter((c) => c.cartItemId !== cartItemId),
          lastRemoved: {item: removed, index: idx},
        });
      },

      undoRemoveCartItem: () => {
        const pending = get().lastRemoved;
        if (!pending) return;
        const copy = [...get().cart];
        copy.splice(Math.min(pending.index, copy.length), 0, pending.item);
        triggerHaptic(10);
        set({cart: copy, lastRemoved: null});
      },

      clearCart: () => set({cart: [], lastRemoved: null}),

      toggleFavorite: (productId) => {
        const favs = get().favorites;
        const exists = favs.includes(productId);
        triggerHaptic(10);
        set({
          favorites: exists
            ? favs.filter((id) => id !== productId)
            : [...favs, productId],
        });
      },

      setOrderMode: (mode) => set({orderMode: mode}),

      applyQRTable: (tableNumber) =>
        set((state) => ({
          orderMode: 'local',
          tableLockedFromQR: true,
          customer: {...state.customer, tableNumber},
        })),

      unlockQRTable: () => set({tableLockedFromQR: false}),

      updateCustomer: (patch) =>
        set((state) => ({
          customer: {...state.customer, ...patch},
        })),

      setPaymentMethod: (paymentMethod) => set({paymentMethod}),

      setCashPaidWith: (cashPaidWith) => set({cashPaidWith}),

      savePendingOrder: (order) =>
        set((state) => ({
          pendingOrders: [order, ...state.pendingOrders.slice(0, 9)],
        })),

      markOrderSent: (code) =>
        set((state) => ({
          pendingOrders: state.pendingOrders.map((o) =>
            o.code === code ? {...o, sent: true} : o
          ),
        })),
    }),
    {
      name: 'antonio_app_state_v1',
      partialize: (state) => ({
        cart: state.cart,
        favorites: state.favorites,
        orderMode: state.orderMode,
        customer: state.customer,
        paymentMethod: state.paymentMethod,
        cashPaidWith: state.cashPaidWith,
        theme: state.theme,
        pendingOrders: state.pendingOrders,
      }),
    }
  )
);
