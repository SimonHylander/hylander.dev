import type { ComponentType } from "react";
import { caseMorph } from "@/components/case-morph";
import type { CaseStudySlug } from "@/content/work";
import { CanarySplit } from "./canary-split";
import { Diagram, type Comparison } from "./diagram";
import { proposales } from "./proposales";
import { RagPipeline } from "./rag-pipeline";
import { ReviewToggle } from "./review-toggle";
import { treddy } from "./treddy";

/** Where an artifact renders: in the home page's case study dialog, or above the case study prose. */
export type Placement = "home" | "page";

type Artifact =
  | Comparison
  | {
      title: string;
      /** Mono label at the right of the header. */
      hint: string;
      Body: ComponentType;
    };

/** One small interactive piece per case study. A case study without an entry renders none. */
const artifacts: Partial<Record<CaseStudySlug, Artifact>> = {
  proposales,
  "treddy-se": treddy,
  "byggdagboken-migration": { title: "Route-level canary", hint: "/projects", Body: CanarySplit },
  "ai-code-review": { title: "Senior review time", hint: "per change", Body: ReviewToggle },
  uppgraderingspaket: { title: "Price matching", hint: "RAG pipeline", Body: RagPipeline },
};

/**
 * The artifact for `slug` shrunk to card size, without its panel. Laid out at 30rem and zoomed,
 * so it keeps its desktop layout. Inert: it keeps animating but takes no input.
 */
export function WorkArtifactPreview({ slug }: { slug: CaseStudySlug }) {
  const artifact = artifacts[slug];
  if (!artifact) return null;
  if ("views" in artifact) {
    return (
      <div inert className="@container w-[30rem] [zoom:0.33] min-[375px]:[zoom:0.41] sm:[zoom:0.48]">
        {artifact.views[artifact.initial].graphic}
      </div>
    );
  }
  const { Body } = artifact;

  return (
    <div inert className="w-[30rem] [zoom:0.5] sm:[zoom:0.6]">
      <Body />
    </div>
  );
}

export function WorkArtifact({ slug, placement }: { slug: CaseStudySlug; placement: Placement }) {
  const artifact = artifacts[slug];
  if (!artifact) return null;
  const { title } = artifact;
  // In the home page dialog the panel sits under the case study h2. On the case study page it sits beside the prose h2s.
  const Heading = placement === "home" ? "h3" : "h2";

  const heading = <Heading className="text-sm font-medium text-ink">{title}</Heading>;

  return (
    <div
      {...caseMorph(slug, "artifact")}
      className={`rounded-lg p-5 sm:p-6 ${placement === "page" ? "mt-8 bg-plum-2" : "glass-well"}`}
    >
      {"views" in artifact ? (
        <Diagram key={slug} comparison={artifact} heading={heading} />
      ) : (
        <>
          <div className="mb-5 flex items-baseline justify-between gap-3">
            {heading}
            <span className="font-mono text-meta text-muted">{artifact.hint}</span>
          </div>
          <artifact.Body />
        </>
      )}
    </div>
  );
}
