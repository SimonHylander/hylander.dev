/** A page the answer can cite. The id is the page's URL path. */
export type SourceId = "/" | "/cv" | `/work/${string}`;

export const questionLimits = {
  min: { length: 3, message: "Ask a question of at least 3 characters." },
  max: { length: 300, message: "Keep the question under 300 characters." },
} as const;

const sourcesLine = /^sources:(.*)$/i;

/**
 * Splits a streamed answer into its prose and the cited pages. The model ends an answer with
 * `Sources: /work/x, /cv`; only ids in `known` survive, so a made-up path never becomes a link.
 * A trailing partial line such as "Sour" is hidden while the stream is still arriving.
 */
export function parseAnswer(text: string, known: readonly SourceId[]) {
  const lines = text.trimEnd().split("\n");
  const last = lines.at(-1)?.trim() ?? "";
  const match = sourcesLine.exec(last);
  const isPartialMarker = last.length > 0 && "sources:".startsWith(last.toLowerCase());
  if (!match && !isPartialMarker) return { body: text.trim(), sources: [] };

  const cited = (match?.[1] ?? "").split(",").map((id) => id.trim());
  return {
    body: lines.slice(0, -1).join("\n").trim(),
    sources: known.filter((id) => cited.includes(id)),
  };
}
