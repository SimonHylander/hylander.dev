import { DiagramNode, type Comparison } from "./diagram";
import { Message, Sequence } from "./sequence";

function Trade({ shipped }: { shipped: boolean }) {
  const [buyer, platform, seller] = [1, 2, 3] as const;
  return (
    <Sequence
      actors={[
        <DiagramNode key="buyer" icon="buyer">
          Buyer
        </DiagramNode>,
        <DiagramNode key="treddy" icon="shield" accent>
          Treddy
        </DiagramNode>,
        <DiagramNode key="seller" icon="parcel">
          Seller
        </DiagramNode>,
      ]}
    >
      <Message from={seller} to={buyer} label="Payment link" />
      <Message from={buyer} to={platform} label="Payment" accent />
      <div className="relative pt-5 before:absolute before:inset-y-0 before:left-1/2 before:w-1 before:-translate-x-1/2 before:bg-lilac/50">
        <div className="relative mx-auto w-fit rounded-md bg-plum-2">
          <DiagramNode icon="lock" accent>
            Funds held
          </DiagramNode>
        </div>
        {shipped ? (
          <>
            <Message from={seller} to={buyer} label="Ship parcel" />
            <Message from={buyer} to={platform} label="Approve item" />
          </>
        ) : (
          <div className="relative flex h-24 items-center justify-center @sm:h-28">
            <span className="bg-plum-2 px-2 py-1 font-mono text-meta text-muted">No shipment in 7 days</span>
          </div>
        )}
        <Message from={platform} to={shipped ? seller : buyer} label={shipped ? "Payout" : "Refund"} accent />
      </div>
    </Sequence>
  );
}

export const treddy = {
  title: "Who holds the money?",
  initial: 0,
  views: [
    {
      label: "Completed",
      graphic: <Trade shipped />,
      description:
        "The seller shares a payment link. The buyer pays Treddy. The seller ships the parcel. The buyer approves it and Treddy pays the seller.",
      caption:
        "Treddy holds the payment until the buyer approves the item. If the buyer does nothing for 24 hours after pickup, Treddy pays the seller automatically.",
    },
    {
      label: "No shipment",
      graphic: <Trade shipped={false} />,
      description:
        "The seller shares a payment link. The buyer pays Treddy. Seven days pass without a shipment and Treddy refunds the buyer.",
      caption: "The seller has seven days to ship. If the deadline passes, Treddy returns the money to the buyer.",
    },
  ],
} satisfies Comparison;
