/**
 * Portada cinemática profesional con identidad cromática de ANTONIO – Lomos & Costillas:
 * - Escenario cinematográfico con luz cálida de brasa/wok (vino, ámbar, verde vivo y turquesa)
 *   y textura sutil del local con fotografía ambiental difuminada al fondo del portal.
 * - Trazado progresivo letra por letra de A-N-T-O-N-I-O con destellos de color de marca
 *   que convergen en relleno marfil luminoso y barrido de luz.
 * - Línea divisoria degradada, subtítulo "Lomos & Costillas", cinta viva "¡pide nomas!",
 *   brasas ascendentes sutiles y entrada pausada (~5.8 s) hacia la carta.
 */
import React, {useCallback, useEffect, useRef, useState} from 'react';
import {motion} from 'motion/react';
import {ArrowRight, Music, Volume2, VolumeX} from 'lucide-react';
import {BotanicalSwirl} from './BrandLogo';
import {
  createHuancaIntroPlayer,
  HuancaAudioController,
} from '../utils/huancaSound';

interface SplashScreenProps {
  onEnter: () => void;
  tableNumber?: string;
}

const ANTONIO_LETTERS: Array<{
  id: string;
  d: string;
  strokeColor: string;
  fillRule?: 'evenodd' | 'nonzero';
}> = [
  {
    id: 'A',
    strokeColor: '#F7922A',
    fillRule: 'evenodd',
    d: 'M18 140 L10 148 L10 26 C10 14 18 8 30 8 L58 8 C66 8 72 13 72 22 L72 134 L54 134 L54 78 L30 92 L30 134 Z M30 72 L54 58 L54 26 L30 26 Z',
  },
  {
    id: 'N1',
    strokeColor: '#EE3C8C',
    d: 'M90 140 L84 146 L84 10 L104 10 L132 82 L132 10 L152 10 L152 134 L132 134 L104 62 L104 134 Z',
  },
  {
    id: 'T',
    strokeColor: '#4FA33A',
    d: 'M164 10 L234 10 L234 32 L226 32 L226 26 L208 26 L208 134 L188 148 L188 26 L170 26 L170 32 L164 32 Z',
  },
  {
    id: 'O1',
    strokeColor: '#3BB8E0',
    fillRule: 'evenodd',
    d: 'M246 34 C246 16 258 8 278 8 C298 8 310 16 310 34 L310 112 C310 130 298 136 278 136 C258 136 246 130 246 112 Z M266 32 L266 112 C266 117 271 120 278 120 C285 120 290 117 290 112 L290 32 C290 27 285 24 278 24 C271 24 266 27 266 32 Z',
  },
  {
    id: 'N2',
    strokeColor: '#4FA33A',
    d: 'M328 140 L322 146 L322 10 L342 10 L370 82 L370 10 L390 10 L390 134 L370 134 L342 62 L342 134 Z',
  },
  {
    id: 'I',
    strokeColor: '#F7922A',
    d: 'M406 10 L442 10 L442 26 L434 26 L434 134 L412 144 L412 26 L406 26 Z',
  },
  {
    id: 'O2',
    strokeColor: '#EE3C8C',
    fillRule: 'evenodd',
    d: 'M456 34 C456 16 468 8 488 8 C508 8 520 16 520 34 L520 112 C520 130 508 136 488 136 C468 136 456 130 456 112 Z M476 32 L476 112 C476 117 481 120 488 120 C495 120 500 117 500 112 L500 32 C500 27 495 24 488 24 C481 24 476 27 476 32 Z',
  },
];

const EMBERS = [
  {left: '18%', size: 4, color: '#F7922A', delay: 0.4, duration: 4.2},
  {left: '34%', size: 3, color: '#4FA33A', delay: 1.1, duration: 3.8},
  {left: '52%', size: 4, color: '#EE3C8C', delay: 0.7, duration: 4.5},
  {left: '68%', size: 3, color: '#3BB8E0', delay: 1.5, duration: 4.0},
  {left: '82%', size: 4, color: '#F7922A', delay: 0.9, duration: 4.3},
];

export const SplashScreen: React.FC<SplashScreenProps> = ({onEnter, tableNumber}) => {
  const playerRef = useRef<HuancaAudioController | null>(null);
  const [soundState, setSoundState] = useState<'loading' | 'playing' | 'blocked' | 'muted'>(
    'loading'
  );
  const userMutedRef = useRef(false);

  const handleEnter = useCallback(() => {
    playerRef.current?.stop(0.45);
    onEnter();
  }, [onEnter]);

  useEffect(() => {
    const player = createHuancaIntroPlayer();
    playerRef.current = player;

    void player.tryStart().then((result) => {
      if (!userMutedRef.current) {
        setSoundState(result === 'playing' ? 'playing' : 'blocked');
      }
    });

    const timer = window.setTimeout(() => {
      handleEnter();
    }, 8600);

    return () => {
      window.clearTimeout(timer);
      player.stop(0.3);
    };
  }, [handleEnter]);

  const handleToggleSound = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const player = playerRef.current;
    if (!player) return;

    if (soundState === 'playing') {
      userMutedRef.current = true;
      player.stop(0.25);
      setSoundState('muted');
      return;
    }

    userMutedRef.current = false;
    const freshPlayer = createHuancaIntroPlayer();
    playerRef.current = freshPlayer;
    const result = await freshPlayer.tryStart();
    setSoundState(result === 'playing' ? 'playing' : 'blocked');
  };

  const handleBackgroundUnlock = async () => {
    if (soundState !== 'blocked' || userMutedRef.current) return;
    const player = playerRef.current;
    if (!player) return;
    const result = await player.tryStart();
    if (result === 'playing') {
      setSoundState('playing');
    }
  };

  return (
    <motion.div
      initial={{opacity: 1, scale: 1}}
      exit={{opacity: 0, scale: 1.06}}
      transition={{duration: 1.0, ease: [0.22, 1, 0.36, 1]}}
      onClick={() => {
        void handleBackgroundUnlock();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#181913] text-[#FAF7F0] overflow-hidden"
    >
      {/* Fondo fotográfico ambiental sutilísimo con brasa real del restaurante */}
      <motion.div
        aria-hidden="true"
        initial={{opacity: 0, scale: 1.12}}
        animate={{opacity: 0.18, scale: 1.02}}
        transition={{duration: 3.2, ease: [0.16, 1, 0.3, 1]}}
        className="absolute inset-0 pointer-events-none"
      >
        <img
          src="/photos/costillas-bbq.jpg"
          alt=""
          className="w-full h-full object-cover blur-[6px] saturate-150"
        />
      </motion.div>

      {/* Patrón de marca tono sobre tono */}
      <motion.div
        initial={{opacity: 0}}
        animate={{opacity: 0.65}}
        transition={{duration: 2.0}}
        className="absolute inset-0 antonio-cover-pattern mix-blend-multiply pointer-events-none"
      />

      {/* Viñeta oscura cálida */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 44%, rgba(36,34,26,0.45) 0%, rgba(22,22,17,0.86) 66%, rgba(12,13,9,0.97) 100%)',
        }}
      />

      {/* Iluminación cromática dual estilo estudio (vino/naranja a la izquierda, verde/cian a la derecha) */}
      <motion.div
        aria-hidden="true"
        initial={{opacity: 0, scale: 0.5}}
        animate={{opacity: [0, 0.75, 0.55], scale: [0.5, 1.08, 1]}}
        transition={{duration: 2.8, ease: [0.16, 1, 0.3, 1]}}
        className="absolute -translate-x-24 -translate-y-10 w-[300px] h-[300px] rounded-full pointer-events-none"
        style={{
          background:
            'radial-gradient(circle, rgba(238,60,140,0.22) 0%, rgba(247,146,42,0.18) 45%, transparent 72%)',
          filter: 'blur(38px)',
        }}
      />
      <motion.div
        aria-hidden="true"
        initial={{opacity: 0, scale: 0.5}}
        animate={{opacity: [0, 0.75, 0.55], scale: [0.5, 1.08, 1]}}
        transition={{duration: 2.8, delay: 0.25, ease: [0.16, 1, 0.3, 1]}}
        className="absolute translate-x-24 translate-y-6 w-[300px] h-[300px] rounded-full pointer-events-none"
        style={{
          background:
            'radial-gradient(circle, rgba(79,163,58,0.26) 0%, rgba(59,184,224,0.16) 45%, transparent 72%)',
          filter: 'blur(38px)',
        }}
      />

      {/* Brasas / chispas sutiles ascendentes */}
      <div aria-hidden="true" className="absolute inset-0 pointer-events-none overflow-hidden">
        {EMBERS.map((ember, idx) => (
          <motion.span
            key={idx}
            initial={{y: '85dvh', opacity: 0, scale: 0.6}}
            animate={{
              y: ['85dvh', '22dvh'],
              opacity: [0, 0.85, 0],
              scale: [0.6, 1.15, 0.4],
            }}
            transition={{
              duration: ember.duration,
              delay: ember.delay,
              repeat: Infinity,
              ease: 'easeOut',
            }}
            style={{
              left: ember.left,
              width: ember.size,
              height: ember.size,
              backgroundColor: ember.color,
              boxShadow: `0 0 10px ${ember.color}`,
            }}
            className="absolute rounded-full"
          />
        ))}
      </div>

      {/* Ornamentos vegetales finos */}
      <motion.div
        initial={{opacity: 0}}
        animate={{opacity: 1}}
        transition={{duration: 2.0, delay: 0.7}}
        className="absolute inset-0 pointer-events-none"
      >
        <BotanicalSwirl className="absolute top-10 -left-10 w-52 h-32 text-[#F7922A]/16 rotate-12" />
        <BotanicalSwirl className="absolute top-1/4 -right-12 w-56 h-36 text-[#4FA33A]/16 -scale-x-100" />
        <BotanicalSwirl className="absolute bottom-14 -left-8 w-56 h-36 text-[#3BB8E0]/14 -rotate-12" />
      </motion.div>

      {/* Control de sonido tradicional Huanca (arriba izquierda) */}
      <motion.button
        type="button"
        initial={{opacity: 0, y: -6}}
        animate={{opacity: 1, y: 0}}
        transition={{duration: 0.6, delay: 0.35}}
        onClick={(e) => {
          void handleToggleSound(e);
        }}
        aria-label={
          soundState === 'playing'
            ? 'Silenciar música tradicional Huanca'
            : 'Reproducir sonido tradicional Huanca'
        }
        className={`absolute top-5 left-5 z-20 min-h-[38px] px-3 py-1.5 rounded-full border text-xs font-semibold tracking-wide backdrop-blur-md cursor-pointer transition-all inline-flex items-center gap-2 ${
          soundState === 'blocked'
            ? 'border-[#F7922A]/70 bg-[#F7922A]/20 text-[#FDE68A] shadow-[0_0_18px_rgba(247,146,42,0.3)] animate-pulse'
            : soundState === 'playing'
              ? 'border-[#4FA33A]/55 bg-[#4FA33A]/20 text-[#86EFAC]'
              : 'border-white/20 bg-black/35 text-[#D9DAD0]/85 hover:bg-white/15'
        }`}
      >
        {soundState === 'playing' ? (
          <>
            <Volume2 className="w-3.5 h-3.5 shrink-0" />
            <span>Sonido Huanca</span>
            <span className="inline-flex items-end gap-[2px] h-3" aria-hidden="true">
              <motion.span
                animate={{height: ['4px', '11px', '5px']}}
                transition={{duration: 0.6, repeat: Infinity}}
                className="w-[2px] rounded-full bg-[#86EFAC]"
              />
              <motion.span
                animate={{height: ['10px', '4px', '12px']}}
                transition={{duration: 0.5, repeat: Infinity}}
                className="w-[2px] rounded-full bg-[#F7922A]"
              />
              <motion.span
                animate={{height: ['5px', '12px', '4px']}}
                transition={{duration: 0.7, repeat: Infinity}}
                className="w-[2px] rounded-full bg-[#EE3C8C]"
              />
            </span>
          </>
        ) : soundState === 'blocked' ? (
          <>
            <Music className="w-3.5 h-3.5 shrink-0 text-[#F7922A]" />
            <span>Activar sonido Huanca</span>
          </>
        ) : (
          <>
            <VolumeX className="w-3.5 h-3.5 shrink-0" />
            <span>Sonido</span>
          </>
        )}
      </motion.button>

      {/* Botón Saltar discreto */}
      <motion.button
        type="button"
        initial={{opacity: 0}}
        animate={{opacity: 0.8}}
        whileHover={{opacity: 1}}
        transition={{duration: 0.7, delay: 0.8}}
        onClick={(e) => {
          e.stopPropagation();
          handleEnter();
        }}
        className="absolute top-5 right-5 z-20 min-h-[38px] px-3.5 py-1.5 rounded-full border border-white/20 bg-black/35 hover:bg-white/15 text-xs font-semibold tracking-wide text-[#FAF7F0] backdrop-blur-md cursor-pointer transition-colors"
      >
        Saltar →
      </motion.button>

      {/* Escenario principal del portal */}
      <div className="relative z-10 flex flex-col items-center text-center px-6 max-w-[420px] w-full">
        {/* Logotipo ANTONIO trazado letra por letra con colores de marca -> relleno marfil luminoso */}
        <div className="relative w-full max-w-[300px] sm:max-w-[340px] overflow-hidden py-1">
          <svg
            viewBox="0 0 532 156"
            className="w-full h-auto drop-shadow-[0_12px_28px_rgba(0,0,0,0.55)]"
            role="img"
            aria-label="ANTONIO"
          >
            {ANTONIO_LETTERS.map((letter, idx) => {
              const strokeDelay = 0.45 + idx * 0.36;
              const fillDelay = strokeDelay + 0.8;
              return (
                <motion.path
                  key={letter.id}
                  d={letter.d}
                  fillRule={letter.fillRule}
                  stroke={letter.strokeColor}
                  strokeWidth="2.4"
                  strokeLinejoin="round"
                  initial={{
                    pathLength: 0,
                    fill: 'rgba(250, 247, 240, 0)',
                    opacity: 0,
                    y: 10,
                  }}
                  animate={{
                    pathLength: 1,
                    fill: 'rgba(250, 247, 240, 1)',
                    strokeOpacity: [0.95, 0.95, 0.2],
                    opacity: 1,
                    y: 0,
                  }}
                  transition={{
                    pathLength: {
                      duration: 1.45,
                      delay: strokeDelay,
                      ease: [0.22, 1, 0.36, 1],
                    },
                    fill: {
                      duration: 1.15,
                      delay: fillDelay,
                      ease: 'easeOut',
                    },
                    strokeOpacity: {
                      duration: 1.8,
                      delay: fillDelay,
                    },
                    opacity: {
                      duration: 0.6,
                      delay: strokeDelay,
                    },
                    y: {
                      duration: 1.15,
                      delay: strokeDelay,
                      ease: [0.16, 1, 0.3, 1],
                    },
                  }}
                />
              );
            })}
          </svg>

          {/* Barrido especular cálido */}
          <motion.div
            aria-hidden="true"
            initial={{x: '-140%', opacity: 0}}
            animate={{x: '160%', opacity: [0, 0.55, 0]}}
            transition={{duration: 1.85, delay: 4.1, ease: 'easeInOut'}}
            className="absolute inset-y-0 w-24 -skew-x-20 pointer-events-none"
            style={{
              background:
                'linear-gradient(90deg, transparent 0%, rgba(247,146,42,0.35) 35%, rgba(255,255,255,0.55) 55%, transparent 100%)',
            }}
          />
        </div>

        {/* Línea degradada viva con los colores de la carta */}
        <motion.div
          aria-hidden="true"
          initial={{scaleX: 0, opacity: 0}}
          animate={{scaleX: 1, opacity: 1}}
          transition={{duration: 1.25, delay: 3.9, ease: [0.22, 1, 0.36, 1]}}
          className="w-48 h-[3px] rounded-full mt-2 bg-gradient-to-r from-[#EE3C8C] via-[#F7922A] via-50% to-[#4FA33A]"
        />

        {/* Subtítulo Lomos & Costillas */}
        <motion.p
          initial={{opacity: 0, y: 8, letterSpacing: '0.28em'}}
          animate={{opacity: 1, y: 0, letterSpacing: '0.14em'}}
          transition={{duration: 1.3, delay: 4.3, ease: [0.16, 1, 0.3, 1]}}
          className="font-brand-sub text-lg sm:text-xl font-bold text-[#FAF7F0] mt-3"
        >
          Lomos <span className="text-[#F7922A]">&amp;</span> Costillas
        </motion.p>

        {/* Slogan de marca con cinta verde vibrante */}
        <motion.div
          initial={{opacity: 0, y: 12}}
          animate={{opacity: 1, y: 0}}
          transition={{duration: 1.1, delay: 5.0, ease: [0.16, 1, 0.3, 1]}}
          className="mt-4 flex flex-col items-center"
        >
          <p className="font-script text-xl sm:text-2xl text-[#FAF7F0]/90 leading-tight">
            Aquí no te hagas palta,
          </p>
          <motion.span
            initial={{scale: 0.8, rotate: -5}}
            animate={{scale: 1, rotate: -2}}
            transition={{type: 'spring', stiffness: 180, damping: 18, delay: 5.3}}
            className="ribbon-tag mt-1.5 px-5 py-1 rounded-xl bg-gradient-to-r from-[#4FA33A] to-[#2BB7A8] text-white font-script text-2xl leading-none shadow-[0_8px_24px_rgba(79,163,58,0.42)]"
          >
            ¡pide nomas!
          </motion.span>
        </motion.div>

        {tableNumber && (
          <motion.div
            initial={{opacity: 0, y: 6}}
            animate={{opacity: 1, y: 0}}
            transition={{duration: 0.8, delay: 5.5}}
            className="mt-4 px-4 py-1.5 rounded-full border border-[#4FA33A]/60 bg-[#4FA33A]/20 text-white text-xs font-semibold tracking-wide"
          >
            Mesa {tableNumber} · ¡Bienvenido!
          </motion.div>
        )}

        {/* Barra de carga cromática + CTA vibrante */}
        <motion.div
          initial={{opacity: 0, y: 12}}
          animate={{opacity: 1, y: 0}}
          transition={{duration: 0.95, delay: 5.4, ease: [0.16, 1, 0.3, 1]}}
          className="mt-8 flex flex-col items-center w-full max-w-[235px]"
        >
          <div className="w-full h-1 rounded-full bg-white/15 overflow-hidden mb-4">
            <motion.div
              initial={{scaleX: 0}}
              animate={{scaleX: 1}}
              transition={{duration: 8.2, ease: 'linear'}}
              style={{transformOrigin: 'left'}}
              className="h-full w-full bg-gradient-to-r from-[#EE3C8C] via-[#F7922A] to-[#4FA33A]"
            />
          </div>

          <motion.button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleEnter();
            }}
            whileHover={{scale: 1.03}}
            whileTap={{scale: 0.96}}
            className="w-full min-h-[48px] px-6 py-3 rounded-2xl bg-gradient-to-r from-[#4FA33A] to-[#2BB7A8] text-white font-bold text-sm tracking-wide shadow-[0_10px_28px_rgba(79,163,58,0.38)] inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>Entrar a la carta</span>
            <ArrowRight className="w-4 h-4" />
          </motion.button>
        </motion.div>

        <motion.p
          initial={{opacity: 0}}
          animate={{opacity: 0.75}}
          transition={{duration: 0.9, delay: 5.7}}
          className="mt-4 text-xs text-[#D9DAD0]/75 tracking-wider"
        >
          Jr. Libertad #740, El Tambo · Huancayo
        </motion.p>
      </div>
    </motion.div>
  );
};
