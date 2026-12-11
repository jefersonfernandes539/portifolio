"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useLocale, useTranslations } from "next-intl";
import {
  ArrowRight,
  Briefcase,
  Download,
  Languages,
  Mail,
  MessageCircle,
  Search,
  Sparkles,
} from "lucide-react";
import { openGalaxyMode } from "./galaxy-mode";
import { usePathname, useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { CONTACT, whatsappUrl } from "@/lib/contact";

type Command = {
  id: string;
  label: string;
  group: string;
  icon: React.ComponentType<{ className?: string }>;
  run: () => void;
};

const HOME_SECTIONS = ["home", "services", "projects", "process", "about", "contact"] as const;

/** Evento global para abrir a paleta a partir de qualquer botão. */
export const openCommandPalette = () => window.dispatchEvent(new Event("open-command-palette"));

/** Paleta de comandos (Ctrl/⌘ + K): navegação e ações rápidas pelo teclado. */
export function CommandPalette() {
  const t = useTranslations("palette");
  const tNav = useTranslations("navbar");
  const tWa = useTranslations("whatsapp");
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const close = useCallback(() => {
    setOpen(false);
    setQuery("");
    setActive(0);
  }, []);

  const goToSection = useCallback(
    (id: string) => {
      if (pathname === "/") {
        document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
      } else {
        router.push(`/#${id}`);
      }
    },
    [pathname, router]
  );

  const commands = useMemo<Command[]>(
    () => [
      ...HOME_SECTIONS.map((id) => ({
        id: `go-${id}`,
        label: tNav(id),
        group: t("navigate"),
        icon: ArrowRight,
        run: () => goToSection(id),
      })),
      {
        id: "career",
        label: tNav("career"),
        group: t("navigate"),
        icon: Briefcase,
        run: () => router.push("/carreira"),
      },
      {
        id: "whatsapp",
        label: t("whatsapp"),
        group: t("actions"),
        icon: MessageCircle,
        run: () => window.open(whatsappUrl(tWa("message")), "_blank", "noopener"),
      },
      {
        id: "email",
        label: t("email"),
        group: t("actions"),
        icon: Mail,
        run: () => {
          window.location.href = `mailto:${CONTACT.email}`;
        },
      },
      {
        id: "cv",
        label: t("cv"),
        group: t("actions"),
        icon: Download,
        run: () => {
          const a = document.createElement("a");
          a.href = CONTACT.cv;
          a.download = "";
          a.click();
        },
      },
      {
        id: "galaxy",
        label: t("galaxy"),
        group: t("actions"),
        icon: Sparkles,
        run: openGalaxyMode,
      },
      {
        id: "lang",
        label: locale === "pt" ? "Switch to English" : "Mudar para Português",
        group: t("actions"),
        icon: Languages,
        run: () => router.replace(pathname, { locale: locale === "pt" ? "en" : "pt" }),
      },
    ],
    [t, tNav, tWa, goToSection, router, pathname, locale]
  );

  const filtered = useMemo(() => {
    const q = query
      .trim()
      .toLowerCase()
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "");
    if (!q) return commands;
    return commands.filter((c) =>
      c.label
        .toLowerCase()
        .normalize("NFD")
        .replace(/[̀-ͯ]/g, "")
        .includes(q)
    );
  }, [commands, query]);

  // Atalho global e abertura via evento
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    const onOpen = () => setOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener("open-command-palette", onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("open-command-palette", onOpen);
    };
  }, []);

  useEffect(() => {
    if (open) requestAnimationFrame(() => inputRef.current?.focus());
  }, [open]);

  const runCommand = (cmd: Command | undefined) => {
    if (!cmd) return;
    close();
    cmd.run();
  };

  const onInputKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => (a + 1) % Math.max(filtered.length, 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => (a - 1 + filtered.length) % Math.max(filtered.length, 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      runCommand(filtered[active]);
    } else if (e.key === "Escape") {
      close();
    }
  };

  let lastGroup = "";

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          className="fixed inset-0 z-[90] flex items-start justify-center bg-black/70 px-4 pt-[15vh] backdrop-blur-sm"
          onMouseDown={close}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={t("title")}
            initial={{ opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.98 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            onMouseDown={(e) => e.stopPropagation()}
            className="frame w-full max-w-lg overflow-hidden bg-neutral-950 shadow-2xl"
          >
            <div className="flex items-center gap-3 border-b border-white/10 px-4">
              <Search className="h-4 w-4 shrink-0 text-neutral-500" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActive(0);
                }}
                onKeyDown={onInputKey}
                placeholder={t("placeholder")}
                role="combobox"
                aria-expanded="true"
                aria-controls="command-list"
                aria-activedescendant={filtered[active] ? `cmd-${filtered[active].id}` : undefined}
                className="h-14 w-full bg-transparent text-white placeholder:text-neutral-600 focus:outline-none"
              />
              <kbd className="label-mono rounded border border-white/15 px-1.5 py-0.5 text-neutral-500">
                esc
              </kbd>
            </div>

            <ul id="command-list" role="listbox" className="max-h-80 overflow-y-auto p-2">
              {filtered.length === 0 && (
                <li className="px-3 py-6 text-center text-sm text-neutral-500">{t("empty")}</li>
              )}
              {filtered.map((cmd, i) => {
                const header = cmd.group !== lastGroup ? cmd.group : null;
                lastGroup = cmd.group;
                const Icon = cmd.icon;
                return (
                  <li key={cmd.id} role="presentation">
                    {header && (
                      <p className="label-mono px-3 pb-1 pt-3 text-neutral-600">{header}</p>
                    )}
                    <button
                      id={`cmd-${cmd.id}`}
                      role="option"
                      aria-selected={i === active}
                      onMouseEnter={() => setActive(i)}
                      onClick={() => runCommand(cmd)}
                      className={cn(
                        "flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-left text-sm transition-colors",
                        i === active ? "bg-white/10 text-white" : "text-neutral-400"
                      )}
                    >
                      <Icon className={cn("h-4 w-4", i === active ? "text-amber-glow" : "text-neutral-600")} />
                      {cmd.label}
                    </button>
                  </li>
                );
              })}
            </ul>

            <div className="label-mono flex items-center gap-4 border-t border-white/10 px-4 py-2.5 text-neutral-600">
              <span>↑↓ {t("move")}</span>
              <span>↵ {t("select")}</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
