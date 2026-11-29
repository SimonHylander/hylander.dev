import { z } from "zod";
import { questionLimits } from "./ask-shared.ts";

export { parseAnswer, type SourceId } from "./ask-shared.ts";

/** Body of POST /api/ask. */
export const askInputSchema = z.object(
  {
    question: z
      .string({ error: "Send a question." })
      .trim()
      .min(questionLimits.min.length, questionLimits.min.message)
      .max(questionLimits.max.length, questionLimits.max.message),
  },
  { error: 'Send a JSON body like {"question": "..."}.' },
);
