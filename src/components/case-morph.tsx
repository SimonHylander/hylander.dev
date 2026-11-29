import { ViewTransition, type ReactNode } from "react";
import type { CaseStudySlug } from "@/content/work";

/**
 * A part of a case study that appears both in the home page's dialog and on the case study page.
 * Navigating from the dialog to the page morphs the part from one place to the other. Other
 * transitions leave it alone.
 */
export function CaseMorph({
  slug,
  part,
  children,
}: {
  slug: CaseStudySlug;
  part: "title" | "artifact";
  children: ReactNode;
}) {
  return (
    <ViewTransition name={`case-${part}-${slug}`} share="morph" default="none">
      {children}
    </ViewTransition>
  );
}
