"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { ArrowUpRight, Quote } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Reveal, SectionHeader } from "@/components/Effects/reveal";
import { listKeys } from "@/lib/i18n-list";

const richTags = {
  bold: (chunks: React.ReactNode) => (
    <span className="font-medium text-white">{chunks}</span>
  ),
};

const CLIENTS = [
  "Governo do Ceará",
  "Prefeitura de Fortaleza",
  "Beach Tur Jeri",
  "Eyna",
  "AlmostHackers",
];

const STATS = ["years", "orgs", "direct"] as const;

type Testimonial = { quote: string; name: string; role: string };

export function AboutSection() {
  const t = useTranslations("about");
  const tNav = useTranslations("navbar");
  const tTest = useTranslations("testimonials");
  const tA11y = useTranslations("a11y");
  const testimonials: Testimonial[] = listKeys(tTest, "items").map((i) => ({
    quote: tTest(`items.${i}.quote`),
    name: tTest(`items.${i}.name`),
    role: tTest(`items.${i}.role`),
  }));

  return (
    <section id="about" className="py-24 md:py-28">
      <div className="mx-auto max-w-7xl px-6">
        <SectionHeader index="04" label={tNav("about")} title={t("title")} />

        <div className="grid gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-20">
          <Reveal>
            <div className="frame p-3">
              <div className="relative aspect-[4/5] overflow-hidden">
                <Image
                  src="/foto-jeferson.jpeg"
                  alt={tA11y("photoAlt")}
                  fill
                  sizes="(min-width: 1024px) 400px, 100vw"
                  className="object-cover object-[50%_30%] transition-transform duration-700 hover:scale-105"
                />
              </div>
            </div>
          </Reveal>

          <div>
            <div className="space-y-6 text-lg leading-relaxed text-neutral-400">
              <Reveal>
                <p>{t.rich("p1", richTags)}</p>
              </Reveal>
              <Reveal delay={0.05}>
                <p>{t("p2")}</p>
              </Reveal>
              <Reveal delay={0.1}>
                <p>{t("p3")}</p>
              </Reveal>
            </div>

            <Reveal delay={0.15}>
              <dl className="mt-10 grid grid-cols-3 border-l border-t border-white/10">
                {STATS.map((key) => (
                  <div key={key} className="border-b border-r border-white/10 p-4 md:p-6">
                    <dt className="sr-only">{t(`stats.${key}.label`)}</dt>
                    <dd>
                      <span className="block text-3xl font-light text-amber-glow md:text-4xl">
                        {t(`stats.${key}.value`)}
                      </span>
                      <span className="mt-2 block text-xs leading-snug text-neutral-400 md:text-sm">
                        {t(`stats.${key}.label`)}
                      </span>
                    </dd>
                  </div>
                ))}
              </dl>
            </Reveal>

            <Reveal delay={0.2}>
              <p className="label-mono mt-10 text-neutral-500">{t("clientsLabel")}</p>
              <p className="mt-3 text-neutral-200">{CLIENTS.join("  ·  ")}</p>
            </Reveal>

            <Reveal delay={0.25}>
              <Link
                href="/carreira"
                className="label-mono mt-10 inline-flex items-center gap-2 text-sky-glow transition-colors hover:text-white"
              >
                {t("careerLink")} <ArrowUpRight className="h-4 w-4" />
              </Link>
            </Reveal>
          </div>
        </div>

        {/* Depoimentos: só aparecem quando houver algum cadastrado nas traduções */}
        {testimonials.length > 0 && (
          <div className="mt-32">
            <SectionHeader
              index="04.1"
              label={tTest("label")}
              title={tTest("title")}
            />
            <div className="grid gap-4 md:grid-cols-2">
              {testimonials.map((item, i) => (
                <Reveal key={item.name} delay={i * 0.06} className="h-full">
                  <figure className="frame flex h-full flex-col p-6 md:p-8">
                    <Quote className="h-6 w-6 text-amber-glow" />
                    <blockquote className="mt-6 flex-1 text-lg leading-relaxed text-neutral-200">
                      “{item.quote}”
                    </blockquote>
                    <figcaption className="mt-8 border-t border-white/10 pt-4">
                      <span className="block font-medium text-white">{item.name}</span>
                      <span className="label-mono mt-1 block text-neutral-500">
                        {item.role}
                      </span>
                    </figcaption>
                  </figure>
                </Reveal>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
