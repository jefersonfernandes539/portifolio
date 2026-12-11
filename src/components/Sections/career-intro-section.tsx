"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { Download, Github, Linkedin, Mail } from "lucide-react";
import { Reveal } from "@/components/Effects/reveal";
import { CONTACT } from "@/lib/contact";

const richTags = {
  bold: (chunks: React.ReactNode) => (
    <span className="font-medium text-white">{chunks}</span>
  ),
  italic: (chunks: React.ReactNode) => (
    <span className="italic text-sky-glow">{chunks}</span>
  ),
};

const PARAGRAPHS = ["p1", "p2", "p3", "p4"] as const;

const iconLink =
  "rounded-md border border-white/20 p-3 text-neutral-300 transition-colors hover:border-white/50 hover:text-white";

export function CareerIntroSection() {
  const t = useTranslations("career");
  const tAbout = useTranslations("aboutSection");
  const tA11y = useTranslations("a11y");

  return (
    <section id="career" className="pb-28 pt-36 md:pb-36 md:pt-44">
      <div className="mx-auto grid max-w-7xl gap-12 px-6 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:gap-20">
        <Reveal>
          <div className="frame p-3">
            <div className="relative aspect-[4/5] overflow-hidden">
              <Image
                src="/foto-jeferson.jpeg"
                alt={tA11y("photoAlt")}
                fill
                priority
                sizes="(min-width: 1024px) 360px, 100vw"
                className="object-cover object-[50%_30%] grayscale transition-all duration-700 hover:grayscale-0"
              />
            </div>
          </div>
        </Reveal>

        <div>
          <Reveal>
            <p className="label-mono mb-5 text-sky-glow">01 / {t("label")}</p>
            <h1 className="text-4xl font-medium tracking-tight text-white md:text-6xl">
              Jeferson Fernandes
            </h1>
            <p className="mt-3 font-mono text-amber-glow">{t("role")}</p>
            <p className="mt-6 text-neutral-500">{t("intro")}</p>
          </Reveal>

          <div className="mt-10 space-y-6 text-lg leading-relaxed text-neutral-400">
            {PARAGRAPHS.map((key, i) => (
              <Reveal key={key} delay={i * 0.05}>
                <p>{tAbout.rich(`paragraphs.${key}`, richTags)}</p>
              </Reveal>
            ))}
          </div>

          <Reveal delay={0.2} className="mt-10 flex flex-wrap items-center gap-3">
            <a
              href={CONTACT.cv}
              download
              className="inline-flex items-center gap-2 rounded-md bg-white px-5 py-3 text-sm font-medium text-black transition-colors hover:bg-amber-glow"
            >
              <Download className="h-4 w-4" />
              {t("downloadCV")}
            </a>
            <a
              href={CONTACT.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={tA11y("linkedin")}
              className={iconLink}
            >
              <Linkedin className="h-4 w-4" />
            </a>
            <a
              href={CONTACT.github}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={tA11y("github")}
              className={iconLink}
            >
              <Github className="h-4 w-4" />
            </a>
            <a
              href={`mailto:${CONTACT.email}`}
              aria-label={CONTACT.email}
              className={iconLink}
            >
              <Mail className="h-4 w-4" />
            </a>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
