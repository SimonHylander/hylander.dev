import type { AvatarDefinition } from "open-bot-avatar";
import type { AvatarOptions } from "open-bot-avatar/dom";
import type { Bot, BotStatus } from "@/content/ai-workflow";

export const eyeColor = "#0f0c1d";

export const looks = {
  idle: { state: "idle", mood: "neutral" },
  busy: { state: "working", mood: "neutral" },
  waiting: { state: "waiting", mood: "neutral" },
  done: { state: "idle", mood: "happy" },
} as const satisfies Record<BotStatus, Pick<AvatarOptions, "state" | "mood">>;

export const definition = ({ id, name, body, eyes }: Bot): AvatarDefinition => ({
  version: 1,
  id,
  name,
  body: { path: body },
  eyes,
});
