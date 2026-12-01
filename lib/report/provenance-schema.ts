import { z } from "zod";

export const provenanceSchema = z.object({
  source: z.enum(["coingecko", "helius"]),
  endpoint: z.string().min(1),
  method: z.string().optional(),
  window: z.string().optional(),
});
export type Provenance = z.infer<typeof provenanceSchema>;
