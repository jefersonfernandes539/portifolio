"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";

type Metrics = { lcp?: number; cls: number; kb?: number; fps?: number };

/**
 * Mostra as métricas reais desta visita, medidas no navegador de quem está lendo:
 * LCP (tempo até o maior conteúdo aparecer), CLS (estabilidade do layout),
 * peso transferido e FPS atual.
 */
export function LiveMetrics() {
  const t = useTranslations("metrics");
  const [m, setM] = useState<Metrics>({ cls: 0 });

  useEffect(() => {
    const observers: PerformanceObserver[] = [];
    const observe = (type: string, cb: (entries: PerformanceEntryList) => void) => {
      try {
        const po = new PerformanceObserver((list) => cb(list.getEntries()));
        po.observe({ type, buffered: true });
        observers.push(po);
      } catch {
        // Safari não suporta alguns tipos; a métrica só não aparece
      }
    };

    observe("largest-contentful-paint", (entries) => {
      const last = entries[entries.length - 1];
      if (last) setM((p) => ({ ...p, lcp: last.startTime }));
    });
    observe("layout-shift", (entries) => {
      let sum = 0;
      for (const e of entries as (PerformanceEntry & { value: number; hadRecentInput: boolean })[]) {
        if (!e.hadRecentInput) sum += e.value;
      }
      if (sum) setM((p) => ({ ...p, cls: p.cls + sum }));
    });

    const updateWeight = () => {
      const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
      const resources = performance.getEntriesByType("resource") as PerformanceResourceTiming[];
      const bytes =
        (nav?.transferSize ?? 0) + resources.reduce((sum, r) => sum + (r.transferSize || 0), 0);
      if (bytes) setM((p) => ({ ...p, kb: bytes / 1024 }));
    };
    const weightTimer = setTimeout(updateWeight, 4000);

    // FPS: conta quadros por segundo, só enquanto o rodapé estiver montado
    let frames = 0;
    let last = performance.now();
    let raf = requestAnimationFrame(function loop() {
      frames++;
      const now = performance.now();
      if (now - last >= 1000) {
        const fps = Math.round((frames * 1000) / (now - last));
        if (Number.isFinite(fps)) setM((p) => ({ ...p, fps }));
        frames = 0;
        last = now;
      }
      raf = requestAnimationFrame(loop);
    });

    return () => {
      observers.forEach((o) => o.disconnect());
      clearTimeout(weightTimer);
      cancelAnimationFrame(raf);
    };
  }, []);

  const items = [
    { label: "LCP", value: m.lcp !== undefined ? `${(m.lcp / 1000).toFixed(2)}s` : "—", good: (m.lcp ?? 0) < 2500 },
    { label: "CLS", value: m.cls.toFixed(3), good: m.cls < 0.1 },
    { label: t("weight"), value: m.kb !== undefined ? `${Math.round(m.kb)} KB` : "—", good: true },
    { label: "FPS", value: m.fps !== undefined ? String(m.fps) : "—", good: (m.fps ?? 60) >= 50 },
  ];

  return (
    <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 font-mono text-[0.68rem] uppercase tracking-wider text-neutral-500">
      <span className="flex items-center gap-2 text-neutral-400">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
        {t("title")}
      </span>
      {items.map((item) => (
        <span key={item.label}>
          {item.label}{" "}
          <span className={item.good ? "text-emerald-400" : "text-amber-glow"}>
            {item.value}
          </span>
        </span>
      ))}
    </div>
  );
}
