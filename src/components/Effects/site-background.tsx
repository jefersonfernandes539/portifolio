"use client";

import dynamic from "next/dynamic";
import { CustomCursor } from "@/components/Effects/custom-cursor";
import { useGraphics, useIsDesktop, usePageIdle } from "@/lib/use-is-desktop";

const CosmosBackground = dynamic(
  () => import("@/components/Effects/cosmos-background"),
  { ssr: false }
);

/** Fundo cósmico + cursor customizado, iguais em todas as páginas. */
export function SiteBackground() {
  const isDesktop = useIsDesktop();
  const { webgl, lite } = useGraphics();
  const idle = usePageIdle();

  return (
    <>
      {/* Fundo cósmico em WebGL, montado só depois da primeira carga */}
      {webgl === true && idle && <CosmosBackground lite={lite} />}
      {/* Estrelas em CSS também enquanto o WebGL não entra, para o fundo não ficar vazio */}
      {(webgl === false || !idle) && (
        <div className="fixed inset-0 -z-10 bg-stars opacity-60" aria-hidden />
      )}
      {isDesktop && <CustomCursor />}
    </>
  );
}
