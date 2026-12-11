"use client";

import { useTranslations } from "next-intl";
import { Plus } from "lucide-react";
import { Reveal, SectionHeader } from "@/components/Effects/reveal";
import { listKeys } from "@/lib/i18n-list";

type FaqItem = { q: string; a: string };

export function FaqSection() {
  const t = useTranslations("faq");
  const items: FaqItem[] = listKeys(t, "items").map((i) => ({
    q: t(`items.${i}.q`),
    a: t(`items.${i}.a`),
  }));

  return (
    <section id="faq" className="py-24 md:py-28">
      <div className="mx-auto grid max-w-7xl gap-12 px-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-20">
        <SectionHeader index="05" label="FAQ" title={t("title")} className="mb-0" />

        <Reveal>
          <div className="border-t border-white/10">
            {items.map((item, i) => (
              <details
                key={item.q}
                open={i === 0}
                className="group border-b border-white/10"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-6 text-lg text-white transition-colors hover:text-amber-glow [&::-webkit-details-marker]:hidden">
                  {item.q}
                  <Plus className="h-5 w-5 shrink-0 text-neutral-500 transition-transform duration-300 group-open:rotate-45" />
                </summary>
                <p className="pb-6 pr-10 leading-relaxed text-neutral-400">
                  {item.a}
                </p>
              </details>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
