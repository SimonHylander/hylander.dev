import { DiagramNode, FlowLinks, type Comparison } from "./diagram";

const systems = ["A", "B"];

function BusinessRules() {
  return <span className="block text-sm font-medium text-lilac">Business rules</span>;
}

function IntegrationArchitecture({ decoupled }: { decoupled: boolean }) {
  return (
    <div className="text-center">
      <div className="grid grid-cols-2 justify-items-center">
        {systems.map((id) => (
          <div key={id} className="flex flex-col items-center">
            <DiagramNode icon="hotel">Hotel system {id}</DiagramNode>
            <span className="h-8 w-px bg-muted" />
            <span className="size-2 -translate-y-2 rotate-45 border-r border-b border-muted" />
          </div>
        ))}
      </div>
      <div key={String(decoupled)} className="motion-safe:[animation:fade-in_250ms_var(--ease)]">
        {decoupled ? (
          <>
            <div className="grid grid-cols-2 justify-items-center">
              {systems.map((id) => (
                <DiagramNode key={id} icon="adapter">
                  Adapter {id}
                </DiagramNode>
              ))}
            </div>
            <FlowLinks from={systems.length} to={1} />
            <div className="relative mx-auto max-w-[25rem] rounded-lg border border-lilac/60 bg-lilac/10 px-2 pt-5 pb-3">
              <span className="absolute top-0 left-1/2 -translate-1/2 rounded-sm bg-lilac px-2 py-0.5 font-mono text-xs font-medium whitespace-nowrap text-plum">
                Shared port
              </span>
              <div className="font-semibold">Domain core</div>
              <BusinessRules />
            </div>
          </>
        ) : (
          <div className="flex min-h-[9.125rem] flex-col justify-center gap-4 rounded-lg border border-dashed border-muted bg-plum/40 @sm:min-h-[9.625rem]">
            <div className="grid grid-cols-2 justify-items-center">
              {systems.map((id) => (
                <DiagramNode key={id} icon="adapter">
                  Integration {id}
                </DiagramNode>
              ))}
            </div>
            <div>
              <div className="font-semibold">Platform</div>
              <BusinessRules />
            </div>
          </div>
        )}
        <FlowLinks from={decoupled ? 1 : systems.length} to={3} />
      </div>
      <div className="grid grid-cols-3 gap-1.5 @sm:gap-4">
        <DiagramNode icon="app">
          <span>
            App
            {!decoupled && <BusinessRules />}
          </span>
        </DiagramNode>
        <DiagramNode icon="pipeline">AI pipeline</DiagramNode>
        <DiagramNode icon="server">MCP server</DiagramNode>
      </div>
    </div>
  );
}

export const proposales = {
  title: "Where the business rules run",
  initial: 1,
  views: [
    {
      label: "Before",
      graphic: <IntegrationArchitecture decoupled={false} />,
      description:
        "The platform contains the hotel integrations. The platform and the app each run part of the business logic.",
      caption:
        "The platform ran some of the business rules. The rest ran in the app, outside the code shared with the AI pipeline and MCP server.",
    },
    {
      label: "After",
      graphic: <IntegrationArchitecture decoupled />,
      description:
        "Each hotel system has an adapter. The app, AI pipeline, and MCP server share the business rules in the domain core.",
      caption:
        "The core runs all the business rules. Each adapter translates between one hotel system and the shared domain model.",
    },
  ],
} satisfies Comparison;
