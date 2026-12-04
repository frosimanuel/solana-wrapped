/**
 * The transition's phase machine (S3 section 4). It is time-pure: nothing here reads a clock. In production the WAAPI adapter
 * feeds it absolute times from two dummy animations (so a pause, a finish and a hidden tab all go through the same timeline);
 * in tests it is fed by `advance(dtMs)`. It owns the guarantees: T0 fires once, done fires once, cancel fires nothing.
 */
export type Phase = "idle" | "exiting" | "carrying" | "tail" | "done" | "cancelled";

export interface MachineOptions {
  readonly exitMs: number;
  readonly t0Ms: number;
  readonly totalMs: number;
  readonly onT0: () => void;
  readonly onDone: () => void;
}

export interface Machine {
  start(): void;
  /** Move forward by `dtMs`. Ignored while paused or not running. */
  advance(dtMs: number): void;
  /** Move to an absolute time, never backwards. The WAAPI adapter calls this from its dummy animations. */
  advanceTo(ms: number): void;
  pause(): void;
  resume(): void;
  /** Jump to the end: T0 if it has not fired, then done. Works while paused. */
  finish(): void;
  /** Stop. Fires nothing. */
  cancel(): void;
  phase(): Phase;
  elapsed(): number;
  paused(): boolean;
}

export function createMachine(options: MachineOptions): Machine {
  const { exitMs, t0Ms, totalMs, onT0, onDone } = options;
  let started = false;
  let elapsedMs = 0;
  let isPaused = false;
  let t0Fired = false;
  let ended = false;
  let stopped = false;

  function running(): boolean {
    return started && !ended && !stopped;
  }

  function fireT0(): void {
    if (t0Fired) return;
    t0Fired = true;
    onT0();
  }

  function end(): void {
    if (ended || stopped) return;
    fireT0();
    ended = true;
    onDone();
  }

  function advanceTo(ms: number): void {
    if (!running()) return;
    elapsedMs = Math.min(Math.max(ms, elapsedMs), totalMs);
    if (elapsedMs >= t0Ms) fireT0();
    if (elapsedMs >= totalMs) end();
  }

  return {
    start(): void {
      if (started) return;
      started = true;
      advanceTo(0);
    },
    advance(dtMs: number): void {
      if (isPaused) return;
      advanceTo(elapsedMs + dtMs);
    },
    advanceTo,
    pause(): void {
      if (running()) isPaused = true;
    },
    resume(): void {
      isPaused = false;
    },
    finish(): void {
      if (!running()) return;
      elapsedMs = totalMs;
      end();
    },
    cancel(): void {
      if (ended) return;
      stopped = true;
    },
    phase(): Phase {
      if (stopped) return "cancelled";
      if (ended) return "done";
      if (!started) return "idle";
      if (elapsedMs < exitMs) return "exiting";
      if (elapsedMs < t0Ms) return "carrying";
      return "tail";
    },
    elapsed: () => elapsedMs,
    paused: () => isPaused,
  };
}

export interface Slot {
  /** Finishes the machine that is running (its T0 and done fire), then starts this one. */
  start(machine: Machine): void;
  /** The machine still running, or null. */
  current(): Machine | null;
  /** Cancels the running machine silently. */
  cancel(): void;
}

/** One transition at a time: rapid back and forth finishes the first before the second begins (S3 section 2.8). */
export function createSlot(): Slot {
  let active: Machine | null = null;
  function live(): Machine | null {
    if (active === null) return null;
    const phase = active.phase();
    if (phase === "done" || phase === "cancelled") {
      active = null;
      return null;
    }
    return active;
  }
  return {
    start(machine: Machine): void {
      live()?.finish();
      active = machine;
      machine.start();
    },
    current: live,
    cancel(): void {
      live()?.cancel();
      active = null;
    },
  };
}
