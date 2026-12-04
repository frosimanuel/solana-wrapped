"use client";

import { createContext, useContext } from "react";

export interface SettleState {
  /** True once a tap (or a seen screen, or reduced motion) has put the screen at its final frame. */
  readonly settled: boolean;
  /** False while the wipe brings the screen in, true from T0. */
  readonly active: boolean;
  /** Increments each time a tap settles the screen, so a hook can react to the event, not only the state. */
  readonly signal: number;
  /** True while the viewer holds the screen or the tab is hidden. The beat clock stops. */
  readonly paused: boolean;
  /** Asks the shell to jump this screen to its settled frame (the same as a tap). */
  readonly requestSettle: () => void;
}

/** Outside a provider (tests, share page) nothing is settled and the screen is live, so it renders and animates itself. */
export const DEFAULT_SETTLE_STATE: SettleState = {
  settled: false,
  active: true,
  signal: 0,
  paused: false,
  requestSettle: () => {},
};

export const SettleContext = createContext<SettleState>(DEFAULT_SETTLE_STATE);

export function useSettled(): boolean {
  return useContext(SettleContext).settled;
}

export function useSettleSignal(): number {
  return useContext(SettleContext).signal;
}

export function useScreenActive(): boolean {
  return useContext(SettleContext).active;
}

export function useScreenPaused(): boolean {
  return useContext(SettleContext).paused;
}
