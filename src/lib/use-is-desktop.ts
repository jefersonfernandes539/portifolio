"use client";

import { useEffect, useState } from "react";

/**
 * true em telas grandes com mouse. O cursor customizado só aparece nesse caso.
 */
export function useIsDesktop() {
  const [isDesktop, setIsDesktop] = useState(false);

  useEffect(() => {
    const query = window.matchMedia(
      "(min-width: 1024px) and (hover: hover) and (pointer: fine)"
    );
    const update = () => setIsDesktop(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  return isDesktop;
}

/**
 * Capacidade gráfica do aparelho.
 * - webgl: null até checar no navegador, depois true/false
 * - lite: celulares e tablets, que recebem menos partículas
 */
export function useGraphics() {
  const [state, setState] = useState<{ webgl: boolean | null; lite: boolean }>(
    { webgl: null, lite: false }
  );

  useEffect(() => {
    let webgl = false;
    try {
      const canvas = document.createElement("canvas");
      webgl = !!(canvas.getContext("webgl2") || canvas.getContext("webgl"));
    } catch {
      webgl = false;
    }
    const lite =
      window.innerWidth < 1024 || window.matchMedia("(pointer: coarse)").matches;
    setState({ webgl, lite });
  }, []);

  return state;
}

/**
 * true só depois que a página carregou e o navegador ficou ocioso.
 * Os efeitos em WebGL (three.js) esperam por isso para não disputar
 * download e CPU com o conteúdo na primeira carga.
 */
export function usePageIdle() {
  const [idle, setIdle] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let idleId: number | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const markIdle = () => !cancelled && setIdle(true);
    const schedule = () => {
      if ("requestIdleCallback" in window) {
        idleId = window.requestIdleCallback(markIdle, { timeout: 1500 });
      } else {
        timer = setTimeout(markIdle, 300);
      }
    };

    if (document.readyState === "complete") schedule();
    else window.addEventListener("load", schedule, { once: true });

    return () => {
      cancelled = true;
      window.removeEventListener("load", schedule);
      if (idleId !== undefined) window.cancelIdleCallback(idleId);
      if (timer) clearTimeout(timer);
    };
  }, []);

  return idle;
}
