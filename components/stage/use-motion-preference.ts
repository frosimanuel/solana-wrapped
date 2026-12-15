"use client";

import { useCallback, useSyncExternalStore } from "react";

export const REDUCE_MOTION_KEY = "sw:reduce-motion";

const REDUCE_QUERY = "(prefers-reduced-motion: reduce)";

/**
 * Set only when the browser refuses the write (blocked storage): the choice then lasts for this visit only. Null means
 * storage is the source of truth.
 */
let userOffWithoutStorage: boolean | null = null;
const userOffListeners = new Set<() => void>();

function readOsReduce(): boolean {
  try {
    return typeof window.matchMedia === "function" && window.matchMedia(REDUCE_QUERY).matches;
  } catch {
    return false;
  }
}

function readUserOff(): boolean {
  if (userOffWithoutStorage !== null) return userOffWithoutStorage;
  try {
    return window.localStorage.getItem(REDUCE_MOTION_KEY) === "1";
  } catch {
    return false;
  }
}

/**
 * `?still=1` on the page URL: this page view takes the reduced-motion path, so every screen is final at first paint
 * (for captures). Read from the URL each time, never stored, so it has no effect without the parameter.
 */
function readStill(): boolean {
  try {
    return new URLSearchParams(window.location.search).get("still") === "1";
  } catch {
    return false;
  }
}

/** The URL does not change under a mounted deck without a navigation, which remounts it. */
function subscribeStill(): () => void {
  return () => {};
}

function subscribeOsReduce(onChange: () => void): () => void {
  if (typeof window.matchMedia !== "function") return () => {};
  const query = window.matchMedia(REDUCE_QUERY);
  query.addEventListener?.("change", onChange);
  return () => query.removeEventListener?.("change", onChange);
}

function subscribeUserOff(onChange: () => void): () => void {
  userOffListeners.add(onChange);
  window.addEventListener("storage", onChange);
  return () => {
    userOffListeners.delete(onChange);
    window.removeEventListener("storage", onChange);
  };
}

function writeUserOff(next: boolean): void {
  try {
    window.localStorage.setItem(REDUCE_MOTION_KEY, next ? "1" : "0");
    userOffWithoutStorage = null;
  } catch {
    userOffWithoutStorage = next;
  }
  for (const listener of userOffListeners) listener();
}

/**
 * The server cannot see the device setting or the saved choice, so it renders "motion on". Hydration renders that same
 * value first and then switches, which keeps the server HTML and the first client render identical (React #418 was
 * the Aura's `data-motion` disagreeing when reduced motion was on). A tree that mounts on the client without hydrating,
 * like the deck, reads the real value on its first render.
 */
function serverSnapshot(): boolean {
  return false;
}

export interface MotionPreference {
  /** The device asks for reduced motion. It always wins and cannot be switched back on here. */
  readonly osReduce: boolean;
  /** The viewer turned motion off in the Method drawer. */
  readonly userOff: boolean;
  /** `?still=1` on the URL: this page view only, never saved. */
  readonly still: boolean;
  /** Any of the three: the shell cuts and every screen mounts settled. */
  readonly reduced: boolean;
  readonly toggle: () => void;
}

export function useMotionPreference(): MotionPreference {
  const osReduce = useSyncExternalStore(subscribeOsReduce, readOsReduce, serverSnapshot);
  const userOff = useSyncExternalStore(subscribeUserOff, readUserOff, serverSnapshot);
  const still = useSyncExternalStore(subscribeStill, readStill, serverSnapshot);

  const toggle = useCallback((): void => {
    writeUserOff(!readUserOff());
  }, []);

  return { osReduce, userOff, still, reduced: osReduce || userOff || still, toggle };
}
