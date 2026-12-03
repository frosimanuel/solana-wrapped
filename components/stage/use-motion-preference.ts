"use client";

import { useCallback, useEffect, useState } from "react";

export const REDUCE_MOTION_KEY = "sw:reduce-motion";

function readOsReduce(): boolean {
  try {
    return typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return false;
  }
}

function readUserOff(): boolean {
  try {
    return window.localStorage.getItem(REDUCE_MOTION_KEY) === "1";
  } catch {
    return false;
  }
}

export interface MotionPreference {
  /** The device asks for reduced motion. It always wins and cannot be switched back on here. */
  readonly osReduce: boolean;
  /** The viewer turned motion off in the Method drawer. */
  readonly userOff: boolean;
  /** Either one: the shell cuts and every screen mounts settled. */
  readonly reduced: boolean;
  readonly toggle: () => void;
}

export function useMotionPreference(): MotionPreference {
  const [osReduce, setOsReduce] = useState<boolean>(readOsReduce);
  const [userOff, setUserOff] = useState<boolean>(readUserOff);

  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    function onChange(): void {
      setOsReduce(query.matches);
    }
    query.addEventListener?.("change", onChange);
    return () => query.removeEventListener?.("change", onChange);
  }, []);

  const toggle = useCallback((): void => {
    setUserOff((current) => {
      const next = !current;
      try {
        window.localStorage.setItem(REDUCE_MOTION_KEY, next ? "1" : "0");
      } catch {
        // Storage can be blocked; the choice then lasts for this visit only.
      }
      return next;
    });
  }, []);

  return { osReduce, userOff, reduced: osReduce || userOff, toggle };
}
