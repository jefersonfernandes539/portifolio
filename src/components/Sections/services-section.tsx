"use client";

import { useTranslations } from "next-intl";
import { Bot, Globe, LayoutDashboard, Rocket, Check } from "lucide-react";
import { TiltCard } from "@/components/Effects/tilt-card";
import { Reveal, SectionHeader } from "@/components/Effects/reveal";
import { listKeys } from "@/lib/i18n-list";

const services = [
  { key: "systems", icon: LayoutDashboard },
  { key: "automation", icon: Bot },
  { key: "saas", icon: Rocket },
  { key: "sites", icon: Globe },
] as const;

export function ServicesSection() {
  const t = useTranslations("services");
  const tNav = useTranslations("navbar");

  return (
    <section id="services" className="py-24 md:py-28">
      <div className="mx-auto max-w-7xl px-6">
        <SectionHeader
          index="01"
          label={tNav("services")}
          title={t("title")}
          subtitle={t("subtitle")}
        />

        <div className="grid gap-4 md:grid-cols-2">
          {services.map(({ key, icon: Icon }, i) => (
            <Reveal key={key} delay={i * 0.06} className="h-full">
              <TiltCard className="h-full" maxTilt={4}>
                <article className="frame flex h-full flex-col p-6 md:p-8">
                  <div className="flex items-center justify-between">
                    <span className="label-mono text-amber-glow">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <Icon className="h-6 w-6 text-sky-glow" />
                  </div>
                  <h3 className="mt-8 text-2xl font-medium tracking-tight text-white">
                    {t(`items.${key}.title`)}
                  </h3>
                  <p className="mt-3 leading-relaxed text-neutral-400">
                    {t(`items.${key}.description`)}
                  </p>
                  <ul className="mt-6 flex-1 space-y-2.5">
                    {listKeys(t, `items.${key}.points`)
                      .map((i) => t(`items.${key}.points.${i}`))
                      .map((point) => (
                      <li
                        key={point}
                        className="flex items-start gap-3 text-sm text-neutral-300"
                      >
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                        {point}
                      </li>
                    ))}
                  </ul>
                  <p className="label-mono mt-8 border-t border-white/10 pt-4 text-neutral-500">
                    {t("example")}:{" "}
                    <span className="text-neutral-300">{t(`items.${key}.example`)}</span>
                  </p>
                </article>
              </TiltCard>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
