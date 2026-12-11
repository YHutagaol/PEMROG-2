'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import {useRouter} from 'next/navigation';
import {AnimatePresence, motion} from 'motion/react';

type TransitionPhase = 'idle' | 'entering' | 'holding' | 'exiting';

export interface TransitionOptions {
  href?: string;
  subtitle?: string;
  onMidpoint?: () => void;
}

interface TransitionContextValue {
  isTransitioning: boolean;
  triggerTransition: (target?: string | TransitionOptions) => void;
}

const TransitionContext = createContext<TransitionContextValue | null>(null);

const CURTAIN_EASE = [0.76, 0, 0.24, 1] as const;

const PATH_ENTER_CURVED =
  'M 0 110 Q 720 -70 1440 110 L 1440 900 Q 720 900 0 900 Z';
const PATH_FLAT =
  'M 0 0 Q 720 0 1440 0 L 1440 900 Q 720 900 0 900 Z';
const PATH_EXIT_CURVED =
  'M 0 0 Q 720 0 1440 0 L 1440 790 Q 720 970 0 790 Z';

export function TransitionProvider({children}: {children: React.ReactNode}) {
  const router = useRouter();
  const [phase, setPhase] = useState<TransitionPhase>('idle');
  const [subtitle, setSubtitle] = useState('Memuat Dashboard...');
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  const clearAllTimers = useCallback(() => {
    for (const t of timersRef.current) {
      clearTimeout(t);
    }
    timersRef.current = [];
  }, []);

  useEffect(() => {
    return () => clearAllTimers();
  }, [clearAllTimers]);

  const triggerTransition = useCallback(
    (target?: string | TransitionOptions) => {
      if (phase !== 'idle') return;
      clearAllTimers();

      const opts: TransitionOptions =
        typeof target === 'string' ? {href: target} : target || {};

      setSubtitle(opts.subtitle || 'Memuat Dashboard...');
      setPhase('entering');

      // Fase Masuk selesai (~560ms): Layer 2 menutup layar penuh
      const tHold = setTimeout(() => {
        setPhase('holding');
        opts.onMidpoint?.();
        if (opts.href) {
          router.push(opts.href);
        }

        // Tahan logo di tengah (~950ms) agar terlihat jelas sebelum Fase Keluar
        const tExit = setTimeout(() => {
          setPhase('exiting');

          // Reset ke idle setelah kedua tirai keluar penuh (~600ms)
          const tDone = setTimeout(() => {
            setPhase('idle');
          }, 600);
          timersRef.current.push(tDone);
        }, 950);

        timersRef.current.push(tExit);
      }, 560);

      timersRef.current.push(tHold);
    },
    [phase, clearAllTimers, router]
  );

  const isActive = phase !== 'idle';

  return (
    <TransitionContext.Provider
      value={{isTransitioning: isActive, triggerTransition}}
    >
      {children}

      <AnimatePresence>
        {isActive && (
          <div
            aria-hidden="true"
            className="fixed inset-0 z-[9999] pointer-events-none overflow-hidden"
          >
            {/* Layer 1 (Depan / Aksen Biru Muda) — masuk duluan, keluar belakangan */}
            <motion.div
              initial={{y: '100%'}}
              animate={
                phase === 'exiting' ? {y: '-120%'} : {y: '0%'}
              }
              transition={{
                duration: 0.45,
                delay: phase === 'exiting' ? 0.09 : 0,
                ease: CURTAIN_EASE,
              }}
              className="absolute inset-0 will-change-transform"
            >
              <svg
                viewBox="0 0 1440 900"
                preserveAspectRatio="none"
                className="w-full h-full overflow-visible block"
              >
                <motion.path
                  fill="#38BDF8"
                  initial={{d: PATH_ENTER_CURVED}}
                  animate={{
                    d:
                      phase === 'exiting'
                        ? PATH_EXIT_CURVED
                        : PATH_FLAT,
                  }}
                  transition={{
                    duration: 0.45,
                    delay: phase === 'exiting' ? 0.09 : 0,
                    ease: CURTAIN_EASE,
                  }}
                />
              </svg>
            </motion.div>

            {/* Layer 2 (Utama Biru Tua) — masuk belakangan (stagger 0.1s), keluar duluan */}
            <motion.div
              initial={{y: '100%'}}
              animate={
                phase === 'exiting' ? {y: '-120%'} : {y: '0%'}
              }
              transition={{
                duration: 0.46,
                delay: phase === 'exiting' ? 0 : 0.1,
                ease: CURTAIN_EASE,
              }}
              className="absolute inset-0 will-change-transform"
            >
              <svg
                viewBox="0 0 1440 900"
                preserveAspectRatio="none"
                className="w-full h-full overflow-visible block"
              >
                <defs>
                  <linearGradient
                    id="jalurkelas-curtain-grad"
                    x1="0%"
                    y1="0%"
                    x2="100%"
                    y2="100%"
                  >
                    <stop offset="0%" stopColor="#082FB5" />
                    <stop offset="55%" stopColor="#0B41F1" />
                    <stop offset="100%" stopColor="#1662F3" />
                  </linearGradient>
                </defs>
                <motion.path
                  fill="url(#jalurkelas-curtain-grad)"
                  initial={{d: PATH_ENTER_CURVED}}
                  animate={{
                    d:
                      phase === 'exiting'
                        ? PATH_EXIT_CURVED
                        : PATH_FLAT,
                  }}
                  transition={{
                    duration: 0.46,
                    delay: phase === 'exiting' ? 0 : 0.1,
                    ease: CURTAIN_EASE,
                  }}
                />
              </svg>
            </motion.div>

            {/* Fase Interstitial: Logo JalurKelas di Tengah Layar */}
            <div className="absolute inset-0 flex items-center justify-center">
              <motion.div
                initial={{opacity: 0, scale: 0.9}}
                animate={
                  phase === 'holding'
                    ? {opacity: 1, scale: 1}
                    : {opacity: 0, scale: 0.94}
                }
                transition={{
                  duration: phase === 'holding' ? 0.24 : 0.16,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="flex flex-col items-center gap-3 select-none"
              >
                <img
                  src="/LOGO_JK_WHITE.png"
                  alt="JalurKelas"
                  className="w-20 h-20 sm:w-24 sm:h-24 object-contain drop-shadow-[0_10px_28px_rgba(0,0,0,0.28)]"
                />
                <div className="text-center">
                  <p
                    className="text-xl sm:text-2xl font-bold tracking-wide text-white"
                    style={{fontFamily: 'var(--font-display), sans-serif'}}
                  >
                    JalurKelas
                  </p>
                  <p className="text-[11px] font-medium tracking-[0.2em] uppercase text-white/75 mt-0.5">
                    {subtitle}
                  </p>
                </div>
              </motion.div>
            </div>
          </div>
        )}
      </AnimatePresence>
    </TransitionContext.Provider>
  );
}

export function usePageTransition(): TransitionContextValue {
  const ctx = useContext(TransitionContext);
  if (!ctx) {
    throw new Error(
      'usePageTransition harus digunakan di dalam TransitionProvider'
    );
  }
  return ctx;
}
