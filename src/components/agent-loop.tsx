import { renderAvatarSvg } from "open-bot-avatar";
import { bots, steps } from "@/content/ai-workflow";
import { tools } from "@/content/tools";
import { definition, eyeColor, looks } from "./agent-avatar";
import { AgentLoopClient } from "./agent-loop-client";

const t3Mark = tools.find(({ name }) => name === "T3 Code");

const avatars = new Map(
  bots.map((bot) => {
    const shape = definition(bot);
    const options = { color: bot.color, eyeColor, depth: 0, reducedMotion: true };
    const status = steps.at(-1)!.snapshot.bots[bot.id].status;
    return [
      bot.id,
      {
        still: renderAvatarSvg(shape, { ...options, ...looks[status], size: 40 }),
        badge: renderAvatarSvg(shape, { ...options, ...looks.done, size: 16 }),
      },
    ];
  }),
);

export function AgentLoop() {
  return <AgentLoopClient avatars={avatars} t3Mark={t3Mark} />;
}
