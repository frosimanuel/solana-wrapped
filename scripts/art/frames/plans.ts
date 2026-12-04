/**
 * Frame plans for the Codex image path (D-068 point 1). One plan per motion object from
 * docs/design/motion-objects.md: a frame count and one prompt per frame, built from STYLE + the pose text + COIN
 * (every coin) + AVOID. Timings come from section 1 of that doc: A enters 0 to 0.9 s, the transform starts at 1.4 s,
 * peaks at 2.0 s, settles at 3.4 s, then holds to 6.0 s. Pure: no I/O, no model call.
 */
import { createHash } from "node:crypto";

export const STYLE =
  "A single glossy three-dimensional object, centred, filling about 55 percent of the frame width, in a liquid-chrome heat-map iridescent finish: hot coral, pink, magenta, violet and electric blue bands with amber highlights on the edges. Soft studio reflections. Flat near-black background, color #0D0A0E, with no floor, no horizon and no gradient. Vertical 9:16 frame. Camera at eye level, three-quarter view, 35 mm lens, very slow push-in. Fine film grain.";

export const AVOID =
  "No green, no teal, no lime. No text, no letters, no numbers, no logos, no brands, no watermarks, no people, no hands, no faces.";

export const COIN =
  "a plain round coin with a raised rim and a simple embossed ring in the centre, no symbol, no letters, no real currency or token mark";

const CONTINUITY =
  "This is one still from a single continuous shot of the same object. Keep the exact material, colors, lighting, camera angle, framing and scale of the attached previous frame; change only what the motion below requires, and change it by a small step. Do not redraw the object from scratch.";

export const CLIP_SECONDS = 6;
/** Where the transform sits on the clip clock (motion-objects.md section 1). */
export const TIMING = { enterEnd: 0.9, transformStart: 1.4, peak: 2.0, settled: 3.4, end: CLIP_SECONDS } as const;

/** Four poses per object: A (sealed, small), the transform's start, its peak, and the settled B. */
export interface ObjectSpec {
  readonly id: string;
  readonly screen: string;
  readonly frames: number;
  readonly usesCoin: boolean;
  readonly a: string;
  readonly start: string;
  readonly peak: string;
  readonly b: string;
}

const capsule = "a sealed round capsule split along a seam";
function persona(id: string, object: string): ObjectSpec {
  return {
    id: `persona-${id}`,
    screen: "persona",
    frames: 8,
    usesCoin: id === "got-away" || id === "grinder",
    a: capsule,
    start: `the seam of the capsule opens a little, its halves begin to part`,
    peak: `the capsule halves fall away and ${object} rises out of it`,
    b: `${object}, turning slowly, settled in the centre`,
  };
}

export const OBJECTS: readonly ObjectSpec[] = [
  {
    id: "intro",
    screen: "intro",
    frames: 12,
    usesCoin: true,
    a: "a closed gift box with a wide ribbon band and a bow, small, low in the frame",
    start: "the gift box has grown larger and its lid begins to lift",
    peak: "the lid is lifted and tilted away, and COIN rises out of the box",
    b: "COIN hovers and turns slowly above the open box, which sinks out of frame",
  },
  {
    id: "quiz", screen: "quiz", frames: 8, usesCoin: true,
    a: "COIN lies small, low in the frame",
    start: "COIN spins fast on its edge in the air",
    peak: "COIN slows and drops toward a short round pedestal; a single bright glint crosses its rim",
    b: "COIN settled face up on the short round pedestal",
  },
  {
    id: "totals", screen: "totals", frames: 8, usesCoin: true,
    a: "a slim glossy slot in a rounded block, COIN above it",
    start: "COIN drops into the slot",
    peak: "a long blank curling ribbon of foil with evenly spaced round perforations feeds out downward",
    b: "the blank ribbon settled in a gentle S below the block",
  },
  {
    id: "day1", screen: "day1", frames: 8, usesCoin: false,
    a: "one upright glossy domino",
    start: "the domino tips forward and strikes the next",
    peak: "a row of identical dominoes falls one after another toward the distance",
    b: "the long row of dominoes fallen, the last one tilted mid-fall",
  },
  {
    id: "busiest", screen: "busiest", frames: 8, usesCoin: true,
    a: "COIN lies small, low in the frame",
    start: "COIN breaks into a flat scatter of many coins",
    peak: "from the scatter one tall straight stack of coins grows upward, quickly",
    b: "the tall stack of coins wobbles once at the top and stands settled",
  },
  {
    id: "rhythm", screen: "rhythm", frames: 8, usesCoin: false,
    a: "a gently curved strand of round glass beads on a thin cord, all dull and dark",
    start: "the first beads on the left light up in the heat-map colors",
    peak: "beads light up one after another from left to right, with a few dark gaps between the lit ones",
    b: "the strand rests with most beads lit and a few dark gaps",
  },
  {
    id: "top5", screen: "top5", frames: 8, usesCoin: true,
    a: "five round plinths side by side, flush with the floor",
    start: "the plinths begin to rise to different heights",
    peak: "the five plinths stand at five clearly different heights and COIN drops onto the tallest",
    b: "COIN settled on the tallest plinth, crowning it",
  },
  {
    id: "held", screen: "held", frames: 8, usesCoin: true,
    a: "a tall glass-like jar of iridescent chrome with a loose lid, COIN above it",
    start: "COIN slides into the jar",
    peak: "COIN settles on a small pile of coins and the lid lowers",
    b: "the lid sealed with a soft glow",
  },
  {
    id: "ticker", screen: "ticker", frames: 8, usesCoin: false,
    a: "a small spool of blank ribbon tape on a stand",
    start: "the tape begins to unroll",
    peak: "the tape flows in a lazy loop in front of the spool",
    b: "the glossy perforated blank tape settled in a loose loop",
  },
  {
    id: "fees", screen: "fees", frames: 8, usesCoin: true,
    a: "a plump drawstring pouch full of coins",
    start: "a tiny hole opens in the side of the pouch",
    peak: "three small copies of COIN slip out one after another and fall",
    b: "the pouch settled, slightly lighter, with the last coin leaving the frame",
  },
  ...(["up", "down", "flat"] as const).map(
    (sign): ObjectSpec => ({
      id: `solyear-${sign}`, screen: "solyear", frames: 8, usesCoin: false,
      a: "a wide glossy ribbon track winds across the frame with a few gentle hills; one round ball sits at its left end",
      start: "the ball starts rolling along the track",
      peak: "the ball rolls along the track over the hills",
      b:
        sign === "up"
          ? "the ball stopped at the right end, high on a crest"
          : sign === "down"
            ? "the ball stopped at the right end, low in a dip"
            : "the ball stopped at the right end, level with where it began",
    }),
  ),
  {
    id: "solmoments", screen: "solmoments", frames: 8, usesCoin: false,
    a: "a faceted gem",
    start: "the gem splits cleanly into three shards",
    peak: "the shards drift apart",
    b: "three shards settled: one floating high, one resting low, one with a hairline crack",
  },
  {
    id: "trades", screen: "trades", frames: 8, usesCoin: false,
    a: "a heavy round medal on a short ribbon, front face bright and polished",
    start: "the medal begins to flip over in the air",
    peak: "the medal is edge-on, mid flip",
    b: "the medal's back, darker, with a thin crack running across its rim",
  },
  {
    id: "longhold", screen: "longhold", frames: 8, usesCoin: true,
    a: "COIN above a rounded block of glowing amber resin",
    start: "COIN falls into the amber and sinks slowly",
    peak: "the surface stills with COIN sinking toward the middle",
    b: "COIN hangs suspended in the middle of the amber, tiny bubbles around it",
  },
  {
    id: "graveyard", screen: "graveyard", frames: 8, usesCoin: true,
    a: "COIN, shiny, standing in the frame",
    start: "COIN slowly loses its shine and turns dull violet",
    peak: "COIN stiffens into a rounded tombstone slab with a thin crack across it",
    b: "the cracked tombstone slab, a little fine dust drifting down",
  },
  {
    id: "doa", screen: "doa", frames: 8, usesCoin: true,
    a: "a large glossy bubble with COIN floating inside it",
    start: "the bubble trembles",
    peak: "the bubble pops into fine droplets",
    b: "the droplets fade and COIN falls out of frame",
  },
  {
    id: "survivors", screen: "survivors", frames: 8, usesCoin: true,
    a: "a scatter of small copies of COIN lying flat",
    start: "one coin after another stands on its edge",
    peak: "the coins spin upright, steady",
    b: "all coins upright and spinning, none falling",
  },
  {
    id: "what-if-missed", screen: "what-if", frames: 8, usesCoin: true,
    a: "two plinths side by side, a small COIN on each, matching",
    start: "the coin on the second plinth begins to grow",
    peak: "it grows steadily to several times its size",
    b: "the giant COIN towers over the first, which has not moved",
  },
  {
    id: "percentile", screen: "percentile", frames: 8, usesCoin: false,
    a: "a dense flat field of identical small glossy spheres",
    start: "one sphere separates and lifts",
    peak: "it rises above the rest",
    b: "it settles at a clear height with a soft pulse",
  },
  persona("got-away", "COIN on a balloon string drifting up and away"),
  persona("sniper", "a dart in the exact centre of a round target"),
  persona("escape-artist", "an open padlock with its chain falling away"),
  persona("gravedigger", "a spade standing in a small mound, a coin-shaped stone beside it"),
  persona("grinder", "two meshing gears with COIN as the hub"),
  persona("token-tourist", "a small suitcase covered in plain round stickers"),
  persona("quiet-one", "a smooth pebble with one calm ripple ring around it"),
  {
    id: "card", screen: "card", frames: 8, usesCoin: false,
    a: "a blank rectangular foil card with rounded corners lying flat and dark",
    start: "the card tilts up toward the camera",
    peak: "one bright band of light sweeps across its holographic surface",
    b: "the card upright, calm, with a soft sheen",
  },
];

export interface FramePlan {
  readonly index: number;
  readonly file: string;
  /** Seconds on the clip clock. */
  readonly t: number;
  readonly prompt: string;
  readonly promptHash: string;
}

export interface ObjectPlan {
  readonly id: string;
  readonly screen: string;
  readonly frameCount: number;
  readonly seconds: number;
  readonly frames: readonly FramePlan[];
  /** Hash over every frame prompt, in order: the manifest's prompt hash for this object. */
  readonly promptHash: string;
}

export function hashText(text: string): string {
  return createHash("sha256").update(text).digest("hex").slice(0, 16);
}

export function frameFile(index: number): string {
  return `frame-${String(index + 1).padStart(2, "0")}.png`;
}

/** Which two poses a time sits between, and how far along (0 to 1). */
function segment(spec: ObjectSpec, t: number): { from: string; to: string; progress: number; exact: string | null } {
  const stops: readonly { at: number; text: string }[] = [
    { at: 0, text: spec.a },
    { at: TIMING.transformStart, text: spec.start },
    { at: TIMING.peak, text: spec.peak },
    { at: TIMING.settled, text: spec.b },
    { at: TIMING.end, text: spec.b },
  ];
  for (let i = 0; i < stops.length - 1; i += 1) {
    const lo = stops[i];
    const hi = stops[i + 1];
    if (lo === undefined || hi === undefined) continue;
    if (t >= lo.at && t <= hi.at) {
      const span = hi.at - lo.at;
      const progress = span === 0 ? 0 : (t - lo.at) / span;
      if (progress < 0.05) return { from: lo.text, to: hi.text, progress: 0, exact: lo.text };
      if (progress > 0.95) return { from: lo.text, to: hi.text, progress: 1, exact: hi.text };
      return { from: lo.text, to: hi.text, progress, exact: null };
    }
  }
  return { from: spec.b, to: spec.b, progress: 1, exact: spec.b };
}

function withCoin(text: string): string {
  return text.replaceAll("COIN", COIN);
}

export function framePrompt(spec: ObjectSpec, index: number): string {
  const t = spec.frames === 1 ? 0 : Math.round(((index * TIMING.end) / (spec.frames - 1)) * 100) / 100;
  const seg = segment(spec, t);
  const pose =
    seg.exact !== null
      ? `The object right now: ${seg.exact}.`
      : `The object right now is between "${seg.from}" and "${seg.to}", about ${Math.round(seg.progress * 100)} percent of the way from the first to the second.`;
  const parts = [STYLE, `Frame ${index + 1} of ${spec.frames}, at ${t.toFixed(1)} seconds of a ${TIMING.end} second shot.`, pose];
  if (index > 0) parts.push(CONTINUITY);
  parts.push(AVOID);
  return withCoin(parts.join(" "));
}

export function buildPlan(spec: ObjectSpec): ObjectPlan {
  const frames: FramePlan[] = [];
  for (let i = 0; i < spec.frames; i += 1) {
    const prompt = framePrompt(spec, i);
    const t = spec.frames === 1 ? 0 : Math.round(((i * TIMING.end) / (spec.frames - 1)) * 100) / 100;
    frames.push({ index: i, file: frameFile(i), t, prompt, promptHash: hashText(prompt) });
  }
  return {
    id: spec.id,
    screen: spec.screen,
    frameCount: spec.frames,
    seconds: CLIP_SECONDS,
    frames,
    promptHash: hashText(frames.map((f) => f.prompt).join("\n")),
  };
}

export function allPlans(): readonly ObjectPlan[] {
  return OBJECTS.map(buildPlan);
}

export function planFor(id: string): ObjectPlan {
  const spec = OBJECTS.find((o) => o.id === id);
  if (spec === undefined) throw new Error(`unknown object: ${id}`);
  return buildPlan(spec);
}
