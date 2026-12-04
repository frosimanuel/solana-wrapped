"use client";

import { useMemo } from "react";
import { SettleContext, type SettleState } from "./use-settle";

export interface SettleProviderProps {
  readonly settled?: boolean;
  readonly active?: boolean;
  readonly signal?: number;
  readonly paused?: boolean;
  readonly onSettle?: () => void;
  readonly children: React.ReactNode;
}

/** Supplies `useSettled`, `useScreenActive` and `useSettleSignal` to one Screen. The shell owns the values. */
export function SettleProvider({
  settled = false,
  active = true,
  signal = 0,
  paused = false,
  onSettle,
  children,
}: SettleProviderProps): React.JSX.Element {
  const value = useMemo<SettleState>(
    () => ({ settled, active, signal, paused, requestSettle: onSettle ?? (() => {}) }),
    [settled, active, signal, paused, onSettle],
  );
  return <SettleContext.Provider value={value}>{children}</SettleContext.Provider>;
}
