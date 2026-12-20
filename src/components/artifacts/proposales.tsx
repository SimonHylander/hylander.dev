import { DiagramNode, FlowLinks, type Comparison } from "./diagram";

const systems = ["A", "B"];

function BusinessRules() {
  return <span className="block text-sm font-medium text-lilac">Business rules</span>;
}

function PortLinks({ side }: { side: "inbound" | "outbound" }) {
  const inbound = side === "inbound";
  const socket = "absolute size-2.5 rounded-[2px] bg-lilac ring-2 ring-plum-2 @sm:size-3";

  return (
    <div aria-hidden className="relative z-10 h-48">
      <svg
        className="size-full text-lilac"
        viewBox="0 0 40 192"
        preserveAspectRatio="none"
        fill="none"
        stroke="currentColor"
      >
        <path
          vectorEffect="non-scaling-stroke"
          d={
            inbound
              ? "M0 32C24 32 12 96 40 96M0 96H40M0 160C24 160 12 96 40 96"
              : "M0 64C23 64 16 32 40 32M0 64C23 64 16 96 40 96M0 160H40"
          }
        />
      </svg>
      {inbound ? (
        <span className={`${socket} top-1/2 right-0 translate-x-1/2 -translate-y-1/2`} />
      ) : (
        <>
          <span className={`${socket} top-1/3 left-0 -translate-1/2`} />
          <span className={`${socket} top-5/6 left-0 -translate-1/2`} />
        </>
      )}
    </div>
  );
}

function HexagonalArchitecture() {
  const panel =
    "relative grid h-48 min-w-0 grid-rows-3 items-center [&>div]:min-w-0 [&>div]:px-1 [&>div]:py-1.5 [&>div]:text-xs @max-[16rem]:[&>div]:px-0 @max-[15rem]:[&>div]:text-[0.6875rem] @xs:[&>div]:text-sm @max-lg:[&_svg]:hidden";
  const heading = "absolute inset-x-0 bottom-full mb-3 font-mono text-xs leading-tight text-lilac @sm:text-meta";

  return (
    <div className="grid grid-cols-[25%_6%_38%_6%_25%] items-center text-center text-xs @max-[17rem]:-mx-3 @xs:text-sm @sm:text-base">
      <div className={panel}>
        <span className={heading}>Inbound ports</span>
        <DiagramNode icon="app">App</DiagramNode>
        <DiagramNode icon="pipeline">AI pipeline</DiagramNode>
        <DiagramNode icon="server">MCP server</DiagramNode>
      </div>
      <PortLinks side="inbound" />
      <div className="relative grid h-72 grid-rows-2">
        <svg
          aria-hidden
          className="absolute inset-0 size-full text-lilac"
          viewBox="0 0 220 288"
          preserveAspectRatio="none"
        >
          <path d="M1 144V62L110 1 219 62V144Z" fill="currentColor" fillOpacity=".06" />
          <path d="M1 144V226L110 287 219 226V144Z" fill="currentColor" fillOpacity=".15" />
          <path
            d="M1 62 110 1 219 62V226L110 287 1 226Z"
            fill="none"
            stroke="currentColor"
            vectorEffect="non-scaling-stroke"
            strokeWidth="1.5"
          />
          <path d="M1 144H94M126 144H219" stroke="currentColor" strokeOpacity=".4" />
        </svg>
        <div className="relative self-end pb-5">
          <div className="font-semibold">Application layer</div>
          <span className="text-lilac @sm:text-sm">Use cases</span>
        </div>
        <svg
          aria-hidden
          viewBox="0 0 16 20"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          className="absolute top-1/2 left-1/2 h-5 w-4 -translate-1/2 text-lilac"
        >
          <path d="M8 1v17m-6-6 6 6 6-6" />
        </svg>
        <div className="relative self-start pt-5">
          <div className="font-semibold">Domain layer</div>
          <span className="text-lilac @sm:text-sm">Business rules</span>
        </div>
      </div>
      <PortLinks side="outbound" />
      <div className={panel}>
        <span className={heading}>Outbound ports</span>
        {systems.map((id) => (
          <DiagramNode key={id} icon="hotel">
            Hotel adapter {id}
          </DiagramNode>
        ))}
        <DiagramNode icon="storage">Persistence</DiagramNode>
      </div>
    </div>
  );
}

function CoupledArchitecture() {
  return (
    <div className="text-center">
      <div className="grid grid-cols-3 gap-1.5 @sm:gap-4">
        <DiagramNode icon="app">
          <span>
            App
            <BusinessRules />
          </span>
        </DiagramNode>
        <DiagramNode icon="pipeline">AI pipeline</DiagramNode>
        <DiagramNode icon="server">MCP server</DiagramNode>
      </div>
      <FlowLinks from={3} to={systems.length} />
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
      graphic: <CoupledArchitecture />,
      description:
        "The platform contains the hotel integrations. Business rules run in the platform, the client application, and its backend.",
      caption:
        "The AI pipeline and MCP server could use the rules in the platform. Other rules ran in the client application and its backend.",
    },
    {
      label: "After",
      graphic: <HexagonalArchitecture />,
      description:
        "On the left, the app, AI pipeline, and MCP server call use cases through inbound ports. The domain layer applies the business rules. On the right, outbound ports connect to hotel adapters and persistence.",
      caption:
        "Clients call use cases through inbound ports. The application uses separate outbound ports for hotel integrations and persistence.",
    },
  ],
} satisfies Comparison;
