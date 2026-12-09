// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { installFakeWaapi, type FakeWaapi } from "../../../../helpers/fake-waapi";
import { SHARED } from "@/lib/motion/beats";
import { cutPlan, fadePlan, floodPlan } from "@/lib/motion/transitions/plan";
import { runTransition } from "@/lib/motion/transitions/run";

// Clauses: S3 section 4 (one pause handle owns the exit animation, the dummy clocks and the Backdrop candles, so a hold
// stops T0 too: the pause-gap bug), 2.3 (T0 at 930 ms for the flood, once), 2.8 (a tap finishes: T0 then done).
let fake: FakeWaapi;
let stage: HTMLElement;
let layer: HTMLElement;
let outgoing: HTMLElement;
let incoming: HTMLElement;

function build(withCandles: boolean): void {
  document.body.innerHTML = "";
  stage = document.createElement("div");
  stage.setAttribute("data-testid", "stage-root");
  layer = document.createElement("div");
  outgoing = document.createElement("div");
  incoming = document.createElement("div");
  stage.append(layer, outgoing, incoming);
  if (withCandles) {
    const flood = document.createElement("div");
    flood.className = "sw-flood";
    for (let i = 0; i < 14; i += 1) {
      const candle = document.createElement("div");
      flood.append(candle);
      fake.addCssAnimation(candle, 650, { delayMs: i * 20 });
    }
    stage.append(flood);
  }
  document.body.append(stage);
}

beforeEach(() => {
  fake = installFakeWaapi();
});
afterEach(() => {
  fake.uninstall();
});

function start(plan = floodPlan("fwd", "test")): { onT0: ReturnType<typeof vi.fn>; onDone: ReturnType<typeof vi.fn>; handle: ReturnType<typeof runTransition> } {
  const onT0 = vi.fn();
  const onDone = vi.fn();
  const handle = runTransition({ plan, layer, outgoing, incoming, onT0, onDone });
  return { onT0, onDone, handle };
}

describe("flood runner", () => {
  it("fires T0 once at 930 ms, not before, then done", () => {
    build(true);
    const { onT0, onDone } = start();
    expect(incoming.style.opacity).toBe("0");
    fake.advance(929);
    expect(onT0).not.toHaveBeenCalled();
    fake.advance(1);
    expect(onT0).toHaveBeenCalledTimes(1);
    expect(onDone).toHaveBeenCalledTimes(1);
    fake.advance(2000);
    expect(onT0).toHaveBeenCalledTimes(1);
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(incoming.style.opacity).toBe("");
  });

  it("a hold pauses the exit, the clock and the candles together: T0 does not fire while paused", () => {
    build(true);
    const { onT0, handle } = start();
    fake.advance(400);
    handle.pause();
    expect(fake.live().filter((a) => a.playState === "running")).toHaveLength(0);
    fake.advance(60_000);
    expect(onT0).not.toHaveBeenCalled();
    handle.resume();
    fake.advance(529);
    expect(onT0).not.toHaveBeenCalled();
    fake.advance(1);
    expect(onT0).toHaveBeenCalledTimes(1);
  });

  it("finish runs T0 then done at once, and only once", () => {
    build(true);
    const order: string[] = [];
    const handle = runTransition({
      plan: floodPlan("fwd", "test"),
      layer,
      outgoing,
      incoming,
      onT0: () => order.push("t0"),
      onDone: () => order.push("done"),
    });
    fake.advance(100);
    handle.finish();
    handle.finish();
    fake.advance(2000);
    expect(order).toEqual(["t0", "done"]);
    expect(incoming.style.opacity).toBe("");
    expect(fake.live().filter((a) => a.source === "script")).toHaveLength(0);
  });

  it("cancel fires nothing and clears what it set", () => {
    build(true);
    const { onT0, onDone, handle } = start();
    fake.advance(300);
    handle.cancel();
    fake.advance(2000);
    expect(onT0).not.toHaveBeenCalled();
    expect(onDone).not.toHaveBeenCalled();
    expect(incoming.style.opacity).toBe("");
    expect(outgoing.style.willChange).toBe("");
  });

  it("exits up 16 px on fwd over the plan's exit share, then holds hidden; opacity and transform only", () => {
    build(true);
    start(floodPlan("fwd", "test"));
    const exit = fake.animateCalls.find((call) => call.target === outgoing);
    const frames = (exit?.keyframes ?? []) as Keyframe[];
    expect(exit?.options.duration).toBe(SHARED.floodTotalMs);
    expect(frames[0]).toMatchObject({ opacity: 1, offset: 0 });
    expect(frames[1]).toMatchObject({ opacity: 0, transform: "translateY(-16px)" });
    expect(frames[1]?.offset).toBeCloseTo(SHARED.exitMs / SHARED.floodTotalMs, 5);
    expect(frames[2]).toMatchObject({ opacity: 0, offset: 1 });
    for (const frame of frames) {
      expect(Object.keys(frame).filter((k) => !["offset", "easing", "opacity", "transform"].includes(k))).toEqual([]);
    }
  });

  it("back exits down (D-042)", () => {
    build(true);
    start(floodPlan("back", "test"));
    const exit = fake.animateCalls.find((call) => call.target === outgoing);
    expect((exit?.keyframes ?? [])[1]).toMatchObject({ transform: "translateY(16px)" });
  });
});

describe("cut runner", () => {
  it("instant cut flips T0 and done synchronously with no animation", () => {
    build(false);
    const { onT0, onDone } = start(cutPlan("fwd", "reduced"));
    expect(onT0).toHaveBeenCalledTimes(1);
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(fake.animateCalls).toHaveLength(0);
  });

  it("the beat cut waits 100 ms", () => {
    build(false);
    const { onT0, onDone } = start(cutPlan("fwd", "beat", 80));
    fake.advance(99);
    expect(onT0).not.toHaveBeenCalled();
    fake.advance(1);
    expect(onT0).toHaveBeenCalledTimes(1);
    expect(onDone).toHaveBeenCalledTimes(1);
  });
});

describe("fade runner", () => {
  it("crossfades over 150 ms and flips T0 at the end", () => {
    build(false);
    const { onT0, onDone } = start(fadePlan("fwd", "test"));
    fake.advance(149);
    expect(onT0).not.toHaveBeenCalled();
    fake.advance(1);
    expect(onT0).toHaveBeenCalledTimes(1);
    expect(onDone).toHaveBeenCalledTimes(1);
  });
});

// Jitter lane (2026-12-09): done cancelled the exit animation (opacity 0, translateY 16) before React removed the leaving
// layer, and the removal is a scheduled render, so Chrome painted one frame of the old screen at full opacity in its
// original place between every two slides. Done must leave the leaving layer hidden until it is unmounted.
describe("the leaving layer after done", () => {
  const plans = [
    ["flood", (): ReturnType<typeof floodPlan> => floodPlan("fwd", "test")],
    ["fade", (): ReturnType<typeof fadePlan> => fadePlan("fwd", "test")],
    ["beat cut", (): ReturnType<typeof cutPlan> => cutPlan("fwd", "beat", 80)],
  ] as const;

  for (const [name, plan] of plans) {
    it(`${name}: stays hidden once the run ends on its own`, () => {
      build(name === "flood");
      const { onDone } = start(plan());
      expect(outgoing.style.visibility).toBe("");
      fake.advance(5000);
      expect(onDone).toHaveBeenCalledTimes(1);
      expect(outgoing.style.visibility).toBe("hidden");
    });

    it(`${name}: stays hidden when a tap finishes the run`, () => {
      build(name === "flood");
      const { handle } = start(plan());
      fake.advance(20);
      handle.finish();
      expect(outgoing.style.visibility).toBe("hidden");
    });
  }

  it("a new run on the same node shows it again", () => {
    build(true);
    start();
    fake.advance(5000);
    expect(outgoing.style.visibility).toBe("hidden");
    start();
    expect(outgoing.style.visibility).toBe("");
  });

  it("cancel (unmount) does not touch the leaving layer's visibility", () => {
    build(true);
    const { handle } = start();
    fake.advance(100);
    handle.cancel();
    expect(outgoing.style.visibility).toBe("");
  });
});
