import { DiagramNode, FlowLinks, type Comparison } from "./diagram";

const systems = [
  { id: "A", field: "arrival_date" },
  { id: "B", field: "checkIn" },
];

function BookingFlow({ decoupled }: { decoupled: boolean }) {
  return (
    <div className="text-center">
      <div className="grid grid-cols-2">
        {systems.map(({ id, field }) => (
          <div key={id} className="flex flex-col items-center">
            <DiagramNode icon="hotel">Hotel system {id}</DiagramNode>
            <div className="flex h-16 flex-col items-center text-muted">
              <span className="w-px flex-1 bg-current" />
              <code className="py-1 font-mono text-meta">{field}</code>
              <span className="w-px flex-1 bg-current" />
              <span className="size-2 -translate-y-1 rotate-45 border-r border-b" />
            </div>
          </div>
        ))}
      </div>
      <div key={String(decoupled)} className="motion-safe:[animation:fade-in_250ms_var(--ease)]">
        {decoupled ? (
          <>
            <div className="grid grid-cols-2 justify-items-center">
              {systems.map(({ id }) => (
                <DiagramNode key={id} icon="adapter" accent>
                  Adapter {id}
                </DiagramNode>
              ))}
            </div>
            <FlowLinks from={2} to={1} />
            <div className="relative mx-auto max-w-[25rem] rounded-lg border border-lilac/60 bg-lilac/10 px-2 pt-5 pb-3">
              <span className="absolute top-0 left-1/2 -translate-1/2 rounded-sm bg-lilac px-2 py-0.5 font-mono text-xs font-medium whitespace-nowrap text-plum">
                Booking port
              </span>
              <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
                <span className="font-semibold">Domain core</span>
                <code className="font-mono text-meta text-lilac">arrivalDate</code>
              </div>
            </div>
          </>
        ) : (
          <div className="flex min-h-[9.125rem] flex-col justify-center gap-4 rounded-lg border border-dashed border-muted bg-plum/40 @sm:min-h-[9.625rem]">
            <div className="font-semibold">Platform</div>
            <div className="grid grid-cols-2 divide-x divide-line">
              {systems.map(({ id, field }) => (
                <div key={id} className="flex flex-col gap-1">
                  <span className="text-sm text-muted">If system {id}</span>
                  <code className="font-mono text-meta text-lilac">{field}</code>
                </div>
              ))}
            </div>
          </div>
        )}
        <FlowLinks from={decoupled ? 1 : 2} to={3} />
      </div>
      <div className="grid grid-cols-3 gap-1.5 @sm:gap-4">
        <DiagramNode icon="app">App</DiagramNode>
        <DiagramNode icon="pipeline">AI pipeline</DiagramNode>
        <DiagramNode icon="server">MCP server</DiagramNode>
      </div>
    </div>
  );
}

export const proposales = {
  title: "One arrival date, two hotel systems",
  initial: 1,
  views: [
    {
      label: "Before",
      graphic: <BookingFlow decoupled={false} />,
      description:
        "Two hotel systems send different arrival date fields into the platform. Apps, AI pipelines and MCP servers encounter both formats.",
      caption: (
        <>
          In this example, the platform passes each system’s field names through. Every consumer has to handle both{" "}
          <code>arrival_date</code> and <code>checkIn</code>.
        </>
      ),
    },
    {
      label: "After",
      graphic: <BookingFlow decoupled />,
      description:
        "Adapters map arrival_date and checkIn to arrivalDate. Both implement the same booking port. Apps, AI pipelines and MCP servers use the shared model.",
      caption: (
        <>
          In this example, both adapters translate the arrival date into the field the port expects,{" "}
          <code>arrivalDate</code>. If system A renames its field, only adapter A changes.
        </>
      ),
    },
  ],
} satisfies Comparison;
