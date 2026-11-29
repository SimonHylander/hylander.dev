import type { CSSProperties } from "react";
import type { CaseStudySlug } from "@/content/work";

/**
 * Props for a part of a case study that appears both in the home page's dialog and on the case study
 * page. The dialog's link to the page starts a `case-study` view transition, and globals.css names the
 * part only during that type, so it morphs from one place to the other and other transitions leave it alone.
 */
export function caseMorph(slug: CaseStudySlug, part: "title" | "artifact") {
  const style: CSSProperties & { "--case-morph": string } = { "--case-morph": `case-${part}-${slug}` };
  return { "data-case-morph": part, style };
}
