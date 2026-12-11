"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useTranslations } from "next-intl";
import { Heart, Mouse, X } from "lucide-react";
import type { GameCallbacks, GameInput } from "./galaxy-scene";

// three.js, o modelo e a cena só são baixados quando alguém ativa o modo
const GalaxyScene = dynamic(() => import("./galaxy-scene"), { ssr: false });

const KONAMI = [
  "ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown",
  "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a",
];
const BEST_KEY = "galaxy-best";
const START_LIVES = 3;
const BOSS_HP = 3;

/** Abre o modo galáxia de qualquer lugar (ex.: paleta de comandos). */
export const openGalaxyMode = () => window.dispatchEvent(new Event("open-galaxy-mode"));

/** Easter egg: mini-jogo em tela cheia — derrote os bugs que invadiram a galáxia. */
export function GalaxyMode() {
  const t = useTranslations("galaxy");
  const reducedMotion = useReducedMotion() ?? false;
  const [open, setOpen] = useState(false);
  const [lite, setLite] = useState(false);
  const [ready, setReady] = useState(false);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(START_LIVES);
  const [best, setBest] = useState(0);
  const [over, setOver] = useState(false);
  const [round, setRound] = useState(0);
  const [bossHp, setBossHp] = useState<number | null>(null);
  const [victory, setVictory] = useState(false);
  const victoryTimer = useRef<number | undefined>(undefined);

  const inputRef = useRef<GameInput>({ pointer: { x: 0, y: 0 }, attacks: 0, blocking: false });

  const callbacks = useMemo<GameCallbacks>(
    () => ({
      onReady: () => setReady(true),
      onScore: setScore,
      onLives: setLives,
      onBoss: setBossHp,
      onBossDefeated: () => {
        setVictory(true);
        window.clearTimeout(victoryTimer.current);
        victoryTimer.current = window.setTimeout(() => setVictory(false), 2800);
      },
      onGameOver: (final) => {
        setOver(true);
        setBest((previous) => {
          const next = Math.max(previous, final);
          try {
            localStorage.setItem(BEST_KEY, String(next));
          } catch {}
          return next;
        });
      },
    }),
    []
  );

  const restart = () => {
    setOver(false);
    setRound((r) => r + 1);
  };

  const setPointer = (clientX: number, clientY: number) => {
    inputRef.current.pointer.x = (clientX / window.innerWidth) * 2 - 1;
    inputRef.current.pointer.y = -((clientY / window.innerHeight) * 2 - 1);
  };
  const setBlocking = (value: boolean) => {
    inputRef.current.blocking = value;
  };

  // Ativação: evento global + código Konami
  useEffect(() => {
    let progress = 0;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
      const expected = KONAMI[progress];
      progress = e.key.toLowerCase() === expected.toLowerCase() ? progress + 1 : e.key === KONAMI[0] ? 1 : 0;
      if (progress === KONAMI.length) {
        progress = 0;
        setOpen(true);
      }
    };
    const onOpen = () => setOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener("open-galaxy-mode", onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("open-galaxy-mode", onOpen);
    };
  }, []);

  // Enquanto aberto: trava a rolagem e escuta mouse e teclado
  useEffect(() => {
    if (!open) return;
    const input = inputRef.current;
    setLite(window.innerWidth < 1024 || window.matchMedia("(pointer: coarse)").matches);
    setReady(false);
    setOver(false);
    setBossHp(null);
    setVictory(false);
    try {
      setBest(Number(localStorage.getItem(BEST_KEY)) || 0);
    } catch {}

    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onMove = (e: PointerEvent) => {
      input.pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      input.pointer.y = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    const isBlockKey = (e: KeyboardEvent) => e.key === "Shift" || e.key.toLowerCase() === "k";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.code === "Space" || e.key.toLowerCase() === "j") {
        e.preventDefault();
        input.attacks = 1;
      }
      if (isBlockKey(e)) input.blocking = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (isBlockKey(e)) input.blocking = false;
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      input.blocking = false;
      input.attacks = 0;
    };
  }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={t("title")}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.6 }}
          className="fixed inset-0 z-[95] select-none bg-black"
        >
          {/* Área do jogo: clique ataca, botão direito defende */}
          <div
            className="absolute inset-0 touch-none"
            onPointerDown={(e) => {
              setPointer(e.clientX, e.clientY);
              if (e.button === 2) setBlocking(true);
              else inputRef.current.attacks = 1;
            }}
            onPointerUp={(e) => {
              if (e.button === 2) setBlocking(false);
            }}
            onContextMenu={(e) => e.preventDefault()}
          >
            <GalaxyScene
              lite={lite}
              reducedMotion={reducedMotion}
              input={inputRef.current}
              callbacks={callbacks}
              round={round}
            />
          </div>

          {/* Placar */}
          <div className="pointer-events-none absolute left-5 top-5 flex flex-col gap-2 md:left-8 md:top-7">
            <p className="label-mono text-amber-glow">{t("title")}</p>
            <p className="font-mono text-3xl tabular-nums text-white md:text-4xl">{score}</p>
            <div className="flex items-center gap-1.5" aria-label={`${t("lives")}: ${lives}`}>
              {Array.from({ length: START_LIVES }, (_, i) => (
                <Heart
                  key={i}
                  className={`h-4 w-4 transition-colors ${i < lives ? "fill-rose-500 text-rose-500" : "text-neutral-700"}`}
                />
              ))}
            </div>
            {best > 0 && (
              <p className="label-mono text-neutral-500">
                {t("best")}: {best}
              </p>
            )}
          </div>

          {/* Chefão: nome e barra de vida */}
          {bossHp !== null && !over && (
            <div className="pointer-events-none absolute inset-x-0 top-6 flex flex-col items-center gap-2 px-20">
              <p className="label-mono text-amber-glow">Legacy Code</p>
              <div className="flex gap-1.5">
                {Array.from({ length: BOSS_HP }, (_, i) => (
                  <span
                    key={i}
                    className={`h-2 w-14 rounded-full transition-colors md:w-20 ${i < bossHp ? "bg-rose-500" : "bg-white/10"}`}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Vitória sobre o chefão */}
          <AnimatePresence>
            {victory && !over && (
              <motion.p
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="pointer-events-none absolute inset-x-0 top-[22%] px-6 text-center text-xl font-medium text-emerald-300 md:text-3xl"
              >
                {t("bossDefeated")}
              </motion.p>
            )}
          </AnimatePresence>

          {/* Instruções */}
          {!over && (
            <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-center gap-2 p-8 text-center">
              <p className="text-base text-neutral-200 md:text-lg">{ready ? t("tagline") : t("loading")}</p>
              <p className="label-mono text-neutral-500">{t(lite ? "hintTouch" : "hint")}</p>
            </div>
          )}

          {/* Defesa no celular: segurar o botão */}
          {lite && !over && (
            <button
              type="button"
              aria-label={t("block")}
              onPointerDown={() => setBlocking(true)}
              onPointerUp={() => setBlocking(false)}
              onPointerLeave={() => setBlocking(false)}
              onContextMenu={(e) => e.preventDefault()}
              className="absolute bottom-44 right-5 flex h-16 w-16 touch-none items-center justify-center rounded-full border border-sky-400/40 bg-sky-400/10 text-sky-300 active:bg-sky-400/30"
            >
              <Mouse className="h-7 w-7" />
            </button>
          )}

          {/* Fim de jogo */}
          {over && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/50 p-6">
              <div className="flex flex-col items-center gap-4 rounded-xl border border-white/10 bg-neutral-950/90 px-10 py-8 text-center backdrop-blur">
                <p className="label-mono text-amber-glow">{t("gameOver")}</p>
                <p className="font-mono text-5xl tabular-nums text-white">{score}</p>
                <p className="label-mono text-neutral-500">
                  {t("best")}: {best}
                </p>
                <button
                  type="button"
                  onClick={restart}
                  className="mt-2 rounded-md bg-amber-glow px-6 py-2.5 font-medium text-black transition-opacity hover:opacity-90"
                >
                  {t("restart")}
                </button>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label={t("close")}
            className="absolute right-5 top-5 rounded-md border border-white/20 p-2.5 text-neutral-300 transition-colors hover:border-white/50 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
