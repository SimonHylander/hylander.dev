import { useState, type ReactNode } from "react";

type View = {
  label: string;
  graphic: ReactNode;
  description: string;
  caption: ReactNode;
};

export type Comparison = {
  title: string;
  views: readonly [View, View];
  initial: 0 | 1;
};

export function Diagram({ comparison, heading }: { comparison: Comparison; heading: ReactNode }) {
  const { title, views, initial } = comparison;
  const [view, setView] = useState(views[initial]);

  return (
    <figure className="@container">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        {heading}
        <div data-requires-js role="group" aria-label={title} className="flex rounded-md bg-plum/70 p-1">
          {views.map((option) => (
            <button
              key={option.label}
              type="button"
              aria-pressed={option === view}
              onClick={() => setView(option)}
              className="cursor-pointer rounded-sm px-3 py-1.5 text-sm font-medium text-muted transition-colors hover:text-ink aria-pressed:bg-lilac aria-pressed:text-plum"
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>
      <div role="img" aria-label={view.description} className="mx-auto max-w-[36rem]">
        {view.graphic}
      </div>
      <figcaption
        aria-live="polite"
        aria-atomic="true"
        className="mt-6 border-t border-ink/10 pt-4 text-[0.9375rem] leading-relaxed text-muted [&_code]:font-mono [&_code]:text-meta [&_code]:text-ink"
      >
        {view.caption}
      </figcaption>
    </figure>
  );
}

const paths = {
  storage: "M4 6a8 3 0 1 0 16 0 8 3 0 1 0-16 0v12a8 3 0 0 0 16 0V6M4 12a8 3 0 0 0 16 0",
  buyer: "M3 4h2l2.5 11h11l2-8H6 M10 19a1 1 0 1 1-2 0 1 1 0 1 1 2 0 M19 19a1 1 0 1 1-2 0 1 1 0 1 1 2 0",
  shield: "M12 2 3.5 5.5V11c0 5 4 9 8.5 11 4.5-2 8.5-6 8.5-11V5.5Z M8.5 12l2.5 2.5 5-5",
  parcel: "m12 2 9 5v10l-9 5-9-5V7Z M3 7l9 5 9-5 M12 12v10 M7.5 4.5l9 5",
  lock: "M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3 M12 15v2",
  hotel: "M2 21h20 M5 21V3h14v18 M10 21v-5h4v5 M9 7h1m4 0h1m-6 4h1m4 0h1",
  adapter: "M3 8h17l-4-4 M21 16H4l4 4",
  app: "M3 4h18v16H3z M3 9h18 M6 6.5h.2",
  pipeline: "M2 4h7v6H2z M15 14h7v6h-7z M9 7h7a2 2 0 0 1 2 2v5 M5 10v5a2 2 0 0 0 2 2h8",
  server: "M3 3h18v7H3z M3 14h18v7H3z M6 6.5h1 M6 17.5h1",
};

export function DiagramNode({
  icon,
  children,
  accent = false,
}: {
  icon: keyof typeof paths;
  children: ReactNode;
  accent?: boolean;
}) {
  return (
    <div
      className={`flex items-center justify-center gap-1.5 rounded-md border px-1.5 py-2 text-center text-sm font-medium @sm:gap-2 @sm:px-2 @sm:py-2.5 @sm:text-base ${
        accent ? "border-lilac/60 bg-lilac/10 text-lilac" : "border-ink/20 bg-plum-3 text-ink"
      }`}
    >
      <svg
        aria-hidden
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-5 shrink-0 @max-sm:hidden"
      >
        <path d={paths[icon]} />
      </svg>
      {children}
    </div>
  );
}

export function FlowLinks({ from, to }: { from: number; to: number }) {
  const sources = centers(from);
  const targets = centers(to);
  const shared = from === 1 || to === 1;

  return (
    <svg
      aria-hidden
      viewBox="0 0 600 48"
      preserveAspectRatio="none"
      fill="none"
      stroke="currentColor"
      className={`h-12 w-full ${shared ? "text-lilac" : "text-muted"}`}
    >
      {sources.map((x, i) =>
        targets.map((target, j) => {
          const end = shared ? target : target + (i - (from - 1) / 2) * 24;
          return (
            <g key={`${i}-${j}`}>
              <path
                vectorEffect="non-scaling-stroke"
                strokeDasharray={shared ? undefined : "4 3"}
                d={`M${x} 0 C${x} 28 ${end} 14 ${end} 45`}
              />
              {to > 1 && <path vectorEffect="non-scaling-stroke" d={`M${end - 6} 39l6 7 6-7`} />}
            </g>
          );
        }),
      )}
    </svg>
  );
}

function centers(count: number) {
  return Array.from({ length: count }, (_, i) => ((i + 0.5) * 600) / count);
}
