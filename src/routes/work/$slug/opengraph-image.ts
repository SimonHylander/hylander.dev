import { createFileRoute } from "@tanstack/react-router";
import { pillarLabels } from "@/content/collection";
import { work } from "@/content/work";
import { renderOgImage } from "@/lib/og-image";

export const Route = createFileRoute("/work/$slug/opengraph-image")({
  server: {
    handlers: {
      GET: ({ params }) => {
        const entry = work.find(params.slug);
        if (!entry) return new Response(null, { status: 404 });
        return renderOgImage({ eyebrow: pillarLabels[entry.pillar], title: entry.title, description: entry.summary });
      },
      // Other methods: an empty 404 for an unknown slug, as Next answered, and 405 otherwise.
      ANY: ({ params }) =>
        new Response(null, work.find(params.slug) ? { status: 405, headers: { Allow: "GET, HEAD" } } : { status: 404 }),
    },
  },
});
