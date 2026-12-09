/**
 * Abstracción ligera de analítica sin cookies lista para conectar (Plausible, GA4 o Supabase).
 */

export type AnalyticsEventName =
  | 'ver_plato'
  | 'agregar_carrito'
  | 'iniciar_checkout'
  | 'enviar_whatsapp'
  | 'instalar_app';

export function track(event: AnalyticsEventName, props?: Record<string, unknown>): void {
  // Punto de extensión sin cookies: listo para conectar con proveedor externo
  void event;
  void props;
}
