import "server-only";
import { z } from "zod";
import { parseWalletAddress } from "@/lib/solana/address";

export const addressSchema = z
  .string()
  .refine((v) => parseWalletAddress(v).ok, { message: "invalid Solana address" });

export const jobIdSchema = z.uuid();
export const shareIdSchema = z.string().regex(/^[A-Za-z0-9_-]{8,32}$/);

export const startReportBody = z.object({ address: addressSchema });
export const shareBody = z.object({ jobId: jobIdSchema });
