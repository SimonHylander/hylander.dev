import { caseStudySchema, defineCollection } from "../collection";
import * as aiCodeReview from "./ai-code-review.mdx";
import * as byggdagbokenLocalFirst from "./byggdagboken-local-first.mdx";
import * as byggdagbokenLocalization from "./byggdagboken-localization.mdx";
import * as byggdagbokenMigration from "./byggdagboken-migration.mdx";
import * as docuPartnerIntegrations from "./docu-partner-integrations.mdx";
import * as garbageCollectionDays from "./garbage-collection-days.mdx";
import * as proposales from "./proposales.mdx";
import * as treddySe from "./treddy-se.mdx";
import * as uppgraderingspaket from "./uppgraderingspaket.mdx";

/**
 * Case studies at /work/[slug]. Register each MDX file here; the key is the slug.
 * Registration order is the order on the home page and in the prev/next links.
 */
export const work = defineCollection(caseStudySchema, {
  proposales,
  "treddy-se": treddySe,
  "byggdagboken-migration": byggdagbokenMigration,
  "ai-code-review": aiCodeReview,
  uppgraderingspaket,
  "byggdagboken-local-first": byggdagbokenLocalFirst,
  "byggdagboken-localization": byggdagbokenLocalization,
  "garbage-collection-days": garbageCollectionDays,
  "docu-partner-integrations": docuPartnerIntegrations,
});

export type CaseStudy = (typeof work.entries)[number];

/** Union of registered slugs. Content that points at a case study types its slug with this. */
export type CaseStudySlug = CaseStudy["slug"];
