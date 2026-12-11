"use client";

import { useTranslations } from "next-intl";
import { Reveal, SectionHeader } from "@/components/Effects/reveal";

// Mesmas categorias do currículo
const stack = [
  {
    key: "frontend",
    items: ["React", "Next.js", "TypeScript", "JavaScript", "Chakra UI", "ShadCN", "HTML5", "CSS3"],
  },
  {
    key: "backend",
    items: ["Node.js", "NestJS", "C# .NET", "Entity Framework", "APIs REST", "JWT", "Multi-tenant"],
  },
  {
    key: "database",
    items: ["PostgreSQL", "SQL Server", "Drizzle ORM", "Entity Framework"],
  },
  {
    key: "mobile",
    items: ["React Native", "Kotlin", "Jetpack Compose", "Room", "StateFlow"],
  },
  {
    key: "automation",
    items: ["RPA", "N8N", "WhatsApp", "Webhooks", "Twilio", "Web Crawling"],
  },
  {
    key: "devops",
    items: ["Git", "GitHub", "Docker", "Jenkins", "Azure", "CI/CD", "Postman", "Firebase"],
  },
] as const;

export function StackSection() {
  const t = useTranslations("aboutSection");
  const tSec = useTranslations("sections");

  return (
    <section id="stack" className="py-24 md:py-28">
      <div className="mx-auto grid max-w-7xl gap-12 px-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-20">
        <SectionHeader
          index="02"
          label={tSec("stackLabel")}
          title={tSec("stackHeadline")}
          className="mb-0"
        />
        <Reveal>
          <ul className="grid grid-cols-2 border-l border-t border-white/10">
            {stack.map(({ key, items }, i) => (
              <li
                key={key}
                className="group relative border-b border-r border-white/10 bg-black/40 p-6 transition-colors hover:bg-white/[0.03]"
              >
                <span className="font-mono text-xs text-neutral-500">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <p className="mt-4 font-medium text-amber-glow">
                  {t(`skills.${key}`)}
                </p>
                <p className="mt-2 font-mono text-xs leading-relaxed text-neutral-400 transition-colors group-hover:text-neutral-200">
                  {items.join(" · ")}
                </p>
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </section>
  );
}
