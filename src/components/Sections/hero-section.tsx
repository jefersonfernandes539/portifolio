"use client";

import { useTranslations } from "next-intl";
import { ArrowDown, ArrowUpRight, Linkedin, MessageCircle } from "lucide-react";
import dynamic from "next/dynamic";
import { useGraphics, usePageIdle } from "@/lib/use-is-desktop";
import { CONTACT, whatsappUrl } from "@/lib/contact";

// three.js só é baixado no navegador, depois do conteúdo principal
const HeroScene = dynamic(() => import("@/components/Effects/hero-scene"), {
  ssr: false,
});


export function HeroSection() {
  const t = useTranslations("hero");
  const tA11y = useTranslations("a11y");
  const tWa = useTranslations("whatsapp");
  const { webgl, lite } = useGraphics();
  const idle = usePageIdle();

  const scrollTo = (id: string) =>
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });

  return (
    <section
      id="home"
      className="relative flex min-h-[100svh] flex-col overflow-hidden pt-16"
    >
      <div className="absolute inset-0 bg-grid" aria-hidden />

      {/* Linha superior de metadados */}
      <div
        style={{ "--d": "100ms" } as React.CSSProperties}
        className="enter relative z-10 mx-auto flex w-full max-w-7xl items-start justify-between px-6 pt-8"
      >
        <div>
          <p className="label-mono text-neutral-400">
            <span className="text-amber-glow">00</span> {"//"} {t("role")}
          </p>
          <p className="mt-1 font-mono text-[0.65rem] tracking-widest text-neutral-600 uppercase">
            {t("tagline")}
          </p>
        </div>
        <p className="label-mono hidden text-neutral-500 sm:block">
          Fortaleza, CE — BR
        </p>
      </div>

      {/* Nome em partículas; em texto enquanto elas não carregam */}
      <div className="relative flex min-h-[300px] flex-1 items-center justify-center">
        {webgl && idle && <HeroScene lite={lite} />}
        <h1
          className={
            // Nome em texto até as partículas assumirem (ou sempre, sem WebGL)
            webgl && idle
              ? "sr-only"
              : "relative z-10 px-6 text-center text-5xl font-light tracking-[0.15em] text-white sm:text-6xl"
          }
        >
          Jeferson Fernandes
          <span className="sr-only"> — {t("role")}</span>
        </h1>
      </div>

      {/* Chamada e ações */}
      <div className="relative z-10 mx-auto w-full max-w-3xl px-6 pb-16 text-center">
        <p
          style={{ "--d": "150ms" } as React.CSSProperties}
          className="enter text-balance text-xl leading-snug text-neutral-100 md:text-2xl"
        >
          {t("description")}
        </p>

        <div
          style={{ "--d": "250ms" } as React.CSSProperties}
          className="enter mt-8 flex flex-wrap items-center justify-center gap-3"
        >
          <a
            href={whatsappUrl(tWa("message"))}
            target="_blank"
            rel="noopener noreferrer"
            className="group inline-flex items-center gap-2 rounded-md bg-white px-5 py-3 text-sm font-medium text-black transition-colors hover:bg-amber-glow"
          >
            <MessageCircle className="h-4 w-4" />
            {t("cta")}
          </a>
          <button
            onClick={() => scrollTo("projects")}
            className="group inline-flex items-center gap-2 rounded-md border border-white/20 px-5 py-3 text-sm font-medium text-white transition-colors hover:border-white/50 hover:bg-white/5"
          >
            {t("viewProjects")}
            <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </button>
          <a
            href={CONTACT.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={tA11y("linkedin")}
            className="rounded-md border border-white/20 p-3 text-neutral-300 transition-colors hover:border-white/50 hover:text-white"
          >
            <Linkedin className="h-4 w-4" />
          </a>
        </div>

        <p
          style={{ "--d": "350ms" } as React.CSSProperties}
          className="enter label-mono mt-5 text-neutral-500"
        >
          {t("trust")}
        </p>

        <button
          type="button"
          onClick={() => scrollTo("services")}
          aria-label={tA11y("scrollDown")}
          style={{ "--d": "450ms" } as React.CSSProperties}
          className="enter mx-auto mt-10 flex flex-col items-center gap-2"
        >
          <span className="font-mono text-2xl text-amber-glow drop-shadow-[0_0_12px_rgba(245,196,107,0.6)]">
            {"</>"}
          </span>
          <span className="label-mono flex items-center gap-1 text-neutral-500">
            {t("explore")} <ArrowDown className="h-3 w-3 animate-bounce" />
          </span>
        </button>
      </div>
    </section>
  );
}
