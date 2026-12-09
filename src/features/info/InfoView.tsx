/**
 * Pestaña Info del Local:
 * - Dirección exacta Jr. Libertad #740, El Tambo, Huancayo + referencia
 * - Botón "Cómo llegar" (Google Maps) y botón WhatsApp directo
 * - Horarios de atención por día
 * - Botón "Compartir carta" (Web Share API con fallback copiar enlace)
 * - Botón de instalación PWA y acceso al Panel Administrable (/admin)
 */
import React, {useState} from 'react';
import {motion} from 'motion/react';
import {
  Clock,
  ExternalLink,
  Instagram,
  Lock,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  QrCode,
  Share2,
} from 'lucide-react';
import {BrandLogo} from '../../components/BrandLogo';
import {PWAInstallBanner} from '../../components/PWABanners';
import {useAppStore} from '../../store/useAppStore';
import {getRestaurantOpenStatus} from '../../utils/format';

const DAY_NAMES = [
  'Domingo',
  'Lunes',
  'Martes',
  'Miércoles',
  'Jueves',
  'Viernes',
  'Sábado',
];

export const InfoView: React.FC<{
  onOpenAdmin: () => void;
  onOpenQR: () => void;
}> = ({onOpenAdmin, onOpenQR}) => {
  const settings = useAppStore((s) => s.settings);
  const openStatus = getRestaurantOpenStatus(settings);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);

  const handleShareMenu = async () => {
    const shareUrl = window.location.origin;
    const shareData = {
      title: settings.restaurantName,
      text: `${settings.slogan} Mira la carta digital de Antonio en Huancayo:`,
      url: shareUrl,
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareUrl);
        setShareFeedback('Enlace de la carta copiado al portapapeles.');
      }
    } catch {
      // Usuario canceló compartir
    }
  };

  const todayIndex = new Date().getDay();

  return (
    <div className="px-4 pt-5 pb-32 space-y-4">
      {/* Cabecera de marca */}
      <motion.div
        initial={{opacity: 0, y: 12}}
        animate={{opacity: 1, y: 0}}
        transition={{duration: 0.35, ease: [0.16, 1, 0.3, 1]}}
        className="rounded-3xl antonio-cover-pattern text-[#D9DAD0] p-5 text-center shadow-md"
      >
        <BrandLogo className="w-44 mx-auto h-auto" light />
        <p className="font-brand-sub text-sm text-[#ABADA9] mt-1">
          Lomos &amp; Costillas · {settings.city}
        </p>
        <p className="mt-3 inline-block px-3 py-1 rounded-lg text-xs font-bold bg-[#4FA33A] text-white">
          {openStatus.label} · {openStatus.detail}
        </p>
      </motion.div>

      {/* Dirección y mapa */}
      <motion.section
        initial={{opacity: 0, y: 12}}
        animate={{opacity: 1, y: 0}}
        transition={{duration: 0.35, delay: 0.06, ease: [0.16, 1, 0.3, 1]}}
        className="rounded-2xl bg-white dark:bg-[#34362B] p-4 border border-[#1F1F1B]/8 dark:border-[#D9DAD0]/10 shadow-xs space-y-3"
      >
        <div className="flex items-start gap-3">
          <MapPin className="w-5 h-5 text-[#4FA33A] shrink-0 mt-0.5" />
          <div>
            <h2 className="font-display text-xl text-[#1F1F1B] dark:text-[#F2F2EC]">
              ¿Dónde estamos?
            </h2>
            <p className="text-sm font-semibold text-[#1F1F1B] dark:text-[#F2F2EC] mt-0.5 selectable-text">
              {settings.address}
            </p>
            <p className="text-xs text-[#52524A] dark:text-[#ABADA9] mt-0.5 selectable-text">
              Ref.: {settings.addressReference} · {settings.city}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <motion.a
            whileTap={{scale: 0.96}}
            href={settings.mapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[48px] px-3 py-2.5 rounded-xl bg-[#2A2B22] dark:bg-[#4FA33A] text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-xs"
          >
            <Navigation className="w-4 h-4" />
            <span>Cómo llegar</span>
          </motion.a>

          <motion.a
            whileTap={{scale: 0.96}}
            href={`https://wa.me/${settings.whatsapp.replace(/[^\d]/g, '')}`}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[48px] px-3 py-2.5 rounded-xl bg-[#4FA33A] dark:bg-[#2A2B22] text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-xs"
          >
            <MessageCircle className="w-4 h-4" />
            <span>WhatsApp</span>
          </motion.a>
        </div>

        <a
          href={`tel:+${settings.whatsapp.replace(/[^\d]/g, '')}`}
          className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#F2EFE6] dark:bg-[#2A2B22] text-sm font-semibold flex items-center justify-between"
        >
          <span className="flex items-center gap-2">
            <Phone className="w-4 h-4 text-[#52524A] dark:text-[#ABADA9]" />
            <span>Teléfono / WhatsApp: {settings.displayPhone}</span>
          </span>
          <ExternalLink className="w-4 h-4 opacity-60" />
        </a>
      </motion.section>

      {/* QR directo para ver el menú desde el local y mesas */}
      <motion.section
        initial={{opacity: 0, y: 12}}
        animate={{opacity: 1, y: 0}}
        transition={{duration: 0.35, delay: 0.09, ease: [0.16, 1, 0.3, 1]}}
        className="rounded-2xl bg-gradient-to-br from-[#2A2B22] to-[#1E1F18] text-[#F2F2EC] p-4 border border-[#4FA33A]/35 shadow-sm flex items-center justify-between gap-3"
      >
        <div className="flex items-start gap-3 min-w-0">
          <span className="w-10 h-10 rounded-xl bg-[#4FA33A]/20 text-[#86EFAC] flex items-center justify-center shrink-0">
            <QrCode className="w-5 h-5" />
          </span>
          <div className="min-w-0">
            <h2 className="font-display text-xl leading-tight text-white">
              QR para mesas y el local
            </h2>
            <p className="text-xs text-[#D9DAD0]/85 mt-0.5">
              Genera, descarga o imprime en A4 el código QR de cada mesa o de la barra.
            </p>
          </div>
        </div>
        <motion.button
          type="button"
          whileTap={{scale: 0.94}}
          onClick={onOpenQR}
          className="shrink-0 min-h-[44px] px-3.5 rounded-xl bg-[#4FA33A] text-white font-bold text-xs cursor-pointer shadow"
        >
          Crear QR
        </motion.button>
      </motion.section>

      {/* Horarios */}
      <motion.section
        initial={{opacity: 0, y: 12}}
        animate={{opacity: 1, y: 0}}
        transition={{duration: 0.35, delay: 0.12, ease: [0.16, 1, 0.3, 1]}}
        className="rounded-2xl bg-white dark:bg-[#34362B] p-4 border border-[#1F1F1B]/8 dark:border-[#D9DAD0]/10 shadow-xs"
      >
        <div className="flex items-center gap-2 mb-3">
          <Clock className="w-5 h-5 text-[#4FA33A]" />
          <h2 className="font-display text-xl text-[#1F1F1B] dark:text-[#F2F2EC]">
            Horarios de atención
          </h2>
        </div>

        <ul className="space-y-1.5 text-sm">
          {DAY_NAMES.map((dayName, idx) => {
            const sched = settings.schedule[idx];
            const isToday = idx === todayIndex;
            return (
              <li
                key={dayName}
                className={`flex items-center justify-between py-1 px-2 rounded-lg ${
                  isToday
                    ? 'bg-[#4FA33A]/15 font-bold text-[#1F1F1B] dark:text-[#F2F2EC]'
                    : 'text-[#52524A] dark:text-[#ABADA9]'
                }`}
              >
                <span>{dayName}</span>
                <span className="tabular-nums">
                  {sched?.closed ? 'Cerrado' : `${sched?.open} – ${sched?.close}`}
                </span>
              </li>
            );
          })}
        </ul>
      </motion.section>

      {/* Compartir, instalar y redes */}
      <motion.section
        initial={{opacity: 0, y: 12}}
        animate={{opacity: 1, y: 0}}
        transition={{duration: 0.35, delay: 0.18, ease: [0.16, 1, 0.3, 1]}}
        className="rounded-2xl bg-white dark:bg-[#34362B] p-4 border border-[#1F1F1B]/8 dark:border-[#D9DAD0]/10 shadow-xs space-y-2.5"
      >
        <motion.button
          type="button"
          whileTap={{scale: 0.96}}
          onClick={handleShareMenu}
          className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-[#3BB8E0] text-[#1F1F1B] font-bold text-sm flex items-center justify-center gap-2 cursor-pointer shadow-xs"
        >
          <Share2 className="w-4 h-4" />
          <span>Compartir carta con tus patas</span>
        </motion.button>

        {shareFeedback && (
          <p className="text-xs text-center font-semibold text-[#3B8229] dark:text-[#86EFAC]">
            {shareFeedback}
          </p>
        )}

        <PWAInstallBanner showManualTrigger />

        {(settings.instagramUrl || settings.facebookUrl) && (
          <div className="flex items-center justify-center gap-4 pt-2 text-xs font-semibold text-[#52524A] dark:text-[#ABADA9]">
            {settings.instagramUrl && (
              <a
                href={settings.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 hover:underline"
              >
                <Instagram className="w-4 h-4" />
                <span>Instagram</span>
              </a>
            )}
            {settings.facebookUrl && (
              <a
                href={settings.facebookUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 hover:underline"
              >
                <ExternalLink className="w-4 h-4" />
                <span>Facebook</span>
              </a>
            )}
          </div>
        )}
      </motion.section>

      {/* Acceso discreto para el dueño al Panel Administrable */}
      <div className="pt-2 text-center">
        <button
          type="button"
          onClick={onOpenAdmin}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#52524A] dark:text-[#ABADA9] hover:text-[#1F1F1B] dark:hover:text-white py-2 px-3 cursor-pointer"
        >
          <Lock className="w-3.5 h-3.5" />
          <span>Administración del local</span>
        </button>
      </div>
    </div>
  );
};
