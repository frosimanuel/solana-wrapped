import { describe, expect, it, vi } from "vitest";
import { createMachine, createSlot } from "@/lib/motion/transitions/machine";

// Clauses: S3 section 4 (machine): T0 fires once at t0Ms; paused time does not count; finish() fires T0 then done;
// cancel() fires nothing; a second start while one runs finishes the first.
function make(exitMs = 280, t0Ms = 780, totalMs = 930) {
  const calls: string[] = [];
  const onT0 = vi.fn(() => void calls.push("t0"));
  const onDone = vi.fn(() => void calls.push("done"));
  const machine = createMachine({ exitMs, t0Ms, totalMs, onT0, onDone });
  return { machine, onT0, onDone, calls };
}

describe("createMachine phases", () => {
  it("idle, exiting, carrying, tail, done in order", () => {
    const { machine } = make();
    expect(machine.phase()).toBe("idle");
    machine.start();
    expect(machine.phase()).toBe("exiting");
    machine.advance(279);
    expect(machine.phase()).toBe("exiting");
    machine.advance(1);
    expect(machine.phase()).toBe("carrying");
    machine.advance(500);
    expect(machine.phase()).toBe("tail");
    machine.advance(150);
    expect(machine.phase()).toBe("done");
  });

  it("T0 fires once, exactly when elapsed reaches t0Ms", () => {
    const { machine, onT0, onDone } = make();
    machine.start();
    machine.advance(779);
    expect(onT0).not.toHaveBeenCalled();
    machine.advance(1);
    expect(onT0).toHaveBeenCalledTimes(1);
    expect(onDone).not.toHaveBeenCalled();
    machine.advance(5);
    machine.advance(1000);
    expect(onT0).toHaveBeenCalledTimes(1);
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it("when t0Ms equals totalMs, T0 then done fire in that order on the same step", () => {
    const { machine, calls } = make(280, 930, 930);
    machine.start();
    machine.advance(2000);
    expect(calls).toEqual(["t0", "done"]);
    expect(machine.elapsed()).toBe(930);
  });

  it("a zero-length plan (the reduced cut) completes on start", () => {
    const { machine, calls } = make(0, 0, 0);
    machine.start();
    expect(calls).toEqual(["t0", "done"]);
    expect(machine.phase()).toBe("done");
  });

  it("advanceTo moves to an absolute time and never goes back", () => {
    const { machine, onT0 } = make();
    machine.start();
    machine.advanceTo(800);
    expect(onT0).toHaveBeenCalledTimes(1);
    machine.advanceTo(100);
    expect(machine.elapsed()).toBe(800);
  });

  it("advance before start does nothing", () => {
    const { machine, onT0 } = make();
    machine.advance(5000);
    expect(machine.phase()).toBe("idle");
    expect(onT0).not.toHaveBeenCalled();
  });
});

describe("pause", () => {
  it("paused time does not count, resume continues from where it stopped", () => {
    const { machine, onT0 } = make();
    machine.start();
    machine.advance(700);
    machine.pause();
    machine.advance(10_000);
    expect(machine.elapsed()).toBe(700);
    expect(machine.paused()).toBe(true);
    expect(onT0).not.toHaveBeenCalled();
    machine.resume();
    machine.advance(80);
    expect(onT0).toHaveBeenCalledTimes(1);
  });
  it("pause then resume with nothing in between changes nothing", () => {
    const { machine } = make();
    machine.start();
    machine.advance(100);
    machine.pause();
    machine.resume();
    expect(machine.elapsed()).toBe(100);
    expect(machine.paused()).toBe(false);
  });
});

describe("finish and cancel", () => {
  it("finish before T0 fires T0 then done, once each", () => {
    const { machine, calls } = make();
    machine.start();
    machine.advance(100);
    machine.finish();
    machine.finish();
    expect(calls).toEqual(["t0", "done"]);
    expect(machine.phase()).toBe("done");
  });
  it("finish in the tail fires only done", () => {
    const { machine, calls } = make();
    machine.start();
    machine.advance(800);
    expect(calls).toEqual(["t0"]);
    machine.finish();
    expect(calls).toEqual(["t0", "done"]);
  });
  it("finish while paused still completes", () => {
    const { machine, calls } = make();
    machine.start();
    machine.pause();
    machine.finish();
    expect(calls).toEqual(["t0", "done"]);
  });
  it("cancel fires nothing and later time is ignored", () => {
    const { machine, onT0, onDone } = make();
    machine.start();
    machine.advance(500);
    machine.cancel();
    machine.advance(5000);
    machine.finish();
    expect(onT0).not.toHaveBeenCalled();
    expect(onDone).not.toHaveBeenCalled();
    expect(machine.phase()).toBe("cancelled");
  });
  it("cancel after done changes nothing", () => {
    const { machine } = make();
    machine.start();
    machine.advance(5000);
    machine.cancel();
    expect(machine.phase()).toBe("done");
  });
});

describe("createSlot (one transition at a time)", () => {
  it("a second start finishes the first (its T0 and done fire) before the new one begins", () => {
    const slot = createSlot();
    const first = make();
    const second = make();
    slot.start(first.machine);
    first.machine.advance(100);
    slot.start(second.machine);
    expect(first.calls).toEqual(["t0", "done"]);
    expect(second.machine.phase()).toBe("exiting");
    expect(slot.current()).toBe(second.machine);
  });
  it("clears itself when the machine ends, and cancelAll cancels the running one silently", () => {
    const slot = createSlot();
    const one = make();
    slot.start(one.machine);
    one.machine.advance(5000);
    expect(slot.current()).toBeNull();
    const two = make();
    slot.start(two.machine);
    slot.cancel();
    expect(two.calls).toEqual([]);
    expect(slot.current()).toBeNull();
  });
});
