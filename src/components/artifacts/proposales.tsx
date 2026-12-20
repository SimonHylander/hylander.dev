import { DiagramNode, FlowLinks, type Comparison } from "./diagram";

const systems = ["A", "B"];

function BusinessRules() {
  return <span className="block text-sm font-medium text-lilac">Business rules</span>;
}

function HexagonalCore() {
  const port =
    "absolute left-1/2 -translate-x-1/2 rounded-sm bg-lilac px-2 py-0.5 font-mono text-xs font-medium whitespace-nowrap text-plum";

  return (
    <div className="relative mx-auto grid h-44 max-w-[18rem] grid-rows-2 text-sm @xs:text-base">
      <svg
        aria-hidden
        className="absolute inset-0 size-full text-lilac"
        viewBox="0 0 288 176"
        preserveAspectRatio="none"
      >
        <path d="M1 88 71 1H217L287 88Z" fill="currentColor" fillOpacity=".06" />
        <path d="M1 88 71 175H217L287 88Z" fill="currentColor" fillOpacity=".15" />
        <path d="M1 88 71 1H217L287 88 217 175H71Z" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <path d="M1 88H130M158 88H287" stroke="currentColor" strokeOpacity=".4" />
        <path d="M144 79v17m-6-6 6 6 6-6" fill="none" stroke="currentColor" strokeWidth="1.5" />
      </svg>
      <span className={`${port} top-0 -translate-y-1/2`}>Inbound ports</span>
      <div className="relative self-center pt-2">
        <div className="font-semibold">Application layer</div>
        <span className="text-sm text-lilac">Use cases</span>
      </div>
      <div className="relative self-center pb-2">
        <div className="font-semibold">Domain layer</div>
        <BusinessRules />
      </div>
      <span className={`${port} bottom-0 translate-y-1/2`}>Hotel system ports</span>
    </div>
  );
}

function IntegrationArchitecture({ decoupled }: { decoupled: boolean }) {
  return (
    <div className="text-center">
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
      <div key={String(decoupled)} className="motion-safe:[animation:fade-in_250ms_var(--ease)]">
        <FlowLinks from={3} to={decoupled ? 1 : systems.length} />
        {decoupled ? (
          <>
            <HexagonalCore />
            <FlowLinks from={1} to={systems.length} />
            <div className="grid grid-cols-2 justify-items-center gap-1.5">
              {systems.map((id) => (
                <DiagramNode key={id} icon="adapter">
                  Adapter {id}
                </DiagramNode>
              ))}
            </div>
          </>
        ) : (
          <div className="flex min-h-[15.5rem] flex-col justify-evenly rounded-lg border border-dashed border-muted bg-plum/40">
            <div>
              <div className="font-semibold">Platform</div>
              <BusinessRules />
            </div>
            <div className="grid grid-cols-2 justify-items-center gap-1.5">
              {systems.map((id) => (
                <DiagramNode key={id} icon="adapter">
                  Integration {id}
                </DiagramNode>
              ))}
            </div>
          </div>
        )}
      </div>
      <div className="grid grid-cols-2 justify-items-center gap-1.5">
        {systems.map((id) => (
          <div key={id} className="flex flex-col items-center">
            <span className="h-4 w-px bg-muted" />
            <span className="-mt-2 mb-0.5 size-2 rotate-45 border-r border-b border-muted" />
            <DiagramNode icon="hotel">Hotel system {id}</DiagramNode>
          </div>
        ))}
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
        "The app, AI pipeline, and MCP server call use cases through inbound ports. Inside the hexagon, the application layer uses the domain layer for business rules. Each hotel system connects through a port and an adapter.",
      caption:
        "Clients call use cases through inbound ports. The domain layer applies the business rules. Each adapter implements a port for a hotel system.",
    },
  ],
} satisfies Comparison;
