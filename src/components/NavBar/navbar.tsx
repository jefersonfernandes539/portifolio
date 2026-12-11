"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence, useScroll, useSpring } from "motion/react";
import { Command, Download, Menu, X } from "lucide-react";
import { openCommandPalette } from "@/components/Effects/command-palette";
import { Toggle } from "@/components";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { CONTACT, whatsappUrl } from "@/lib/contact";

/** Item do menu: rola até uma seção da página ou leva para outra página. */
type NavItem = { key: string } & ({ section: string } | { href: string });

const VARIANTS = {
  home: [
    { key: "home", section: "home" },
    { key: "services", section: "services" },
    { key: "projects", section: "projects" },
    { key: "process", section: "process" },
    { key: "about", section: "about" },
    { key: "contact", section: "contact" },
    { key: "career", href: "/carreira" },
  ],
  career: [
    { key: "home", href: "/" },
    { key: "career", section: "career" },
    { key: "stack", section: "stack" },
    { key: "experience", section: "experience" },
  ],
} satisfies Record<string, NavItem[]>;

export default function Navbar({
  variant = "home",
}: {
  variant?: keyof typeof VARIANTS;
}) {
  const t = useTranslations("navbar");
  const tA11y = useTranslations("a11y");
  const tCareer = useTranslations("career");
  const tWa = useTranslations("whatsapp");
  const items: NavItem[] = VARIANTS[variant];

  const [isOpen, setIsOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<string>(
    variant === "home" ? "home" : "career"
  );
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 30 });

  // Marca a seção que ocupa o meio da tela
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActiveSection(entry.target.id);
        }
      },
      { rootMargin: "-45% 0px -45% 0px" }
    );
    for (const item of items) {
      if (!("section" in item)) continue;
      const el = document.getElementById(item.section);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, [items]);

  useEffect(() => {
    document.body.style.overflow = isOpen ? "hidden" : "";
  }, [isOpen]);

  const scrollToSection = (id: string) => {
    setIsOpen(false);
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  };

  // Botão de destaque: orçamento na home, CV na carreira
  const cta =
    variant === "home"
      ? {
          href: whatsappUrl(tWa("message")),
          label: t("hire"),
          external: true,
          icon: null,
        }
      : {
          href: CONTACT.cv,
          label: tCareer("downloadCV"),
          external: false,
          icon: <Download className="h-3.5 w-3.5" />,
        };

  const ctaLink = (className: string) => (
    <a
      href={cta.href}
      {...(cta.external
        ? { target: "_blank", rel: "noopener noreferrer" }
        : { download: true })}
      className={className}
    >
      {cta.icon}
      {cta.label}
    </a>
  );

  return (
    <>
      <nav
        className="enter-down fixed top-0 inset-x-0 z-50 border-b border-white/10 bg-black/60 backdrop-blur-md"
      >
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
          <Link
            href="/"
            onClick={(e) => {
              if (variant === "home") {
                e.preventDefault();
                scrollToSection("home");
              }
            }}
            className="text-lg font-light tracking-[0.25em] text-white"
          >
            JEFERSON
          </Link>

          <div className="hidden md:flex items-center rounded-full border border-white/15 bg-black/40 p-1">
            {items.map((item) => {
              const active = "section" in item && activeSection === item.section;
              const className = cn(
                "relative rounded-full px-3.5 py-1.5 font-mono text-xs transition-colors",
                active ? "text-black" : "text-neutral-400 hover:text-white"
              );
              const inner = (
                <>
                  {active && (
                    <motion.span
                      layoutId="nav-active"
                      className="absolute inset-0 rounded-full bg-white"
                      transition={{ type: "spring", stiffness: 400, damping: 35 }}
                    />
                  )}
                  <span className="relative">{t(item.key)}</span>
                </>
              );
              return "section" in item ? (
                <button
                  key={item.key}
                  onClick={() => scrollToSection(item.section)}
                  className={className}
                >
                  {inner}
                </button>
              ) : (
                <Link key={item.key} href={item.href} className={className}>
                  {inner}
                </Link>
              );
            })}
          </div>

          <div className="hidden md:flex items-center gap-3">
            <span className="label-mono hidden xl:flex items-center gap-2 text-neutral-300">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
              </span>
              {t("available")}
            </span>
            <button
              type="button"
              onClick={openCommandPalette}
              aria-label={t("commands")}
              title={t("commands")}
              className="label-mono hidden items-center gap-1 rounded-md border border-white/15 px-2.5 py-2 text-neutral-400 transition-colors hover:border-white/40 hover:text-white lg:inline-flex"
            >
              <Command className="h-3.5 w-3.5" />K
            </button>
            <Toggle.Language />
            {ctaLink(
              "label-mono inline-flex items-center gap-2 rounded-md border border-amber-glow/40 px-3 py-2 text-amber-glow transition-colors hover:bg-amber-glow hover:text-black"
            )}
          </div>

          <button
            onClick={() => setIsOpen(!isOpen)}
            aria-label={isOpen ? tA11y("closeMenu") : tA11y("openMenu")}
            aria-expanded={isOpen}
            className="md:hidden p-2 text-white"
          >
            {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Progresso de leitura da página */}
        <motion.div
          className="absolute bottom-0 left-0 h-px w-full origin-left bg-gradient-to-r from-sky-glow via-violet-400 to-amber-glow"
          style={{ scaleX: progress }}
        />
      </nav>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 bg-black/95 backdrop-blur-xl md:hidden flex flex-col justify-center px-8"
          >
            <nav className="space-y-5">
              {items.map((item, index) => {
                const active = "section" in item && activeSection === item.section;
                const className = "flex items-baseline gap-4 text-left";
                const inner = (
                  <>
                    <span className="font-mono text-sm text-sky-glow">
                      {String(index).padStart(2, "0")}
                    </span>
                    <span
                      className={cn(
                        "text-4xl font-medium tracking-tight",
                        active ? "text-white" : "text-neutral-500"
                      )}
                    >
                      {t(item.key)}
                    </span>
                  </>
                );
                return (
                  <motion.div
                    key={item.key}
                    initial={{ opacity: 0, x: -30 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.05 * index }}
                  >
                    {"section" in item ? (
                      <button
                        onClick={() => scrollToSection(item.section)}
                        className={className}
                      >
                        {inner}
                      </button>
                    ) : (
                      <Link
                        href={item.href}
                        onClick={() => setIsOpen(false)}
                        className={className}
                      >
                        {inner}
                      </Link>
                    )}
                  </motion.div>
                );
              })}
            </nav>
            <div className="mt-12 flex items-center gap-4">
              <Toggle.Language />
              {ctaLink(
                "label-mono inline-flex items-center gap-2 rounded-md border border-amber-glow/40 px-4 py-3 text-amber-glow"
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
