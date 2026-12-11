"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";

/**
 * Verifica se o projeto está no ar e mede o tempo de resposta.
 * Só faz a requisição quando o card aparece na tela.
 * Se não der para medir, não mostra nada (melhor que exibir "offline" por engano).
 */
export function LiveStatus({ url }: { url: string }) {
  const t = useTranslations("projects");
  const ref = useRef<HTMLSpanElement>(null);
  const [ms, setMs] = useState<number | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let cancelled = false;

    const observer = new IntersectionObserver(async ([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      try {
        const start = performance.now();
        // no-cors: só queremos saber se responde e em quanto tempo
        await fetch(url, { mode: "no-cors", cache: "no-store" });
        if (!cancelled) setMs(Math.round(performance.now() - start));
      } catch {
        // sem rede ou bloqueado: fica sem indicador
      }
    });
    observer.observe(el);
    return () => {
      cancelled = true;
      observer.disconnect();
    };
  }, [url]);

  return (
    <span ref={ref} className="label-mono inline-flex items-center gap-2 text-neutral-400">
      {ms !== null && (
        <>
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
          </span>
          {t("online")} · {ms} ms
        </>
      )}
    </span>
  );
}
