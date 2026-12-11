"use client";

import { useTranslations } from "next-intl";
import { Reveal, SectionHeader } from "@/components/Effects/reveal";

const STEPS = ["1", "2", "3", "4"] as const;

export function ProcessSection() {
  const t = useTranslations("process");
  const tNav = useTranslations("navbar");

  return (
    <section id="process" className="py-24 md:py-28">
      <div className="mx-auto max-w-7xl px-6">
        <SectionHeader
          index="03"
          label={tNav("process")}
          title={t("title")}
          subtitle={t("subtitle")}
        />

        <ol className="grid border-l border-t border-white/10 md:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step, i) => (
            <li
              key={step}
              className="border-b border-r border-white/10 bg-black/40 p-6 md:p-8"
            >
              <Reveal delay={i * 0.08}>
                <span className="font-mono text-4xl font-light text-amber-glow">
                  {step.padStart(2, "0")}
                </span>
                <h3 className="mt-8 text-xl font-medium text-white">
                  {t(`steps.${step}.title`)}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-neutral-400">
                  {t(`steps.${step}.description`)}
                </p>
              </Reveal>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
