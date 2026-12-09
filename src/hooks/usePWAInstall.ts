/**
 * Hook de instalación PWA multiplataforma (Android/Chromium beforeinstallprompt + detección iOS Safari).
 * Incluye control de descarte por 7 días e historial de interacciones.
 */
import {useCallback, useEffect, useState} from 'react';
import {track} from '../utils/analytics';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{outcome: 'accepted' | 'dismissed'; platform: string}>;
}

const DISMISS_STORAGE_KEY = 'antonio_pwa_install_dismissed_until';
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [isDismissed, setIsDismissed] = useState(false);
  const [eligibleByEngagement, setEligibleByEngagement] = useState(false);

  useEffect(() => {
    // Detectar si ya está instalada como app standalone
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as {standalone?: boolean}).standalone === true;
    setIsInstalled(standalone);

    // Detectar iOS Safari (iPhone / iPad / iPod)
    const ua = window.navigator.userAgent.toLowerCase();
    const iosDevice =
      /iphone|ipad|ipod/.test(ua) ||
      (ua.includes('mac') && 'ontouchend' in document);
    setIsIOS(iosDevice);

    // Verificar si el usuario eligió "Ahora no" en los últimos 7 días
    try {
      const until = Number(localStorage.getItem(DISMISS_STORAGE_KEY) || '0');
      if (until > Date.now()) {
        setIsDismissed(true);
      }
    } catch {
      // Ignorar errores de almacenamiento
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const onAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      track('instalar_app', {method: 'native_prompt'});
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onAppInstalled);

    // Regla no intrusiva: mostrar banner tras 20 s o 2 interacciones reales
    let interactionCount = 0;
    const registerInteraction = () => {
      interactionCount += 1;
      if (interactionCount >= 2) {
        setEligibleByEngagement(true);
        window.removeEventListener('pointerdown', registerInteraction);
      }
    };
    window.addEventListener('pointerdown', registerInteraction, {passive: true});

    const timer = window.setTimeout(() => {
      setEligibleByEngagement(true);
    }, 20000);

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onAppInstalled);
      window.removeEventListener('pointerdown', registerInteraction);
      window.clearTimeout(timer);
    };
  }, []);

  const install = useCallback(async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const {outcome} = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setDeferredPrompt(null);
      track('instalar_app', {method: 'accepted'});
      return true;
    }
    return false;
  }, [deferredPrompt]);

  const dismissFor7Days = useCallback(() => {
    setIsDismissed(true);
    try {
      localStorage.setItem(DISMISS_STORAGE_KEY, String(Date.now() + SEVEN_DAYS_MS));
    } catch {
      // Ignorar
    }
  }, []);

  return {
    isInstallable: !!deferredPrompt,
    isInstalled,
    isIOS,
    isDismissed,
    shouldShowPromptBanner:
      !isInstalled && !isDismissed && eligibleByEngagement && (!!deferredPrompt || isIOS),
    install,
    dismissFor7Days,
  };
}
