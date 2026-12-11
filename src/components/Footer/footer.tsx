"use client";

import { ArrowUp, ArrowUpRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Reveal } from "@/components/Effects/reveal";
import { CONTACT } from "@/lib/contact";
import { LiveMetrics } from "@/components/Effects/live-metrics";

export function Footer() {
  const t = useTranslations("footer");
  const tSec = useTranslations("sections");
  const currentYear = new Date().getFullYear();

  return (
    <footer className="border-t border-white/10">
      <div className="mx-auto max-w-7xl px-6 py-20">
        <Reveal className="flex flex-col justify-between gap-10 md:flex-row md:items-end">
          <div>
            <p className="label-mono text-neutral-500">Jeferson Fernandes</p>
            <p className="mt-4 text-3xl font-medium tracking-tight text-white md:text-4xl">
              {tSec("footerHeadline")}
            </p>
            <p className="mt-3 max-w-md text-neutral-400">{t("description")}</p>
            <Link
              href="/carreira"
              className="label-mono mt-6 inline-flex items-center gap-2 text-sky-glow transition-colors hover:text-white"
            >
              {t("recruiters")} <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="flex flex-wrap items-center gap-8">
            <a
              href={CONTACT.github}
              target="_blank"
              rel="noopener noreferrer"
              className="label-mono text-neutral-400 transition-colors hover:text-white"
            >
              GitHub
            </a>
            <a
              href={CONTACT.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className="label-mono text-neutral-400 transition-colors hover:text-white"
            >
              LinkedIn
            </a>
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              className="group inline-flex items-center gap-2 text-white"
            >
              {tSec("backToTop")}
              <ArrowUp className="h-4 w-4 transition-transform group-hover:-translate-y-1" />
            </button>
          </div>
        </Reveal>
      </div>

      {/* Espaço extra à direita/embaixo para não ficar sob o botão flutuante do WhatsApp */}
      <div className="border-t border-white/10 pb-24 pt-5 md:pb-5">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-6 md:flex-row md:pr-24 2xl:pr-6">
          <p className="font-mono text-xs tracking-wider text-neutral-500">
            © {currentYear} Jeferson Fernandes · {t("rightsReserved")}
          </p>
          <LiveMetrics />
        </div>
      </div>
    </footer>
  );
}
