/**
 * Hook global de instalación PWA multiplataforma (Android/Chromium beforeinstallprompt,
 * detección iOS Safari, Android navegadores sin prompt automático y navegadores internos).
 * Captura el evento beforeinstallprompt a nivel de módulo para no perderlo mientras
 * se muestra el SplashScreen o antes de montar componentes concretos.
 */
import {useCallback, useEffect, useState} from 'react';
import {track} from '../utils/analytics';

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{outcome: 'accepted' | 'dismissed'; platform: string}>;
}

export type InstallPlatform = 'ios' | 'android' | 'desktop';

const DISMISS_STORAGE_KEY = 'antonio_pwa_install_dismissed_until';
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

interface SharedInstallState {
  deferredPrompt: BeforeInstallPromptEvent | null;
  isInstalled: boolean;
  platform: InstallPlatform;
  isInAppBrowser: boolean;
  isDismissed: boolean;
  eligibleByEngagement: boolean;
}

function detectStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: minimal-ui)').matches ||
    (window.navigator as unknown as {standalone?: boolean}).standalone === true ||
    document.referrer.startsWith('android-app://')
  );
}

function detectPlatform(): {platform: InstallPlatform; isInAppBrowser: boolean} {
  if (typeof window === 'undefined') {
    return {platform: 'desktop', isInAppBrowser: false};
  }
  const ua = window.navigator.userAgent.toLowerCase();
  const isIOS =
    /iphone|ipad|ipod/.test(ua) ||
    (ua.includes('mac') && 'ontouchend' in document);
  const isAndroid = /android/.test(ua);
  const isInAppBrowser =
    /fban|fbav|instagram|whatsapp|line\/|micromessenger|tiktok|wv\b/.test(ua);

  return {
    platform: isIOS ? 'ios' : isAndroid ? 'android' : 'desktop',
    isInAppBrowser,
  };
}

function readDismissed(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const until = Number(localStorage.getItem(DISMISS_STORAGE_KEY) || '0');
    return until > Date.now();
  } catch {
    return false;
  }
}

const initialDevice = detectPlatform();

const sharedState: SharedInstallState = {
  deferredPrompt: null,
  isInstalled: detectStandalone(),
  platform: initialDevice.platform,
  isInAppBrowser: initialDevice.isInAppBrowser,
  isDismissed: readDismissed(),
  eligibleByEngagement: false,
};

const listeners = new Set<() => void>();

function notifyListeners() {
  listeners.forEach((fn) => fn());
}

let initialized = false;

function initGlobalListeners() {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  const onBeforeInstall = (e: Event) => {
    e.preventDefault();
    sharedState.deferredPrompt = e as BeforeInstallPromptEvent;
    notifyListeners();
  };

  const onAppInstalled = () => {
    sharedState.isInstalled = true;
    sharedState.deferredPrompt = null;
    track('instalar_app', {method: 'native_prompt'});
    notifyListeners();
  };

  const displayModeMq = window.matchMedia('(display-mode: standalone)');
  const onDisplayModeChange = (e: MediaQueryListEvent) => {
    if (e.matches) {
      sharedState.isInstalled = true;
      sharedState.deferredPrompt = null;
      notifyListeners();
    }
  };

  window.addEventListener('beforeinstallprompt', onBeforeInstall);
  window.addEventListener('appinstalled', onAppInstalled);
  displayModeMq.addEventListener('change', onDisplayModeChange);

  // Mostrar banner suave tras 1 interacción o 9 segundos
  let interactionCount = 0;
  const registerInteraction = () => {
    interactionCount += 1;
    if (interactionCount >= 2) {
      sharedState.eligibleByEngagement = true;
      window.removeEventListener('pointerdown', registerInteraction);
      notifyListeners();
    }
  };
  window.addEventListener('pointerdown', registerInteraction, {passive: true});

  window.setTimeout(() => {
    if (!sharedState.eligibleByEngagement) {
      sharedState.eligibleByEngagement = true;
      notifyListeners();
    }
  }, 9000);
}

// Registrar de inmediato al importar el módulo para capturar beforeinstallprompt temprano
initGlobalListeners();

export function usePWAInstall() {
  const [, setTick] = useState(0);

  useEffect(() => {
    initGlobalListeners();
    const forceUpdate = () => setTick((n) => n + 1);
    listeners.add(forceUpdate);
    // Sincronizar por si ocurrió antes del montaje
    forceUpdate();
    return () => {
      listeners.delete(forceUpdate);
    };
  }, []);

  const install = useCallback(async (): Promise<boolean> => {
    if (!sharedState.deferredPrompt) return false;
    await sharedState.deferredPrompt.prompt();
    const {outcome} = await sharedState.deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      sharedState.isInstalled = true;
      sharedState.deferredPrompt = null;
      track('instalar_app', {method: 'accepted'});
      notifyListeners();
      return true;
    }
    return false;
  }, []);

  const dismissFor7Days = useCallback(() => {
    sharedState.isDismissed = true;
    try {
      localStorage.setItem(DISMISS_STORAGE_KEY, String(Date.now() + SEVEN_DAYS_MS));
    } catch {
      // Ignorar errores de almacenamiento
    }
    notifyListeners();
  }, []);

  const isIOS = sharedState.platform === 'ios';
  const isAndroid = sharedState.platform === 'android';

  return {
    isInstallable: !!sharedState.deferredPrompt,
    isInstalled: sharedState.isInstalled,
    isIOS,
    isAndroid,
    platform: sharedState.platform,
    isInAppBrowser: sharedState.isInAppBrowser,
    isDismissed: sharedState.isDismissed,
    shouldShowPromptBanner:
      !sharedState.isInstalled &&
      !sharedState.isDismissed &&
      sharedState.eligibleByEngagement &&
      (!!sharedState.deferredPrompt || isIOS || isAndroid),
    install,
    dismissFor7Days,
  };
}
