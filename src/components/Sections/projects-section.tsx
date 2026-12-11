"use client";

import { useMemo, useState } from "react";
import { ArrowUpRight, Github, X } from "lucide-react";
import Image from "next/image";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useTranslations } from "next-intl";
import { TiltCard } from "@/components/Effects/tilt-card";
import { Reveal, SectionHeader } from "@/components/Effects/reveal";
import { CONTACT } from "@/lib/contact";
import { LiveStatus } from "@/components/Effects/live-status";

type ProjectType = "system" | "saas" | "platform" | "site";
const TYPES: ProjectType[] = ["system", "saas", "platform", "site"];

type Project = {
  key: string;
  image: string;
  tags: string[];
  type: ProjectType;
  githubUrl?: string;
  /** Sem liveUrl o card mostra "Em lançamento" no lugar do link */
  liveUrl?: string;
};

// Ordem: projetos com cliente real primeiro
const projects: Project[] = [
  {
    key: "project4",
    image: "/project4.png",
    tags: ["Next.js", "TypeScript", "Supabase", "Chart.js"],
    type: "system",
    githubUrl: "https://github.com/jefersonfernandes539/crm-turfrontend",
    liveUrl: "https://beachtur.vercel.app/",
  },
  {
    key: "project6",
    image: "/project6.png",
    tags: ["Next.js", "TypeScript", "SQLite", "Tailwind", "PWA"],
    type: "system",
  },
  {
    key: "project5",
    image: "/project5.png",
    tags: ["Next.js", "TypeScript", "Prisma", "PostgreSQL", "3D/AR"],
    type: "saas",
    liveUrl: "https://cardapio3-dar-saas-admin.vercel.app/",
  },
  {
    key: "project1",
    image: "/img1.png",
    tags: ["Next.js", "TypeScript", "C# .NET", "PostgreSQL", "Leaflet"],
    type: "platform",
    githubUrl: "https://github.com/jefersonfernandes539/OscFrontend",
    liveUrl: "https://redemobilize.vercel.app/",
  },
  {
    key: "project2",
    image: "/project2.png",
    tags: ["Next.js", "TypeScript", "ShadCN"],
    type: "site",
    githubUrl: "https://github.com/jefersonfernandes539/portifolio-psicologa",
    liveUrl: "https://portifoliopsicologa.vercel.app/",
  },
];

// Tecnologias em ordem de frequência (as mais usadas primeiro)
const STACK = (() => {
  const count = new Map<string, number>();
  for (const p of projects) for (const tag of p.tags) count.set(tag, (count.get(tag) ?? 0) + 1);
  return [...count.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([tag]) => tag);
})();

const chip =
  "label-mono inline-flex items-center gap-2 border px-3 py-2 transition-colors disabled:cursor-not-allowed disabled:opacity-30";
const chipOff = "border-white/10 text-neutral-400 hover:border-white/30 hover:text-white";
const chipOn = "border-amber-glow/60 bg-amber-glow/10 text-amber-glow";

export function ProjectsSection() {
  const t = useTranslations("projects");
  const tNav = useTranslations("navbar");
  const reduced = useReducedMotion();

  const [type, setType] = useState<ProjectType | "all">("all");
  const [stack, setStack] = useState<string[]>([]);

  const matchesStack = (p: Project, selected: string[]) => selected.every((s) => p.tags.includes(s));

  const visible = useMemo(
    () => projects.filter((p) => (type === "all" || p.type === type) && matchesStack(p, stack)),
    [type, stack],
  );

  // Contagens levam em conta o outro filtro, para nunca levar a uma lista vazia
  const typeCount = (value: ProjectType | "all") =>
    projects.filter((p) => (value === "all" || p.type === value) && matchesStack(p, stack)).length;
  const stackCount = (tag: string) =>
    projects.filter(
      (p) => (type === "all" || p.type === type) && matchesStack(p, stack.includes(tag) ? stack : [...stack, tag]),
    ).length;

  const toggleStack = (tag: string) =>
    setStack((cur) => (cur.includes(tag) ? cur.filter((s) => s !== tag) : [...cur, tag]));
  const clear = () => {
    setType("all");
    setStack([]);
  };
  const filtered = type !== "all" || stack.length > 0;

  return (
    <section id="projects" className="py-24 md:py-28">
      <div className="mx-auto max-w-7xl px-6">
        <SectionHeader
          index="02"
          label={tNav("projects")}
          title={t("title")}
          subtitle={t("subtitle")}
        />

        <Reveal className="mb-10 space-y-5">
          <div role="group" aria-label={t("filters.type")} className="flex flex-wrap gap-2">
            {(["all", ...TYPES] as const).map((value) => {
              const n = typeCount(value);
              const active = type === value;
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={active}
                  disabled={n === 0 && !active}
                  onClick={() => setType(value)}
                  className={`${chip} ${active ? chipOn : chipOff}`}
                >
                  {value === "all" ? t("filters.all") : t(`types.${value}`)}
                  <span className="text-[0.6rem] opacity-60">{n}</span>
                </button>
              );
            })}
          </div>

          <div className="-mx-6 flex items-center gap-2 overflow-x-auto px-6 pb-1 [scrollbar-width:none] md:mx-0 md:flex-wrap md:overflow-visible md:px-0 md:pb-0">
            <span className="label-mono mr-1 shrink-0 text-neutral-600">{t("filters.stack")}</span>
            {STACK.map((tag) => {
              const active = stack.includes(tag);
              const n = stackCount(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  aria-pressed={active}
                  disabled={n === 0 && !active}
                  onClick={() => toggleStack(tag)}
                  className={`${chip} shrink-0 px-2.5 py-1.5 normal-case ${active ? chipOn : chipOff}`}
                >
                  {tag}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between border-t border-white/10 pt-4">
            <p className="label-mono text-neutral-500" aria-live="polite">
              {t("filters.showing", { count: visible.length, total: projects.length })}
            </p>
            {filtered && (
              <button
                type="button"
                onClick={clear}
                className="label-mono inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap text-neutral-400 transition-colors hover:text-white"
              >
                <X className="h-3.5 w-3.5" /> {t("filters.clear")}
              </button>
            )}
          </div>
        </Reveal>

        <motion.div layout={!reduced} className="grid gap-4 md:grid-cols-2">
          <AnimatePresence mode="popLayout" initial={false}>
            {visible.map((project) => (
              <motion.article
                key={project.key}
                layout={!reduced}
                initial={reduced ? false : { opacity: 0, y: 16, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                className="h-full"
              >
                <ProjectCard project={project} />
              </motion.article>
            ))}
          </AnimatePresence>
        </motion.div>

        {visible.length === 0 && (
          <p className="py-16 text-center text-neutral-500">{t("filters.empty")}</p>
        )}

        <Reveal className="mt-12 text-center">
          <a
            href={CONTACT.github}
            target="_blank"
            rel="noopener noreferrer"
            className="label-mono inline-flex items-center gap-2 text-neutral-300 transition-colors hover:text-amber-glow"
          >
            {t("viewMore")} <ArrowUpRight className="h-4 w-4" />
          </a>
        </Reveal>
      </div>
    </section>
  );
}

function ProjectCard({ project }: { project: Project }) {
  const t = useTranslations("projects");

  return (
    <TiltCard className="h-full" maxTilt={5}>
      <div className="frame group flex h-full flex-col p-3">
        <div className="relative aspect-[16/10] overflow-hidden border border-white/10">
          <Image
            src={project.image}
            alt={t(`${project.key}.title`)}
            fill
            sizes="(min-width: 1280px) 620px, (min-width: 768px) 50vw, 100vw"
            className="object-cover object-top opacity-85 saturate-50 transition-all duration-700 group-hover:scale-105 group-hover:opacity-100 group-hover:saturate-100"
          />
          <span className="label-mono absolute left-3 top-3 border border-white/20 bg-black/70 px-2 py-1 backdrop-blur">
            <span className="text-amber-glow">{t(`types.${project.type}`)}</span>
          </span>
        </div>

        <div className="flex flex-1 flex-col px-2 pb-2 pt-5">
          <div className="flex items-start justify-between gap-4">
            <p className="font-mono text-[0.68rem] uppercase tracking-widest text-neutral-500">
              {project.tags.join(" · ")}
            </p>
            {project.liveUrl && <LiveStatus url={project.liveUrl} />}
          </div>
          <h3 className="mt-2 text-2xl font-medium tracking-tight text-white">
            {t(`${project.key}.title`)}
          </h3>
          <p className="mt-3 flex-1 text-sm leading-relaxed text-neutral-400">
            {t(`${project.key}.description`)}
          </p>
          {/* Estudo de caso: o resultado (com número) só aparece quando preenchido */}
          {t.has(`${project.key}.result`) && (
            <p className="mt-4 border-l-2 border-amber-glow/60 pl-3 text-sm leading-relaxed text-neutral-200">
              <span className="label-mono mr-2 text-amber-glow">{t("resultLabel")}</span>
              {t(`${project.key}.result`)}
            </p>
          )}

          <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-4">
            {project.githubUrl ? (
              <a
                href={project.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="label-mono inline-flex items-center gap-2 text-neutral-400 transition-colors hover:text-white"
              >
                <Github className="h-3.5 w-3.5" /> {t("code")}
              </a>
            ) : (
              <span className="label-mono text-neutral-600">{t("private")}</span>
            )}
            {project.liveUrl ? (
              <a
                href={project.liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="label-mono inline-flex items-center gap-1 text-sky-glow transition-colors hover:text-white"
              >
                {t("demo")} <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            ) : (
              <span className="label-mono text-amber-glow/80">{t("launching")}</span>
            )}
          </div>
        </div>
      </div>
    </TiltCard>
  );
}
