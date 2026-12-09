/**
 * Tipos principales de la carta digital, carrito, pedidos y configuración
 * de ANTONIO – Lomos & Costillas.
 */

export type ProteinType = 'cerdo' | 'cordero' | 'pollo' | 'lomo' | 'trucha' | 'cuy';

export type ProductTag =
  | 'La más pedida'
  | 'Especialidad de la casa'
  | 'Para compartir'
  | 'Picante'
  | 'Nuevo';

export interface OptionItem {
  id: string;
  label: string;
  priceDelta: number;
}

export interface OptionGroup {
  id: string;
  label: string;
  required: boolean;
  min: number;
  max: number;
  options: OptionItem[];
}

export interface Category {
  id: string;
  name: string;
  subtitle: string;
  /** Color sólido o gradiente CSS para cabeceras, chips y acentos */
  color: string;
  /** Color de contraste para texto sobre la cinta/chip */
  textColor?: string;
  /** Icono semántico de la categoría */
  icon: string;
  order: number;
}

export interface Product {
  id: string;
  categoryId: string;
  name: string;
  tagline: string;
  description: string;
  /** Precio base en Soles (PEN). Si tiene variantes de tamaño, representa el precio mínimo. */
  price: number;
  /** Ruta relativa o DataURL/WebP del plato */
  image: string;
  tags: ProductTag[];
  protein: ProteinType[];
  available: boolean;
  popular: boolean;
  order: number;
  optionGroups: OptionGroup[];
}

export interface DaySchedule {
  open: string; // HH:mm
  close: string; // HH:mm
  closed?: boolean;
}

export interface Settings {
  restaurantName: string;
  slogan: string;
  address: string;
  addressReference: string;
  city: string;
  whatsapp: string; // Ej: "51972636912"
  displayPhone: string; // Ej: "972 636 912"
  deliveryFee: number;
  notice: string; // Aviso temporal ("Hoy no hay cuy", etc.)
  welcomeMessage: string;
  adminPin: string;
  schedule: Record<number, DaySchedule>; // 0=Dom, 1=Lun ... 6=Sab
  instagramUrl?: string;
  facebookUrl?: string;
  mapsUrl: string;
}

export type OrderMode = 'local' | 'pickup' | 'delivery';
export type PaymentMethod = 'Efectivo' | 'Yape' | 'Plin';

export interface SelectedOption {
  groupId: string;
  groupLabel: string;
  optionId: string;
  optionLabel: string;
  priceDelta: number;
}

export interface CartItem {
  cartItemId: string;
  productId: string;
  name: string;
  image: string;
  unitBasePrice: number;
  selectedOptions: SelectedOption[];
  note: string;
  quantity: number;
}

export interface CustomerInfo {
  name: string;
  phone: string;
  tableNumber: string;
  pickupTime: string;
  address: string;
  reference: string;
  coords?: {
    lat: number;
    lng: number;
  };
}

export interface PendingOrder {
  code: string;
  mode: OrderMode;
  customer: CustomerInfo;
  paymentMethod: PaymentMethod;
  cashPaidWith?: string;
  items: CartItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  whatsappText: string;
  whatsappUrl: string;
  createdAt: string;
  sent: boolean;
}

export interface MenuDatabasePayload {
  categories: Category[];
  products: Product[];
  settings: Settings;
  version: number;
}
