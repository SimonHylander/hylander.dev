import type { ReactNode } from "react";

type Message = {
  from: 1 | 2 | 3;
  to: 1 | 2 | 3;
  label: string;
  accent?: boolean;
};

export function Sequence({ actors, children }: { actors: [ReactNode, ReactNode, ReactNode]; children: ReactNode }) {
  return (
    <div>
      <div className="grid grid-cols-[1fr_2fr_1fr] justify-items-center">{actors}</div>
      <div className="relative mx-[12.5%] border-x border-dashed border-muted/50 pt-2 pb-6 before:absolute before:inset-y-0 before:left-1/2 before:border-l before:border-dashed before:border-muted/50">
        {children}
      </div>
    </div>
  );
}

export function Message({ from, to, label, accent }: Message) {
  return (
    <div
      className={`relative flex h-12 items-end justify-center border-b pb-1 text-center text-sm font-medium @sm:h-14 @sm:text-base ${accent ? "text-lilac" : "text-ink"}`}
      style={{ marginLeft: (Math.min(from, to) - 1) * 50 + "%", marginRight: (3 - Math.max(from, to)) * 50 + "%" }}
    >
      <span
        className={`absolute -bottom-[3.5px] size-1.5 rounded-full bg-current ${to > from ? "-left-[3px]" : "-right-[3px]"}`}
      />
      <span
        className={`absolute -bottom-[4.5px] size-2 rotate-45 ${to > from ? "right-px border-t border-r" : "left-px border-b border-l"}`}
      />
      <span className="relative bg-plum-2 px-1">{label}</span>
    </div>
  );
}
