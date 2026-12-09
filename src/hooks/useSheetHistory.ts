/**
 * Hook para que el botón físico "Atrás" de Android / historial del navegador
 * cierre bottom sheets o modales abiertos antes de salir de la app.
 */
import {useEffect, useRef} from 'react';

export function useSheetHistory(isOpen: boolean, onClose: () => void, key: string) {
  const pushedRef = useRef(false);

  useEffect(() => {
    if (!isOpen) {
      if (pushedRef.current && window.history.state?.sheet === key) {
        pushedRef.current = false;
        window.history.back();
      }
      return;
    }

    if (!pushedRef.current) {
      window.history.pushState({sheet: key}, '');
      pushedRef.current = true;
    }

    const handlePopState = () => {
      if (pushedRef.current) {
        pushedRef.current = false;
        onClose();
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, [isOpen, onClose, key]);
}
