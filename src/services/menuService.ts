/**
 * Capa de acceso a datos desacoplada (menuService.ts).
 * Actualmente persiste en localStorage; diseñada para migrar a Supabase
 * (tablas: categories, products, option_groups, options, settings, orders)
 * sin reescribir los componentes de la interfaz.
 */
import {INITIAL_MENU_PAYLOAD} from '../data/menu.data';
import type {Category, MenuDatabasePayload, Product, Settings} from '../types/menu';

const STORAGE_KEY = 'antonio_menu_db_v1';
const CURRENT_SCHEMA_VERSION = 3;

const INITIAL_IMAGE_BY_ID = new Map(
  INITIAL_MENU_PAYLOAD.products.map((p) => [p.id, p.image])
);

const FALLBACK_IMAGE_BY_CATEGORY: Record<string, string> = {
  'pa-empezar': '/photos/entradas-huancaina.jpg',
  'pa-picar': '/photos/costillas-bbq.jpg',
  'comete-un-lomazo': '/photos/lomo-saltado.jpg',
  'tus-costillitas': '/photos/costillas-bbq.jpg',
  'combinados-barrio': '/photos/lomo-saltado.jpg',
  'trios-y-duos': '/photos/lomo-saltado.jpg',
  'a-la-parrilla': '/photos/parrilla-cuy.jpg',
  'tipicos-antonio': '/photos/ceviche-trucha.jpg',
  'guarniciones-extras': '/photos/entradas-huancaina.jpg',
  'bebidas-sanos': '/photos/bebidas-maracuya.jpg',
  refrescantes: '/photos/bebidas-maracuya.jpg',
  'bebidas-cerveza': '/photos/bebidas-maracuya.jpg',
};

function migrateLegacyImages(products: Product[]): {
  products: Product[];
  migrated: boolean;
} {
  let migrated = false;
  const next = products.map((p) => {
    if (
      !p.image ||
      p.image.startsWith('/dishes/') ||
      p.image.startsWith('/src/assets/images/')
    ) {
      migrated = true;
      const replacement =
        INITIAL_IMAGE_BY_ID.get(p.id) ||
        FALLBACK_IMAGE_BY_CATEGORY[p.categoryId] ||
        '/photos/lomo-saltado.jpg';
      return {...p, image: replacement};
    }
    return p;
  });
  return {products: next, migrated};
}

function clonePayload<T>(data: T): T {
  return JSON.parse(JSON.stringify(data)) as T;
}

export const menuService = {
  /** Obtiene la carta completa desde almacenamiento local o semilla inicial */
  async getMenuData(): Promise<MenuDatabasePayload> {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return clonePayload(INITIAL_MENU_PAYLOAD);
      }
      const parsed = JSON.parse(raw) as Partial<MenuDatabasePayload>;
      if (
        !parsed ||
        !Array.isArray(parsed.categories) ||
        !Array.isArray(parsed.products) ||
        !parsed.settings
      ) {
        return clonePayload(INITIAL_MENU_PAYLOAD);
      }
      const {products: upgradedProducts, migrated} = migrateLegacyImages(
        parsed.products
      );
      const result: MenuDatabasePayload = {
        categories: parsed.categories,
        products: upgradedProducts,
        settings: {...INITIAL_MENU_PAYLOAD.settings, ...parsed.settings},
        version: CURRENT_SCHEMA_VERSION,
      };
      if (migrated || (parsed.version ?? 1) < CURRENT_SCHEMA_VERSION) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(result));
      }
      return result;
    } catch {
      return clonePayload(INITIAL_MENU_PAYLOAD);
    }
  },

  /** Guarda el estado completo de la carta y configuración */
  async saveMenuData(payload: MenuDatabasePayload): Promise<MenuDatabasePayload> {
    const normalized: MenuDatabasePayload = {
      ...payload,
      version: CURRENT_SCHEMA_VERSION,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
    return clonePayload(normalized);
  },

  /** Actualiza categorías (orden, edición o creación) */
  async saveCategories(categories: Category[]): Promise<void> {
    const current = await this.getMenuData();
    current.categories = categories;
    await this.saveMenuData(current);
  },

  /** Actualiza productos (precio, stock, foto, orden, etc.) */
  async saveProducts(products: Product[]): Promise<void> {
    const current = await this.getMenuData();
    current.products = products;
    await this.saveMenuData(current);
  },

  /** Actualiza configuración del local (WhatsApp, horarios, aviso, PIN) */
  async saveSettings(settings: Settings): Promise<void> {
    const current = await this.getMenuData();
    current.settings = settings;
    await this.saveMenuData(current);
  },

  /** Restaura la carta original de fábrica */
  async resetToDefault(): Promise<MenuDatabasePayload> {
    localStorage.removeItem(STORAGE_KEY);
    return clonePayload(INITIAL_MENU_PAYLOAD);
  },

  /** Exporta JSON formateado para respaldo */
  exportJson(payload: MenuDatabasePayload): string {
    return JSON.stringify(payload, null, 2);
  },

  /** Valida e importa un archivo JSON de respaldo */
  async importJson(rawJson: string): Promise<MenuDatabasePayload> {
    const parsed = JSON.parse(rawJson) as MenuDatabasePayload;
    if (
      !Array.isArray(parsed.categories) ||
      !Array.isArray(parsed.products) ||
      !parsed.settings
    ) {
      throw new Error('El archivo JSON no tiene la estructura válida de carta Antonio.');
    }
    return this.saveMenuData(parsed);
  },
};
