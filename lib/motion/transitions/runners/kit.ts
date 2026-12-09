import { createMachine } from "../machine";
import type { RunContext, TransitionHandle } from "../types";

/** What a runner adds on top of the shared clock: the animations it started and how to undo its inline styles. */
export interface RunnerParts {
  /** Script animations the runner started (the exit, a fade). They are paused and cancelled with the clock. */
  readonly animations: readonly Animation[];
  /** Runs once when the run ends or is cancelled: clear every inline style the runner set. */
  readonly cleanup: () => void;
  /** Runs right at T0, before the caller's `onT0`. */
  readonly atT0?: () => void;
}

/** The Backdrop candles are CSS animations outside the layer; the handle still has to pause them (the pause-gap bug). */
function floodAnimations(layer: HTMLElement): Animation[] {
  const root = layer.closest<HTMLElement>('[data-testid="stage-root"]') ?? layer.ownerDocument.body;
  const found: Animation[] = [];
  for (const flood of root.querySelectorAll<HTMLElement>(".sw-flood")) {
    found.push(...flood.getAnimations({ subtree: true }));
  }
  return found;
}

/**
 * One handle over everything that moves. T0 and done are dummy animations on the layer: they go through the same timeline
 * as the exit and the candles, so one `pause()` stops all of them and a hidden tab or a hold cannot let T0 fire early.
 * The machine does the bookkeeping (T0 once, done once, cancel silent); this adapter only feeds it times.
 */
export function startRun(ctx: RunContext, build: (clockLayer: HTMLElement) => RunnerParts): TransitionHandle {
  const { plan, layer } = ctx;
  let parts: RunnerParts = { animations: [], cleanup: () => {} };
  const clocks: Animation[] = [];
  const pausedByUs = new Set<Animation>();
  let cleaned = false;

  function cleanup(): void {
    if (cleaned) return;
    cleaned = true;
    for (const clock of clocks) {
      clock.onfinish = null;
      clock.cancel();
    }
    for (const animation of parts.animations) animation.cancel();
    parts.cleanup();
  }

  const machine = createMachine({
    exitMs: plan.exitMs,
    t0Ms: plan.t0Ms,
    totalMs: plan.totalMs,
    onT0: () => {
      parts.atT0?.();
      ctx.onT0();
    },
    onDone: () => {
      // Cancelling the exit puts the leaving layer back at opacity 1 in place, and the caller removes it in a later
      // render: without this, Chrome paints one frame of the old screen between every two slides (jitter lane).
      ctx.outgoing.style.visibility = "hidden";
      cleanup();
      ctx.onDone();
    },
  });

  ctx.outgoing.style.visibility = "";
  const instant = plan.totalMs <= 0;
  if (!instant) {
    parts = build(layer);
    const marks = plan.t0Ms < plan.totalMs ? [plan.t0Ms, plan.totalMs] : [plan.totalMs];
    for (const ms of marks) {
      const clock = layer.animate([{ opacity: 1 }, { opacity: 1 }], { duration: ms });
      clock.onfinish = (): void => machine.advanceTo(ms);
      clocks.push(clock);
    }
  } else {
    parts = build(layer);
  }

  const handle: TransitionHandle = {
    pause(): void {
      machine.pause();
      const all = [...clocks, ...parts.animations, ...floodAnimations(layer)];
      for (const animation of all) {
        if (animation.playState !== "running") continue;
        pausedByUs.add(animation);
        animation.pause();
      }
    },
    resume(): void {
      machine.resume();
      for (const animation of pausedByUs) {
        if (animation.playState === "paused") animation.play();
      }
      pausedByUs.clear();
    },
    finish(): void {
      machine.finish();
    },
    cancel(): void {
      machine.cancel();
      cleanup();
    },
  };

  machine.start();
  return handle;
}
