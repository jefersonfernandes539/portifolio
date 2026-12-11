"use client";

import { useTranslations } from "next-intl";
import { ArrowUpRight, MessageCircle } from "lucide-react";
import { Reveal } from "@/components/Effects/reveal";
import { whatsappUrl } from "@/lib/contact";

/** Faixa de chamada no meio da página, logo depois dos projetos. */
export function CtaBand() {
  const t = useTranslations("ctaBand");
  const tWa = useTranslations("whatsapp");

  return (
    <section className="mx-auto max-w-7xl px-6 pb-24 md:pb-28">
      <Reveal>
        <div className="frame flex flex-col items-start justify-between gap-8 bg-gradient-to-r from-amber-glow/[0.06] via-transparent to-sky-glow/[0.06] p-8 md:flex-row md:items-center md:p-12">
          <div>
            <p className="text-3xl font-medium tracking-tight text-white md:text-4xl">
              {t("title")}
            </p>
            <p className="mt-3 max-w-xl text-neutral-400">{t("text")}</p>
          </div>
          <a
            href={whatsappUrl(tWa("message"))}
            target="_blank"
            rel="noopener noreferrer"
            className="group inline-flex shrink-0 items-center gap-2 rounded-md bg-white px-6 py-3.5 text-sm font-medium text-black transition-colors hover:bg-amber-glow"
          >
            <MessageCircle className="h-4 w-4" />
            {t("button")}
            <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </a>
        </div>
      </Reveal>
    </section>
  );
}
