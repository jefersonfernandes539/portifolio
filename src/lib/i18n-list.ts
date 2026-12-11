/**
 * Índices de uma lista de mensagens ("0", "1", ...).
 *
 * Com as mensagens pré-compiladas no build (next.config.ts), listas do JSON
 * chegam como objetos de chaves numéricas, e cada item é lido com t(`lista.${i}`).
 * Lista vazia ou ausente vira [].
 */
export function listKeys(
  t: { has: (key: never) => boolean; raw: (key: never) => unknown },
  path: string
): string[] {
  const key = path as never;
  if (!t.has(key)) return [];
  const raw = t.raw(key);
  if (Array.isArray(raw)) return raw.map((_, i) => String(i));
  if (raw && typeof raw === "object") {
    return Object.keys(raw).sort((a, b) => Number(a) - Number(b));
  }
  return [];
}
