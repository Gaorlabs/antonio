/**
 * Hoja inferior directa para crear, descargar e imprimir el código QR del local o por mesa
 * sin tener que entrar al panel administrativo.
 */
import React from 'react';
import {AnimatePresence, motion} from 'motion/react';
import {QrCode, X} from 'lucide-react';
import {QRGeneratorSection} from '../features/admin/QRGeneratorSection';
import {useSheetHistory} from '../hooks/useSheetHistory';

interface QRLocalSheetProps {
  isOpen: boolean;
  onClose: () => void;
}

export const QRLocalSheet: React.FC<QRLocalSheetProps> = ({isOpen, onClose}) => {
  useSheetHistory(isOpen, onClose, 'qr-local-sheet');

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center print:static print:block"
          role="dialog"
          aria-modal="true"
          aria-labelledby="qr-sheet-title"
        >
          {/* Fondo atenuado */}
          <motion.div
            initial={{opacity: 0}}
            animate={{opacity: 1}}
            exit={{opacity: 0}}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-[2px] print:hidden"
          />

          {/* Contenido arrastrable */}
          <motion.div
            initial={{y: '100%'}}
            animate={{y: 0}}
            exit={{y: '100%'}}
            transition={{type: 'spring', stiffness: 340, damping: 32}}
            drag="y"
            dragConstraints={{top: 0, bottom: 0}}
            dragElastic={{top: 0, bottom: 0.35}}
            onDragEnd={(_, info) => {
              if (info.offset.y > 110 || info.velocity.y > 600) {
                onClose();
              }
            }}
            className="relative z-10 w-full max-w-[480px] max-h-[90dvh] rounded-t-3xl bg-[#FAF7F0] dark:bg-[#2A2B22] text-[#1F1F1B] dark:text-[#D9DAD0] shadow-2xl flex flex-col overflow-hidden print:max-h-none print:rounded-none print:shadow-none"
          >
            {/* Indicador superior */}
            <div className="pt-2.5 pb-1 flex justify-center shrink-0 print:hidden">
              <span className="w-10 h-1 rounded-full bg-[#ABADA9]/60" />
            </div>

            {/* Cabecera fija */}
            <div className="px-4 pb-3 pt-1 border-b border-[#1F1F1B]/10 dark:border-white/10 flex items-center justify-between gap-2 shrink-0 print:hidden">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-9 h-9 rounded-xl bg-[#4FA33A]/15 text-[#4FA33A] flex items-center justify-center shrink-0">
                  <QrCode className="w-5 h-5" />
                </span>
                <div className="min-w-0">
                  <h2
                    id="qr-sheet-title"
                    className="font-display text-2xl leading-none tracking-wide uppercase"
                  >
                    QR para tu mesa o local
                  </h2>
                  <p className="text-xs text-[#52524A] dark:text-[#ABADA9] truncate mt-0.5">
                    Al escanearlo se abre la carta y detecta la mesa automáticamente
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Cerrar generador QR"
                className="min-w-[40px] min-h-[40px] rounded-xl bg-[#E5E6DD] dark:bg-[#34362B] flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Cuerpo deslizable */}
            <div className="flex-1 overflow-y-auto p-4 pb-8 print:overflow-visible print:p-0">
              <QRGeneratorSection />
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
