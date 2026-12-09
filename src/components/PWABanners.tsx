/**
 * Componentes PWA:
 * 1. Banner discreto sin conexión.
 * 2. Toast "Nueva versión disponible – Actualizar" (Workbox registerType: "prompt").
 * 3. Banner/Modal de instalación Android (beforeinstallprompt) y guía visual paso a paso iOS Safari.
 */
import React, {useState} from 'react';
import {AnimatePresence, motion} from 'motion/react';
import {Download, PlusSquare, RefreshCw, Share, WifiOff, X} from 'lucide-react';
import {useRegisterSW} from 'virtual:pwa-register/react';
import {useOnlineStatus} from '../hooks/useOnlineStatus';
import {usePWAInstall} from '../hooks/usePWAInstall';

export const OfflineBanner: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="bg-[#5A1E3B] text-[#F2F2EC] px-3.5 py-2 text-xs font-medium flex items-center gap-2 border-b border-white/10"
    >
      <WifiOff className="w-4 h-4 shrink-0 text-[#F7922A]" />
      <span>
        Sin conexión – puedes seguir viendo la carta; el pedido se enviará por WhatsApp cuando tengas internet.
      </span>
    </div>
  );
};

export const SWUpdateToast: React.FC = () => {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW();

  if (!needRefresh) return null;

  return (
    <div
      role="status"
      className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-24px)] max-w-[456px] rounded-2xl bg-[#2A2B22] text-[#F2F2EC] shadow-xl border border-[#4FA33A] p-3.5 flex items-center justify-between gap-3"
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <RefreshCw className="w-4 h-4 text-[#4FA33A] shrink-0" />
        <p className="text-xs sm:text-sm font-medium leading-snug">
          Nueva versión disponible de la carta
        </p>
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={() => updateServiceWorker(true)}
          className="min-h-[38px] px-3 rounded-lg bg-[#4FA33A] text-white text-xs font-bold cursor-pointer"
        >
          Actualizar
        </button>
        <button
          type="button"
          onClick={() => setNeedRefresh(false)}
          aria-label="Cerrar aviso de actualización"
          className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg hover:bg-white/10 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

export const PWAInstallBanner: React.FC<{
  showManualTrigger?: boolean;
}> = ({showManualTrigger = false}) => {
  const {
    isInstallable,
    isInstalled,
    isIOS,
    shouldShowPromptBanner,
    install,
    dismissFor7Days,
  } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  return (
    <>
      {/* Botón manual opcional (usado en la pestaña Info) */}
      {showManualTrigger && (isInstallable || isIOS) && (
        <button
          type="button"
          onClick={() => {
            if (isInstallable) {
              void install();
            } else {
              setShowIOSGuide(true);
            }
          }}
          className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-[#2A2B22] dark:bg-[#4FA33A] text-[#F2F2EC] font-semibold text-sm flex items-center justify-center gap-2 shadow cursor-pointer"
        >
          <Download className="w-4 h-4" />
          <span>{isIOS ? 'Cómo instalar en iPhone / iPad' : 'Instalar app en tu celular'}</span>
        </button>
      )}

      {/* Banner flotante no intrusivo (tras 2 interacciones o 20 s) */}
      {!showManualTrigger && (
        <AnimatePresence>
          {shouldShowPromptBanner && (
            <motion.div
              initial={{opacity: 0, y: 24}}
              animate={{opacity: 1, y: 0}}
              exit={{opacity: 0, y: 24}}
              className="fixed bottom-[76px] left-1/2 -translate-x-1/2 z-30 w-[calc(100%-24px)] max-w-[456px] rounded-2xl bg-[#2A2B22] text-[#F2F2EC] border border-[#4FA33A]/50 shadow-xl p-3 flex items-center justify-between gap-2.5"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  src="/icons/pwa-96x96.png"
                  alt="Ícono Antonio"
                  className="w-10 h-10 rounded-xl shrink-0"
                />
                <div className="min-w-0">
                  <p className="font-display text-base leading-none tracking-wide">
                    Instala la carta de Antonio
                  </p>
                  <p className="text-xs text-[#ABADA9] truncate mt-0.5">
                    Ábrela al toque, incluso sin señal en el local
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    if (isInstallable) {
                      void install();
                    } else {
                      setShowIOSGuide(true);
                    }
                  }}
                  className="min-h-[40px] px-3 rounded-xl bg-[#4FA33A] text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                >
                  Instalar
                </button>
                <button
                  type="button"
                  onClick={dismissFor7Days}
                  className="min-h-[40px] px-2 text-xs text-[#ABADA9] hover:text-white cursor-pointer whitespace-nowrap"
                >
                  Ahora no
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      )}

      {/* Guía visual paso a paso para iOS Safari */}
      <AnimatePresence>
        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
            <motion.div
              initial={{opacity: 0, scale: 0.95, y: 20}}
              animate={{opacity: 1, scale: 1, y: 0}}
              exit={{opacity: 0, scale: 0.95, y: 20}}
              role="dialog"
              aria-modal="true"
              aria-label="Instalar Antonio en iPhone o iPad"
              className="w-full max-w-sm rounded-3xl bg-[#F2F2EC] dark:bg-[#2A2B22] text-[#1F1F1B] dark:text-[#D9DAD0] p-5 shadow-2xl border border-[#1F1F1B]/10"
            >
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-display text-2xl tracking-wide">
                  Instalar en iPhone / iPad
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Cerrar guía iOS"
                  className="min-w-[40px] min-h-[40px] rounded-full flex items-center justify-center cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <ol className="space-y-3 text-sm">
                <li className="flex items-start gap-3 p-3 rounded-xl bg-[#E5E6DD] dark:bg-[#35372C]">
                  <span className="w-7 h-7 rounded-lg bg-[#3BB8E0] text-[#1F1F1B] font-bold flex items-center justify-center shrink-0">
                    <Share className="w-4 h-4" />
                  </span>
                  <span>
                    1. Toca el botón <strong>Compartir</strong> en la barra inferior de Safari.
                  </span>
                </li>
                <li className="flex items-start gap-3 p-3 rounded-xl bg-[#E5E6DD] dark:bg-[#35372C]">
                  <span className="w-7 h-7 rounded-lg bg-[#4FA33A] text-white font-bold flex items-center justify-center shrink-0">
                    <PlusSquare className="w-4 h-4" />
                  </span>
                  <span>
                    2. Desliza y elige <strong>Añadir a pantalla de inicio</strong>.
                  </span>
                </li>
              </ol>

              <button
                type="button"
                onClick={() => {
                  setShowIOSGuide(false);
                  dismissFor7Days();
                }}
                className="mt-4 w-full min-h-[48px] rounded-xl bg-[#2A2B22] dark:bg-[#4FA33A] text-white font-semibold text-sm cursor-pointer"
              >
                ¡Entendido!
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};
