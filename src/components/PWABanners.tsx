/**
 * Componentes PWA:
 * 1. Banner discreto sin conexión.
 * 2. Toast "Nueva versión disponible – Actualizar".
 * 3. Botón/Tarjeta y Banner de instalación nativa multiplataforma:
 *    - Android / Chromium: dispara el diálogo nativo del sistema (beforeinstallprompt)
 *      o guía visual si está en navegador alternativo / navegador interno (WhatsApp/IG).
 *    - iOS Safari: guía visual paso a paso (Compartir → Añadir a pantalla de inicio).
 */
import React, {useState} from 'react';
import {AnimatePresence, motion} from 'motion/react';
import {
  Check,
  Copy,
  Download,
  MoreVertical,
  PlusSquare,
  RefreshCw,
  Share,
  Smartphone,
  WifiOff,
  X,
} from 'lucide-react';
import {useRegisterSW} from 'virtual:pwa-register/react';
import {useOnlineStatus} from '../hooks/useOnlineStatus';
import {InstallPlatform, usePWAInstall} from '../hooks/usePWAInstall';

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

interface InstallGuideModalProps {
  open: boolean;
  platform: InstallPlatform;
  isInAppBrowser: boolean;
  onClose: () => void;
}

const InstallGuideModal: React.FC<InstallGuideModalProps> = ({
  open,
  platform,
  isInAppBrowser,
  onClose,
}) => {
  const [copiedUrl, setCopiedUrl] = useState(false);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.origin);
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      // Ignorar si no hay portapapeles
    }
  };

  const title =
    platform === 'ios'
      ? 'Instalar en iPhone / iPad'
      : platform === 'android'
        ? 'Instalar en tu Android'
        : 'Instalar como App';

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/65 backdrop-blur-xs">
          <motion.div
            initial={{opacity: 0, scale: 0.95, y: 24}}
            animate={{opacity: 1, scale: 1, y: 0}}
            exit={{opacity: 0, scale: 0.95, y: 24}}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className="w-full max-w-sm rounded-3xl bg-[#FAF7F0] dark:bg-[#2A2B22] text-[#1F1F1B] dark:text-[#D9DAD0] p-5 shadow-2xl border border-[#1F1F1B]/12 dark:border-white/10"
          >
            <div className="flex items-start justify-between gap-3 mb-3.5">
              <div className="flex items-center gap-2.5">
                <img
                  src="/icons/pwa-96x96.png"
                  alt="App Antonio"
                  className="w-11 h-11 rounded-2xl shadow-sm shrink-0"
                />
                <div>
                  <h3 className="font-display text-2xl leading-none tracking-wide">
                    {title}
                  </h3>
                  <p className="text-xs text-[#52524A] dark:text-[#ABADA9] mt-0.5">
                    Acceso directo en pantalla de inicio
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Cerrar guía de instalación"
                className="min-w-[38px] min-h-[38px] rounded-full bg-[#E5E6DD] dark:bg-[#35372C] flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isInAppBrowser && (
              <div className="mb-3 p-3 rounded-2xl bg-[#FFF7ED] dark:bg-[#3A2F22] border border-[#F7922A]/45 text-xs space-y-2">
                <p className="font-semibold text-[#9A3412] dark:text-[#FDBA74]">
                  Estás dentro de un navegador interno (WhatsApp, Instagram o similar).
                </p>
                <p className="text-[#52524A] dark:text-[#D9DAD0]">
                  Toca el menú <strong>(⋮)</strong> y elige <strong>Abrir en Chrome / Safari</strong> para ver el botón nativo de instalación.
                </p>
              </div>
            )}

            {platform === 'ios' ? (
              <ol className="space-y-2.5 text-sm">
                <li className="flex items-start gap-3 p-3 rounded-xl bg-[#EFECE3] dark:bg-[#35372C]">
                  <span className="w-7 h-7 rounded-lg bg-[#3BB8E0] text-[#1F1F1B] font-bold flex items-center justify-center shrink-0">
                    <Share className="w-4 h-4" />
                  </span>
                  <span>
                    1. En <strong>Safari</strong>, toca el botón <strong>Compartir</strong> en la barra inferior.
                  </span>
                </li>
                <li className="flex items-start gap-3 p-3 rounded-xl bg-[#EFECE3] dark:bg-[#35372C]">
                  <span className="w-7 h-7 rounded-lg bg-[#4FA33A] text-white font-bold flex items-center justify-center shrink-0">
                    <PlusSquare className="w-4 h-4" />
                  </span>
                  <span>
                    2. Desliza y toca <strong>Añadir a pantalla de inicio</strong> → <strong>Añadir</strong>.
                  </span>
                </li>
              </ol>
            ) : platform === 'android' ? (
              <ol className="space-y-2.5 text-sm">
                <li className="flex items-start gap-3 p-3 rounded-xl bg-[#EFECE3] dark:bg-[#35372C]">
                  <span className="w-7 h-7 rounded-lg bg-[#3BB8E0] text-[#1F1F1B] font-bold flex items-center justify-center shrink-0">
                    <MoreVertical className="w-4 h-4" />
                  </span>
                  <span>
                    1. Toca el menú <strong>⋮</strong> en la esquina superior derecha de Chrome.
                  </span>
                </li>
                <li className="flex items-start gap-3 p-3 rounded-xl bg-[#EFECE3] dark:bg-[#35372C]">
                  <span className="w-7 h-7 rounded-lg bg-[#4FA33A] text-white font-bold flex items-center justify-center shrink-0">
                    <Smartphone className="w-4 h-4" />
                  </span>
                  <span>
                    2. Elige <strong>Instalar aplicación</strong> o <strong>Agregar a la pantalla principal</strong>.
                  </span>
                </li>
              </ol>
            ) : (
              <ol className="space-y-2.5 text-sm">
                <li className="flex items-start gap-3 p-3 rounded-xl bg-[#EFECE3] dark:bg-[#35372C]">
                  <span className="w-7 h-7 rounded-lg bg-[#4FA33A] text-white font-bold flex items-center justify-center shrink-0">
                    <Download className="w-4 h-4" />
                  </span>
                  <span>
                    1. En Chrome o Edge, haz clic en el ícono de <strong>Instalar</strong> en la barra de direcciones.
                  </span>
                </li>
                <li className="flex items-start gap-3 p-3 rounded-xl bg-[#EFECE3] dark:bg-[#35372C]">
                  <span className="w-7 h-7 rounded-lg bg-[#3BB8E0] text-[#1F1F1B] font-bold flex items-center justify-center shrink-0">
                    <Smartphone className="w-4 h-4" />
                  </span>
                  <span>
                    2. En móvil, ábrela en Chrome o Safari para instalarla en tu pantalla de inicio.
                  </span>
                </li>
              </ol>
            )}

            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={handleCopyLink}
                className="min-h-[46px] px-3.5 rounded-xl bg-[#E5E6DD] dark:bg-[#35372C] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
              >
                {copiedUrl ? (
                  <>
                    <Check className="w-4 h-4 text-[#4FA33A]" />
                    <span>¡Copiado!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>Copiar enlace</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onClose}
                className="flex-1 min-h-[46px] rounded-xl bg-[#2A2B22] dark:bg-[#4FA33A] text-white font-semibold text-sm cursor-pointer"
              >
                ¡Entendido!
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

interface PWAInstallButtonProps {
  variant?: 'header' | 'card';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'card',
}) => {
  const {isInstallable, isInstalled, platform, isInAppBrowser, install, dismissFor7Days} =
    usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  // Si ya corre en modo app standalone instalada, ocultar botón
  if (isInstalled) return null;

  const handleInstallClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (!accepted) {
        // Si el navegador cerró o no mostró prompt, mantenemos disponible la guía
        return;
      }
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      {variant === 'header' ? (
        <motion.button
          type="button"
          whileTap={{scale: 0.92}}
          onClick={() => {
            void handleInstallClick();
          }}
          aria-label="Instalar aplicación Antonio en tu móvil"
          title="Instalar App"
          className="min-h-[36px] px-2.5 rounded-xl bg-gradient-to-r from-[#4FA33A] to-[#2BB7A8] text-white font-bold text-[11px] flex items-center gap-1 shadow-xs cursor-pointer shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Instalar</span>
        </motion.button>
      ) : (
        <div className="rounded-2xl bg-gradient-to-br from-[#FFFDF7] to-[#EEF7EA] dark:from-[#34362B] dark:to-[#272D23] p-4 border border-[#4FA33A]/35 shadow-xs space-y-3">
          <div className="flex items-center gap-3">
            <img
              src="/icons/pwa-96x96.png"
              alt="App Antonio"
              className="w-12 h-12 rounded-2xl shadow-sm shrink-0"
            />
            <div className="min-w-0">
              <h3 className="font-display text-xl leading-tight text-[#1F1F1B] dark:text-[#F2F2EC]">
                Instala la App de Antonio
              </h3>
              <p className="text-xs text-[#52524A] dark:text-[#ABADA9] mt-0.5">
                Úsala en pantalla completa como app nativa, directo desde tu celular y sin gastar datos.
              </p>
            </div>
          </div>

          <motion.button
            type="button"
            whileTap={{scale: 0.96}}
            onClick={() => {
              void handleInstallClick();
            }}
            className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-gradient-to-r from-[#4FA33A] to-[#2BB7A8] text-white font-bold text-sm flex items-center justify-center gap-2 shadow cursor-pointer"
          >
            <Smartphone className="w-4 h-4" />
            <span>
              {isInstallable
                ? 'Instalar app en mi celular'
                : platform === 'ios'
                  ? 'Instalar en iPhone / iPad'
                  : 'Instalar app en mi móvil'}
            </span>
          </motion.button>
        </div>
      )}

      <InstallGuideModal
        open={showGuide}
        platform={platform}
        isInAppBrowser={isInAppBrowser}
        onClose={() => {
          setShowGuide(false);
          dismissFor7Days();
        }}
      />
    </>
  );
};

export const PWAInstallBanner: React.FC<{
  hideFloating?: boolean;
}> = ({hideFloating = false}) => {
  const {
    isInstallable,
    isInstalled,
    platform,
    isInAppBrowser,
    shouldShowPromptBanner,
    install,
    dismissFor7Days,
  } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  return (
    <>
      {/* Banner flotante no intrusivo (cuando no choca con otra barra activa) */}
      <AnimatePresence>
        {!hideFloating && shouldShowPromptBanner && (
          <motion.div
            initial={{opacity: 0, y: 24}}
            animate={{opacity: 1, y: 0}}
            exit={{opacity: 0, y: 24}}
            className="fixed bottom-[76px] left-1/2 -translate-x-1/2 z-30 w-[calc(100%-24px)] max-w-[456px] rounded-2xl bg-[#2A2B22] text-[#F2F2EC] border border-[#4FA33A]/50 shadow-xl p-3 flex items-center justify-between gap-2.5 print:hidden"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <img
                src="/icons/pwa-96x96.png"
                alt="Ícono Antonio"
                className="w-10 h-10 rounded-xl shrink-0"
              />
              <div className="min-w-0">
                <p className="font-display text-base leading-none tracking-wide">
                  Instala la App de Antonio
                </p>
                <p className="text-xs text-[#ABADA9] truncate mt-0.5">
                  Pantalla completa en tu móvil, incluso sin señal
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
                    setShowGuide(true);
                  }
                }}
                className="min-h-[40px] px-3 rounded-xl bg-[#4FA33A] text-white text-xs font-bold cursor-pointer whitespace-nowrap"
              >
                Instalar
              </button>
              <button
                type="button"
                onClick={dismissFor7Days}
                aria-label="Cerrar aviso de instalación"
                className="min-h-[40px] px-2 text-xs text-[#ABADA9] hover:text-white cursor-pointer whitespace-nowrap"
              >
                Ahora no
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <InstallGuideModal
        open={showGuide}
        platform={platform}
        isInAppBrowser={isInAppBrowser}
        onClose={() => {
          setShowGuide(false);
          dismissFor7Days();
        }}
      />
    </>
  );
};
