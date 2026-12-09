/**
 * Utilidades de formato de moneda, búsqueda tolerante a tildes, horarios y mensajes WhatsApp.
 */
import type {CartItem, CustomerInfo, OrderMode, PaymentMethod, Product, Settings} from '../types/menu';

/** Formatea montos en Soles peruanos: "S/ 28.00" */
export function formatPrice(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `S/ ${safe.toFixed(2)}`;
}

/** Normaliza texto eliminando tildes y mayúsculas para búsqueda tolerante */
export function normalizeText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/** Calcula el precio mínimo y máximo de un producto según sus opciones */
export function getProductPriceRange(product: Product): {min: number; max: number} {
  let min = product.price;
  let max = product.price;

  for (const group of product.optionGroups) {
    if (group.options.length === 0) continue;
    const deltas = group.options.map((o) => o.priceDelta);
    const minDelta = Math.min(...deltas);
    const maxDelta = Math.max(...deltas);
    if (group.required) {
      min += minDelta;
    }
    max += maxDelta;
  }

  return {min, max};
}

/** Evalúa si el restaurante está abierto según el horario configurado (hora local) */
export function getRestaurantOpenStatus(settings: Settings): {
  isOpen: boolean;
  label: string;
  detail: string;
} {
  const now = new Date();
  const day = now.getDay();
  const today = settings.schedule[day];
  if (!today || today.closed) {
    return {
      isOpen: false,
      label: 'Cerrado hoy',
      detail: 'Puedes explorar la carta y armar tu pedido',
    };
  }

  const [oh, om] = today.open.split(':').map(Number);
  const [ch, cm] = today.close.split(':').map(Number);
  const currentMins = now.getHours() * 60 + now.getMinutes();
  const openMins = oh * 60 + om;
  const closeMins = ch * 60 + cm;

  const isOpen = currentMins >= openMins && currentMins <= closeMins;
  return {
    isOpen,
    label: isOpen ? 'Abierto ahora' : 'Cerrado ahora',
    detail: `Horario de hoy: ${today.open} – ${today.close}`,
  };
}

/** Genera un código corto único de pedido, ej: ANT-0912 */
export function generateOrderCode(): string {
  const random = Math.floor(1000 + Math.random() * 9000);
  return `ANT-${random}`;
}

/** Calcula el precio unitario real de un ítem del carrito incluyendo modificadores */
export function getCartItemUnitPrice(item: CartItem): number {
  const extras = item.selectedOptions.reduce((sum, opt) => sum + opt.priceDelta, 0);
  return item.unitBasePrice + extras;
}

/** Construye el mensaje formateado para WhatsApp y su enlace wa.me */
export function buildWhatsAppOrder(params: {
  code: string;
  mode: OrderMode;
  customer: CustomerInfo;
  paymentMethod: PaymentMethod;
  cashPaidWith?: string;
  items: CartItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  settings: Settings;
}): {text: string; url: string} {
  const {
    code,
    mode,
    customer,
    paymentMethod,
    cashPaidWith,
    items,
    subtotal,
    deliveryFee,
    total,
    settings,
  } = params;

  const now = new Date();
  const timeStr = now.toLocaleTimeString('es-PE', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  const modeLine =
    mode === 'local'
      ? `Mesa ${customer.tableNumber.trim()}`
      : mode === 'pickup'
        ? `Para recoger (${customer.pickupTime || 'Lo antes posible'})`
        : 'Delivery';

  const lines: string[] = [
    `🍖 *NUEVO PEDIDO – ANTONIO*`,
    `🔖 Código: *${code}*`,
    `📍 Modo: ${modeLine}`,
  ];

  if (customer.name.trim()) {
    lines.push(`👤 Cliente: ${customer.name.trim()}`);
  }
  if (mode === 'delivery') {
    if (customer.phone.trim()) lines.push(`📱 Teléfono: ${customer.phone.trim()}`);
    if (customer.address.trim()) lines.push(`🏠 Dirección: ${customer.address.trim()}`);
    if (customer.reference.trim()) lines.push(`🧭 Referencia: ${customer.reference.trim()}`);
    if (customer.coords) {
      lines.push(
        `🗺️ Ubicación GPS: https://maps.google.com/?q=${customer.coords.lat},${customer.coords.lng}`
      );
    }
  }

  lines.push('──────────────');

  for (const item of items) {
    const unitPrice = getCartItemUnitPrice(item);
    const lineTotal = unitPrice * item.quantity;
    const opts =
      item.selectedOptions.length > 0
        ? ` (${item.selectedOptions.map((o) => `${o.groupLabel.replace(/^Elige\s+(un|una|el|tu)\s+/i, '')}: ${o.optionLabel}`).join('; ')})`
        : '';
    lines.push(`${item.quantity} × ${item.name}${opts} — ${formatPrice(lineTotal)}`);
    if (item.note.trim()) {
      lines.push(`   📝 ${item.note.trim()}`);
    }
  }

  lines.push('──────────────');
  if (mode === 'delivery') {
    lines.push(`Subtotal: ${formatPrice(subtotal)}`);
    lines.push(
      `🛵 Delivery: ${deliveryFee > 0 ? formatPrice(deliveryFee) : 'A coordinar'}`
    );
  }
  lines.push(`💰 *TOTAL: ${formatPrice(total)}*`);

  const paymentLine =
    paymentMethod === 'Efectivo' && cashPaidWith?.trim()
      ? `Efectivo (paga con S/ ${cashPaidWith.trim()})`
      : paymentMethod;
  lines.push(`💳 Pago: ${paymentLine}`);
  lines.push(`🕒 Hora: ${timeStr}`);

  const text = lines.join('\n');
  const cleanPhone = settings.whatsapp.replace(/[^\d]/g, '');
  const url = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`;
  return {text, url};
}

/** Vibración háptica sutil compatible con Android/PWA */
export function triggerHaptic(pattern: number | number[] = 12): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch {
    // Silencioso en navegadores sin soporte
  }
}
