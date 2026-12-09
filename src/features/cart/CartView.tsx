/**
 * Vista de Carrito y Checkout por WhatsApp:
 * - Líneas con miniatura, opciones, notas, +/-, eliminar con deshacer
 * - Selector grande de modo de pedido: En el local (con soporte QR ?mesa=N), Para recoger, Delivery (GPS)
 * - Pago (Efectivo con vuelto / Yape / Plin)
 * - Mensaje formateado WhatsApp con código ANT-XXXX
 * - Soporte offline: guarda pedido pendiente para enviarlo al recuperar conexión
 */
import React, {useMemo, useState} from 'react';
import {AnimatePresence, motion} from 'motion/react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  LocateFixed,
  MapPin,
  MessageCircle,
  Minus,
  Plus,
  QrCode,
  RotateCcw,
  ShoppingBag,
  Store,
  Trash2,
  Truck,
  Undo2,
  Utensils,
  WifiOff,
} from 'lucide-react';
import {DishImage} from '../../components/DishImage';
import {useOnlineStatus} from '../../hooks/useOnlineStatus';
import {useAppStore} from '../../store/useAppStore';
import type {OrderMode, PaymentMethod, PendingOrder} from '../../types/menu';
import {track} from '../../utils/analytics';
import {
  buildWhatsAppOrder,
  formatPrice,
  generateOrderCode,
  getCartItemUnitPrice,
} from '../../utils/format';

const PICKUP_TIMES = ['En 15 min', 'En 20 min', 'En 30 min', 'En 45 min'];

export const CartView: React.FC = () => {
  const cart = useAppStore((s) => s.cart);
  const lastRemoved = useAppStore((s) => s.lastRemoved);
  const settings = useAppStore((s) => s.settings);
  const orderMode = useAppStore((s) => s.orderMode);
  const tableLockedFromQR = useAppStore((s) => s.tableLockedFromQR);
  const customer = useAppStore((s) => s.customer);
  const paymentMethod = useAppStore((s) => s.paymentMethod);
  const cashPaidWith = useAppStore((s) => s.cashPaidWith);
  const pendingOrders = useAppStore((s) => s.pendingOrders);

  const setActiveTab = useAppStore((s) => s.setActiveTab);
  const updateCartQuantity = useAppStore((s) => s.updateCartQuantity);
  const removeCartItem = useAppStore((s) => s.removeCartItem);
  const undoRemoveCartItem = useAppStore((s) => s.undoRemoveCartItem);
  const clearCart = useAppStore((s) => s.clearCart);
  const setOrderMode = useAppStore((s) => s.setOrderMode);
  const unlockQRTable = useAppStore((s) => s.unlockQRTable);
  const updateCustomer = useAppStore((s) => s.updateCustomer);
  const setPaymentMethod = useAppStore((s) => s.setPaymentMethod);
  const setCashPaidWith = useAppStore((s) => s.setCashPaidWith);
  const savePendingOrder = useAppStore((s) => s.savePendingOrder);
  const markOrderSent = useAppStore((s) => s.markOrderSent);

  const isOnline = useOnlineStatus();
  const [formError, setFormError] = useState<string | null>(null);
  const [locatingGps, setLocatingGps] = useState(false);
  const [gpsStatus, setGpsStatus] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<PendingOrder | null>(null);

  const subtotal = useMemo(
    () =>
      cart.reduce(
        (sum, item) => sum + getCartItemUnitPrice(item) * item.quantity,
        0
      ),
    [cart]
  );

  const deliveryFee = orderMode === 'delivery' ? settings.deliveryFee : 0;
  const total = subtotal + deliveryFee;

  const handleUseLocation = () => {
    if (!navigator.geolocation) {
      setGpsStatus('Tu navegador no permite geolocalización.');
      return;
    }
    setLocatingGps(true);
    setGpsStatus(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        updateCustomer({
          coords: {
            lat: Number(pos.coords.latitude.toFixed(6)),
            lng: Number(pos.coords.longitude.toFixed(6)),
          },
        });
        setLocatingGps(false);
        setGpsStatus('Ubicación GPS guardada para el repartidor.');
      },
      () => {
        setLocatingGps(false);
        setGpsStatus('No pudimos obtener tu ubicación. Escribe tu dirección exacta.');
      },
      {enableHighAccuracy: true, timeout: 8000}
    );
  };

  const validateCheckout = (): string | null => {
    if (cart.length === 0) return 'Agrega al menos un plato antes de enviar.';
    if (orderMode === 'local') {
      if (!customer.tableNumber.trim()) {
        return 'Ingresa el número de tu mesa para atenderte rápido.';
      }
    } else if (orderMode === 'pickup') {
      if (!customer.name.trim()) {
        return 'Ingresa tu nombre para preparar tu pedido para recoger.';
      }
    } else if (orderMode === 'delivery') {
      if (!customer.name.trim()) return 'Ingresa tu nombre completo.';
      if (!customer.phone.trim() || customer.phone.replace(/\D/g, '').length < 9) {
        return 'Ingresa un número de celular válido (9 dígitos).';
      }
      if (!customer.address.trim() && !customer.coords) {
        return 'Ingresa tu dirección o usa tu ubicación GPS.';
      }
    }
    if (paymentMethod === 'Efectivo' && cashPaidWith.trim()) {
      const paidNum = Number(cashPaidWith);
      if (Number.isNaN(paidNum) || paidNum < total) {
        return `El monto para vuelto debe ser mayor o igual a ${formatPrice(total)}.`;
      }
    }
    return null;
  };

  const handlePrepareOrder = () => {
    setFormError(null);
    const err = validateCheckout();
    if (err) {
      setFormError(err);
      return;
    }

    track('iniciar_checkout', {mode: orderMode, total, itemsCount: cart.length});

    const code = generateOrderCode();
    const {text, url} = buildWhatsAppOrder({
      code,
      mode: orderMode,
      customer,
      paymentMethod,
      cashPaidWith,
      items: cart,
      subtotal,
      deliveryFee,
      total,
      settings,
    });

    const orderRecord: PendingOrder = {
      code,
      mode: orderMode,
      customer: {...customer},
      paymentMethod,
      cashPaidWith,
      items: [...cart],
      subtotal,
      deliveryFee,
      total,
      whatsappText: text,
      whatsappUrl: url,
      createdAt: new Date().toISOString(),
      sent: isOnline,
    };

    savePendingOrder(orderRecord);
    setConfirmedOrder(orderRecord);

    if (isOnline) {
      track('enviar_whatsapp', {code, total, mode: orderMode});
      // Abrir enlace wa.me mediante elemento <a> para evitar bloqueos de window.open
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.target = '_blank';
      anchor.rel = 'noopener noreferrer';
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      clearCart();
    }
  };

  // Pantalla de confirmación post-pedido
  if (confirmedOrder) {
    return (
      <div className="px-4 pt-6 pb-28">
        <motion.div
          initial={{opacity: 0, scale: 0.95}}
          animate={{opacity: 1, scale: 1}}
          className="rounded-3xl bg-[#F2F2EC] dark:bg-[#34362B] p-6 border border-[#4FA33A]/30 shadow-lg text-center"
        >
          <div
            className={`w-16 h-16 mx-auto rounded-full flex items-center justify-center ${
              confirmedOrder.sent ? 'bg-[#4FA33A]/15 text-[#4FA33A]' : 'bg-[#F7922A]/20 text-[#F7922A]'
            }`}
          >
            {confirmedOrder.sent ? (
              <CheckCircle2 className="w-10 h-10" />
            ) : (
              <WifiOff className="w-9 h-9" />
            )}
          </div>

          <h1 className="font-display text-3xl text-[#1F1F1B] dark:text-[#F2F2EC] mt-4">
            {confirmedOrder.sent ? '¡Pedido listo en WhatsApp!' : 'Pedido guardado sin conexión'}
          </h1>
          <p className="text-sm font-semibold text-[#4FA33A] mt-1">
            Código: {confirmedOrder.code}
          </p>
          <p className="text-sm text-[#52524A] dark:text-[#ABADA9] mt-2 leading-relaxed">
            {confirmedOrder.sent
              ? 'Si no se abrió WhatsApp automáticamente, toca el botón verde de abajo para enviar tu mensaje al local.'
              : 'No tienes señal ahora mismo. Guardamos tu pedido; apenas te reconectes, envíalo por WhatsApp con un toque.'}
          </p>

          <div className="mt-5 p-4 rounded-2xl bg-[#E5E6DD] dark:bg-[#2A2B22] text-left text-xs font-mono whitespace-pre-wrap text-[#1F1F1B] dark:text-[#D9DAD0] max-h-56 overflow-y-auto selectable-text">
            {confirmedOrder.whatsappText}
          </div>

          <div className="mt-5 space-y-2.5">
            <a
              href={confirmedOrder.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                markOrderSent(confirmedOrder.code);
                clearCart();
                track('enviar_whatsapp', {
                  code: confirmedOrder.code,
                  total: confirmedOrder.total,
                  mode: confirmedOrder.mode,
                });
              }}
              className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-[#4FA33A] hover:bg-[#3B8229] text-white font-semibold text-sm flex items-center justify-center gap-2 shadow"
            >
              <MessageCircle className="w-5 h-5" />
              <span>Enviar por WhatsApp ahora</span>
            </a>

            <button
              type="button"
              onClick={() => {
                setConfirmedOrder(null);
                setActiveTab('carta');
              }}
              className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-[#E5E6DD] dark:bg-[#2A2B22] text-[#1F1F1B] dark:text-[#D9DAD0] font-semibold text-sm cursor-pointer"
            >
              Volver a la carta
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  const unsentOrders = pendingOrders.filter((o) => !o.sent);

  return (
    <div className="px-4 pt-4 pb-28">
      <div className="flex items-center justify-between gap-2 mb-3">
        <div>
          <h1 className="font-display text-3xl text-[#1F1F1B] dark:text-[#F2F2EC] tracking-wide">
            Tu Pedido
          </h1>
          <p className="text-xs text-[#52524A] dark:text-[#ABADA9]">
            Se envía directo al WhatsApp de Antonio sin comisiones.
          </p>
        </div>
        {cart.length > 0 && (
          <button
            type="button"
            onClick={clearCart}
            className="min-h-[40px] px-3 rounded-xl text-xs font-semibold text-[#5A1E3B] dark:text-[#FCA5A5] hover:bg-black/5 cursor-pointer"
          >
            Vaciar
          </button>
        )}
      </div>

      {/* Pedidos pendientes guardados offline */}
      {unsentOrders.length > 0 && (
        <div className="mb-4 p-3.5 rounded-2xl bg-[#5A1E3B] text-[#F2F2EC] space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-[#F7922A]">
            Pedidos pendientes por enviar ({unsentOrders.length})
          </p>
          {unsentOrders.map((po) => (
            <div
              key={po.code}
              className="flex items-center justify-between gap-2 bg-black/20 rounded-xl p-2.5"
            >
              <div className="text-xs">
                <p className="font-bold">
                  {po.code} · {formatPrice(po.total)}
                </p>
                <p className="text-white/75">{po.items.length} productos</p>
              </div>
              <a
                href={po.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => markOrderSent(po.code)}
                className="min-h-[38px] px-3 rounded-lg bg-[#4FA33A] text-white text-xs font-bold inline-flex items-center gap-1.5"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>Enviar</span>
              </a>
            </div>
          ))}
        </div>
      )}

      {/* Toast deshacer eliminación */}
      <AnimatePresence>
        {lastRemoved && (
          <motion.div
            initial={{opacity: 0, y: -8}}
            animate={{opacity: 1, y: 0}}
            exit={{opacity: 0, y: -8}}
            className="mb-3 p-3 rounded-xl bg-[#2A2B22] text-[#F2F2EC] flex items-center justify-between gap-2 shadow"
          >
            <span className="text-xs sm:text-sm truncate">
              Quitaste <strong>{lastRemoved.item.name}</strong>
            </span>
            <button
              type="button"
              onClick={undoRemoveCartItem}
              className="min-h-[36px] px-3 rounded-lg bg-[#4FA33A] text-white text-xs font-bold flex items-center gap-1 shrink-0 cursor-pointer"
            >
              <Undo2 className="w-3.5 h-3.5" />
              <span>Deshacer</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Estado de carrito vacío */}
      {cart.length === 0 ? (
        <motion.div
          initial={{opacity: 0, scale: 0.96, y: 10}}
          animate={{opacity: 1, scale: 1, y: 0}}
          transition={{duration: 0.3, ease: [0.16, 1, 0.3, 1]}}
          className="mt-6 rounded-3xl bg-white dark:bg-[#34362B] border border-[#1F1F1B]/8 dark:border-[#D9DAD0]/10 p-8 text-center shadow-xs"
        >
          <ShoppingBag className="w-12 h-12 mx-auto text-[#ABADA9] mb-3" />
          <h2 className="font-display text-2xl text-[#1F1F1B] dark:text-[#F2F2EC]">
            Tu pedido está vacío
          </h2>
          <p className="text-sm text-[#52524A] dark:text-[#ABADA9] mt-1 max-w-xs mx-auto">
            Anímate por unas costillitas BBQ, un lomazo al wok o un trío de barrio.
          </p>
          <motion.button
            type="button"
            whileTap={{scale: 0.95}}
            onClick={() => setActiveTab('carta')}
            className="mt-5 min-h-[48px] px-6 py-3 rounded-xl bg-[#4FA33A] text-white font-semibold text-sm inline-flex items-center gap-2 shadow cursor-pointer"
          >
            <Utensils className="w-4 h-4" />
            <span>Ir a ver la carta</span>
          </motion.button>
        </motion.div>
      ) : (
        <div className="space-y-5">
          {/* Lista de platos en el carrito */}
          <div className="space-y-2.5">
            <AnimatePresence initial={false}>
              {cart.map((item) => {
                const unit = getCartItemUnitPrice(item);
                return (
                  <motion.div
                    key={item.cartItemId}
                    layout
                    initial={{opacity: 0, y: 10, scale: 0.98}}
                    animate={{opacity: 1, y: 0, scale: 1}}
                    exit={{opacity: 0, x: -30, scale: 0.95}}
                    transition={{duration: 0.22}}
                    className="rounded-2xl bg-white dark:bg-[#34362B] border border-[#1F1F1B]/8 dark:border-[#D9DAD0]/10 p-3 flex gap-3 items-start shadow-xs"
                  >
                    <DishImage
                      src={item.image}
                      alt={item.name}
                      className="w-16 h-16 rounded-xl"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-display text-lg leading-tight text-[#1F1F1B] dark:text-[#F2F2EC]">
                          {item.name}
                        </h3>
                        <motion.button
                          type="button"
                          whileTap={{scale: 0.85}}
                          onClick={() => removeCartItem(item.cartItemId)}
                          aria-label={`Eliminar ${item.name}`}
                          className="min-w-[36px] min-h-[36px] -mt-1 -mr-1 rounded-lg flex items-center justify-center text-[#6A6A60] hover:text-[#B91C1C] cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </motion.button>
                      </div>

                      {item.selectedOptions.length > 0 && (
                        <p className="text-xs text-[#52524A] dark:text-[#ABADA9] mt-0.5">
                          {item.selectedOptions
                            .map((o) => o.optionLabel)
                            .join(' · ')}
                        </p>
                      )}

                      {item.note && (
                        <p className="text-xs italic text-[#5A1E3B] dark:text-[#FDBA74] mt-0.5">
                          Nota: {item.note}
                        </p>
                      )}

                      <div className="mt-2 flex items-center justify-between gap-2">
                        <span className="font-display text-lg tabular-nums text-[#1F1F1B] dark:text-[#F2F2EC]">
                          {formatPrice(unit * item.quantity)}
                        </span>

                        <div className="flex items-center rounded-xl bg-[#F2EFE6] dark:bg-[#2A2B22] border border-[#1F1F1B]/10">
                          <motion.button
                            type="button"
                            whileTap={{scale: 0.85}}
                            onClick={() => updateCartQuantity(item.cartItemId, -1)}
                            aria-label="Restar unidad"
                            className="min-w-[38px] min-h-[38px] flex items-center justify-center cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </motion.button>
                          <span className="w-7 text-center text-sm font-bold tabular-nums">
                            {item.quantity}
                          </span>
                          <motion.button
                            type="button"
                            whileTap={{scale: 0.85}}
                            onClick={() => updateCartQuantity(item.cartItemId, 1)}
                            aria-label="Sumar unidad"
                            className="min-w-[38px] min-h-[38px] flex items-center justify-center cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </motion.button>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>

          {/* Selector grande de modo de pedido */}
          <section className="rounded-2xl bg-[#F2F2EC] dark:bg-[#34362B] p-4 border border-[#1F1F1B]/8 dark:border-[#D9DAD0]/10">
            <h2 className="font-display text-xl text-[#1F1F1B] dark:text-[#F2F2EC] mb-2.5">
              1. ¿Cómo quieres recibir tu pedido?
            </h2>

            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  {id: 'local', label: 'En el local', icon: Utensils},
                  {id: 'pickup', label: 'Para recoger', icon: Store},
                  {id: 'delivery', label: 'Delivery', icon: Truck},
                ] as Array<{
                  id: OrderMode;
                  label: string;
                  icon: React.ComponentType<{className?: string}>;
                }>
              ).map((m) => {
                const Icon = m.icon;
                const active = orderMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setFormError(null);
                      setOrderMode(m.id);
                    }}
                    className={`min-h-[68px] p-2 rounded-xl flex flex-col items-center justify-center gap-1.5 text-xs font-bold border transition-all cursor-pointer ${
                      active
                        ? 'bg-[#2A2B22] text-[#F2F2EC] border-[#4FA33A] ring-2 ring-[#4FA33A]/40 dark:bg-[#4FA33A] dark:text-white'
                        : 'bg-[#E5E6DD] dark:bg-[#2A2B22] text-[#3D3D35] dark:text-[#D9DAD0] border-transparent'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    <span>{m.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Campos dinámicos por modo */}
            <div className="mt-4 space-y-3">
              {orderMode === 'local' && (
                <>
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label
                        htmlFor="mesa-input"
                        className="text-sm font-semibold text-[#1F1F1B] dark:text-[#F2F2EC]"
                      >
                        Número de mesa *
                      </label>
                      {tableLockedFromQR && (
                        <button
                          type="button"
                          onClick={unlockQRTable}
                          className="text-xs font-semibold text-[#3B8229] dark:text-[#86EFAC] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>Cambiar</span>
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <input
                        id="mesa-input"
                        type="text"
                        inputMode="numeric"
                        readOnly={tableLockedFromQR}
                        value={customer.tableNumber}
                        onChange={(e) =>
                          updateCustomer({tableNumber: e.target.value})
                        }
                        placeholder="Ej: 5"
                        className={`w-full min-h-[48px] px-3.5 py-2.5 rounded-xl border text-[15px] ${
                          tableLockedFromQR
                            ? 'bg-[#E5E6DD]/70 dark:bg-[#23241C] border-[#4FA33A] text-[#1F1F1B] dark:text-[#F2F2EC] font-bold'
                            : 'bg-[#E5E6DD] dark:bg-[#2A2B22] border-[#1F1F1B]/15 text-[#1F1F1B] dark:text-[#F2F2EC]'
                        }`}
                      />
                      {tableLockedFromQR && (
                        <QrCode className="w-4 h-4 text-[#4FA33A] absolute right-3.5 top-1/2 -translate-y-1/2" />
                      )}
                    </div>
                  </div>
                  <div>
                    <label
                      htmlFor="local-name"
                      className="block text-sm font-semibold mb-1"
                    >
                      Tu nombre (opcional)
                    </label>
                    <input
                      id="local-name"
                      type="text"
                      value={customer.name}
                      onChange={(e) => updateCustomer({name: e.target.value})}
                      placeholder="Ej: Luis"
                      className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl bg-[#E5E6DD] dark:bg-[#2A2B22] border border-[#1F1F1B]/15 text-[15px]"
                    />
                  </div>
                </>
              )}

              {orderMode === 'pickup' && (
                <>
                  <div>
                    <label
                      htmlFor="pickup-name"
                      className="block text-sm font-semibold mb-1"
                    >
                      Tu nombre *
                    </label>
                    <input
                      id="pickup-name"
                      type="text"
                      value={customer.name}
                      onChange={(e) => updateCustomer({name: e.target.value})}
                      placeholder="¿A nombre de quién preparamos?"
                      className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl bg-[#E5E6DD] dark:bg-[#2A2B22] border border-[#1F1F1B]/15 text-[15px]"
                    />
                  </div>
                  <div>
                    <span className="block text-sm font-semibold mb-1.5">
                      Hora estimada de recojo
                    </span>
                    <div className="grid grid-cols-2 gap-2">
                      {PICKUP_TIMES.map((time) => (
                        <button
                          key={time}
                          type="button"
                          onClick={() => updateCustomer({pickupTime: time})}
                          className={`min-h-[42px] px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer border ${
                            customer.pickupTime === time
                              ? 'bg-[#2A2B22] text-white border-[#4FA33A] dark:bg-[#4FA33A]'
                              : 'bg-[#E5E6DD] dark:bg-[#2A2B22] border-transparent'
                          }`}
                        >
                          <Clock className="w-3.5 h-3.5" />
                          <span>{time}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}

              {orderMode === 'delivery' && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="del-name"
                        className="block text-sm font-semibold mb-1"
                      >
                        Nombre *
                      </label>
                      <input
                        id="del-name"
                        type="text"
                        value={customer.name}
                        onChange={(e) => updateCustomer({name: e.target.value})}
                        placeholder="Ej: María Pérez"
                        className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl bg-[#E5E6DD] dark:bg-[#2A2B22] border border-[#1F1F1B]/15 text-[15px]"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="del-phone"
                        className="block text-sm font-semibold mb-1"
                      >
                        Celular *
                      </label>
                      <input
                        id="del-phone"
                        type="tel"
                        inputMode="tel"
                        value={customer.phone}
                        onChange={(e) => updateCustomer({phone: e.target.value})}
                        placeholder="999 888 777"
                        className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl bg-[#E5E6DD] dark:bg-[#2A2B22] border border-[#1F1F1B]/15 text-[15px]"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label
                        htmlFor="del-address"
                        className="text-sm font-semibold"
                      >
                        Dirección en Huancayo *
                      </label>
                      <button
                        type="button"
                        onClick={handleUseLocation}
                        disabled={locatingGps}
                        className="text-xs font-bold text-[#3B8229] dark:text-[#86EFAC] inline-flex items-center gap-1 cursor-pointer"
                      >
                        <LocateFixed className="w-3.5 h-3.5" />
                        <span>
                          {locatingGps ? 'Ubicando...' : 'Usar mi ubicación'}
                        </span>
                      </button>
                    </div>
                    <input
                      id="del-address"
                      type="text"
                      value={customer.address}
                      onChange={(e) => updateCustomer({address: e.target.value})}
                      placeholder="Ej: Av. Mariscal Castilla #1240, El Tambo"
                      className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl bg-[#E5E6DD] dark:bg-[#2A2B22] border border-[#1F1F1B]/15 text-[15px]"
                    />
                    {gpsStatus && (
                      <p className="text-xs text-[#3B8229] dark:text-[#86EFAC] mt-1 flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 shrink-0" />
                        <span>{gpsStatus}</span>
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="del-ref"
                      className="block text-sm font-semibold mb-1"
                    >
                      Referencia (opcional)
                    </label>
                    <input
                      id="del-ref"
                      type="text"
                      value={customer.reference}
                      onChange={(e) =>
                        updateCustomer({reference: e.target.value})
                      }
                      placeholder="Ej: Portón negro frente al parque"
                      className="w-full min-h-[48px] px-3.5 py-2.5 rounded-xl bg-[#E5E6DD] dark:bg-[#2A2B22] border border-[#1F1F1B]/15 text-[15px]"
                    />
                  </div>
                </>
              )}
            </div>
          </section>

          {/* Método de pago */}
          <section className="rounded-2xl bg-[#F2F2EC] dark:bg-[#34362B] p-4 border border-[#1F1F1B]/8 dark:border-[#D9DAD0]/10">
            <h2 className="font-display text-xl text-[#1F1F1B] dark:text-[#F2F2EC] mb-2.5">
              2. Método de pago
            </h2>
            <div className="grid grid-cols-3 gap-2">
              {(['Yape', 'Plin', 'Efectivo'] as PaymentMethod[]).map((method) => {
                const active = paymentMethod === method;
                return (
                  <button
                    key={method}
                    type="button"
                    onClick={() => setPaymentMethod(method)}
                    className={`min-h-[44px] px-3 rounded-xl text-sm font-bold border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#2A2B22] text-white border-[#4FA33A] dark:bg-[#4FA33A]'
                        : 'bg-[#E5E6DD] dark:bg-[#2A2B22] border-transparent'
                    }`}
                  >
                    {method}
                  </button>
                );
              })}
            </div>

            {paymentMethod === 'Efectivo' && (
              <div className="mt-3">
                <label
                  htmlFor="cash-paid"
                  className="block text-xs font-semibold mb-1 text-[#52524A] dark:text-[#ABADA9]"
                >
                  ¿Con cuánto pagas? (para llevar vuelto)
                </label>
                <input
                  id="cash-paid"
                  type="number"
                  inputMode="decimal"
                  min={total}
                  step="1"
                  value={cashPaidWith}
                  onChange={(e) => setCashPaidWith(e.target.value)}
                  placeholder={`Ej: ${Math.ceil(total / 10) * 10 + 10}`}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#E5E6DD] dark:bg-[#2A2B22] border border-[#1F1F1B]/15 text-[15px]"
                />
              </div>
            )}
          </section>

          {/* Resumen de totales */}
          <section className="rounded-2xl bg-[#2A2B22] text-[#F2F2EC] p-4 shadow-md">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between">
                <span className="text-[#ABADA9]">Subtotal</span>
                <span className="tabular-nums font-semibold">
                  {formatPrice(subtotal)}
                </span>
              </div>
              {orderMode === 'delivery' && (
                <div className="flex justify-between">
                  <span className="text-[#ABADA9]">Delivery</span>
                  <span className="tabular-nums font-semibold">
                    {deliveryFee > 0 ? formatPrice(deliveryFee) : 'A coordinar'}
                  </span>
                </div>
              )}
              <div className="pt-2 border-t border-white/10 flex justify-between items-baseline">
                <span className="font-display text-xl tracking-wide">
                  Total estimado
                </span>
                <span className="font-display text-3xl text-[#86EFAC] tabular-nums">
                  {formatPrice(total)}
                </span>
              </div>
            </div>

            {formError && (
              <div
                role="alert"
                className="mt-3 p-3 rounded-xl bg-[#5A1E3B] text-[#FECDD3] text-xs font-medium flex items-center gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <button
              type="button"
              onClick={handlePrepareOrder}
              className="mt-4 w-full min-h-[52px] px-4 py-3 rounded-xl bg-[#4FA33A] hover:bg-[#3B8229] text-white font-bold text-[15px] flex items-center justify-center gap-2 shadow-lg cursor-pointer active:scale-[0.98] transition-transform"
            >
              <MessageCircle className="w-5 h-5" />
              <span>
                {isOnline
                  ? 'Enviar pedido por WhatsApp'
                  : 'Guardar pedido (sin conexión)'}
              </span>
            </button>
          </section>
        </div>
      )}
    </div>
  );
};
