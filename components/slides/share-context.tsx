"use client";

import { createContext, useContext } from "react";

/** Resolves the job id the share call needs. Absent in demo mode, where there is no job and nothing to share. */
export type GetJobId = () => Promise<string>;

const ShareContext = createContext<GetJobId | null>(null);

export const ShareProvider = ShareContext.Provider;

export function useGetJobId(): GetJobId | null {
  return useContext(ShareContext);
}
