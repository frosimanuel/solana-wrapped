import { z } from "zod";
import { parseWalletAddress } from "@/lib/solana/address";

export const addressSchema = z
  .string()
  .refine((v) => parseWalletAddress(v).ok, { message: "invalid Solana address" });

export const startReportBody = z.object({ address: addressSchema });
export const shareBody = z.object({ reportId: z.string().min(1) });
