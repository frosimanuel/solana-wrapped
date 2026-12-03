// Pure helpers for frame-check. No I/O, no Chrome: everything here is unit tested
// (tests/scripts/frame-check.test.ts). Node built-ins only.
import { inflateSync } from "node:zlib";

/** Frame file name: sequence first so a directory listing sorts in capture order, then the signed ms offset. */
export function frameName(seq, offsetMs, ext = "png") {
  const sign = offsetMs < 0 ? "-" : "+";
  const abs = String(Math.abs(Math.round(offsetMs))).padStart(5, "0");
  return `f${String(seq).padStart(3, "0")}_t${sign}${abs}ms.${ext}`;
}

/** Screencast metadata timestamps are epoch seconds; the offset is ms from the action instant (epoch seconds). */
export function offsetMs(frameTimestampSec, actionTimestampSec) {
  return Math.round((frameTimestampSec - actionTimestampSec) * 1000 * 10) / 10;
}

function percentile(sorted, p) {
  if (sorted.length === 0) return null;
  const rank = (sorted.length - 1) * p;
  const lo = Math.floor(rank);
  const hi = Math.ceil(rank);
  const frac = rank - lo;
  return sorted[lo] + (sorted[hi] - sorted[lo]) * frac;
}

export function intervalsMs(timesMs) {
  const out = [];
  for (let i = 1; i < timesMs.length; i++) out.push(timesMs[i] - timesMs[i - 1]);
  return out;
}

/**
 * Frame-rate honesty. A run is usable for a +-80 ms check only when the median gap between frames is at most
 * `maxMedianMs` (default 50) and there are enough frames to say anything.
 */
export function frameRateVerdict(intervals, opts = {}) {
  const maxMedianMs = opts.maxMedianMs ?? 50;
  const minIntervals = opts.minIntervals ?? 3;
  const sorted = [...intervals].sort((a, b) => a - b);
  const n = sorted.length;
  const medianMs = percentile(sorted, 0.5);
  const p90Ms = percentile(sorted, 0.9);
  const maxMs = n === 0 ? null : sorted[n - 1];
  let usable = true;
  let reason = `median ${medianMs === null ? "n/a" : medianMs.toFixed(1)} ms <= ${maxMedianMs} ms`;
  if (n < minIntervals) {
    usable = false;
    reason = `only ${n} frame intervals in the active span (need ${minIntervals})`;
  } else if (medianMs > maxMedianMs) {
    usable = false;
    reason = `median interval ${medianMs.toFixed(1)} ms is above ${maxMedianMs} ms: not usable for a +-80 ms check`;
  }
  return { intervals: n, medianMs, p90Ms, maxMs, usable, reason };
}

/**
 * Fraction of pixels in `rect` whose largest channel difference exceeds `pixelDelta`.
 * Images are { width, height, channels, data } as returned by decodePng. `rect` is clamped to the image.
 */
export function diffFraction(a, b, rect, pixelDelta = 24) {
  const x0 = Math.max(0, Math.floor(rect.x));
  const y0 = Math.max(0, Math.floor(rect.y));
  const x1 = Math.min(a.width, b.width, Math.ceil(rect.x + rect.width));
  const y1 = Math.min(a.height, b.height, Math.ceil(rect.y + rect.height));
  if (x1 <= x0 || y1 <= y0) return 0;
  let changed = 0;
  const ch = Math.min(a.channels, b.channels, 3);
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const ia = (y * a.width + x) * a.channels;
      const ib = (y * b.width + x) * b.channels;
      let m = 0;
      for (let c = 0; c < ch; c++) {
        const d = Math.abs(a.data[ia + c] - b.data[ib + c]);
        if (d > m) m = d;
      }
      if (m > pixelDelta) changed++;
    }
  }
  return changed / ((x1 - x0) * (y1 - y0));
}

/**
 * Motion start: the first frame at or after the action whose diff against the pre-action frame is above `threshold`.
 * `series` = [{ offsetMs, diff }] in time order, diff measured against the baseline.
 * `minOffsetMs` > 0 ignores earlier frames (used with a region baseline taken later than the action, such as a count
 * that starts after the screen has arrived). The comparison is strict past that frame: offsets equal to it are the baseline.
 */
export function motionStart(series, threshold, minOffsetMs = 0) {
  for (const p of series) {
    if ((minOffsetMs > 0 ? p.offsetMs > minOffsetMs : p.offsetMs >= 0) && p.diff > threshold) return p.offsetMs;
  }
  return null;
}

/**
 * Motion end: the first frame after which the region stays stable for `stableMs` until the end of the window.
 * `series` = [{ offsetMs, diff }] in time order, diff measured against the LAST frame of the window, so a slow
 * ease-out tail with sub-threshold steps cannot end early. Frames only arrive when pixels change, so silence after
 * the last frame counts as stable: the stable span runs to `windowEndMs`.
 * Returns { endMs, stable, reason }. `endMs` is null when the region was still changing inside the last `stableMs`.
 */
export function motionEnd(series, threshold, stableMs, windowEndMs) {
  const post = series.filter((p) => p.offsetMs >= 0);
  if (post.length === 0) return { endMs: null, stable: false, reason: "no frames after the action" };
  let k = post.length - 1;
  while (k > 0 && post[k - 1].diff <= threshold) k--;
  // post[k] is the earliest frame from which every later frame matches the final image.
  const lastChangedIdx = k - 1;
  if (lastChangedIdx < 0) {
    return { endMs: null, stable: true, reason: "region never differed from the final image after the action" };
  }
  const endMs = post[k].offsetMs;
  const stableSpan = windowEndMs - endMs;
  if (stableSpan < stableMs) {
    return { endMs: null, stable: false, reason: `still changing ${Math.round(stableSpan)} ms before the window end (need ${stableMs} ms stable)` };
  }
  return { endMs, stable: true, reason: `stable for ${Math.round(stableSpan)} ms to the window end` };
}

/** Minimal PNG decoder: 8-bit, non-interlaced, colour types 0, 2, 4, 6. That is what Chrome's screencast emits. */
export function decodePng(buf) {
  const sig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  for (let i = 0; i < 8; i++) if (buf[i] !== sig[i]) throw new Error("not a PNG");
  let pos = 8;
  let width = 0;
  let height = 0;
  let colorType = 0;
  const idat = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos);
    const type = buf.toString("ascii", pos + 4, pos + 8);
    const data = buf.subarray(pos + 8, pos + 8 + len);
    if (type === "IHDR") {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      const depth = data[8];
      colorType = data[9];
      if (depth !== 8) throw new Error(`unsupported PNG bit depth ${depth}`);
      if (data[12] !== 0) throw new Error("interlaced PNG not supported");
    } else if (type === "IDAT") {
      idat.push(data);
    } else if (type === "IEND") {
      break;
    }
    pos += 12 + len;
  }
  const channelsByType = { 0: 1, 2: 3, 4: 2, 6: 4 };
  const channels = channelsByType[colorType];
  if (!channels) throw new Error(`unsupported PNG colour type ${colorType}`);
  const raw = inflateSync(Buffer.concat(idat));
  const stride = width * channels;
  const out = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    const src = y * (stride + 1) + 1;
    const dst = y * stride;
    for (let i = 0; i < stride; i++) {
      const x = raw[src + i];
      const a = i >= channels ? out[dst + i - channels] : 0;
      const b = y > 0 ? out[dst - stride + i] : 0;
      const c = i >= channels && y > 0 ? out[dst - stride + i - channels] : 0;
      let v;
      if (filter === 0) v = x;
      else if (filter === 1) v = x + a;
      else if (filter === 2) v = x + b;
      else if (filter === 3) v = x + ((a + b) >> 1);
      else if (filter === 4) {
        const p = a + b - c;
        const pa = Math.abs(p - a);
        const pb = Math.abs(p - b);
        const pc = Math.abs(p - c);
        const pred = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
        v = x + pred;
      } else throw new Error(`bad PNG filter ${filter}`);
      out[dst + i] = v & 255;
    }
  }
  return { width, height, channels, data: out };
}

/** Pick at most `max` frames, evenly spread by index, always keeping the first and last. */
export function pickEven(items, max) {
  if (items.length <= max) return [...items];
  const out = [];
  for (let i = 0; i < max; i++) out.push(items[Math.round((i * (items.length - 1)) / (max - 1))]);
  return out;
}

/** Key names the `key` step understands, mapped to CDP key event fields. */
export const KEYS = {
  ArrowRight: { code: "ArrowRight", windowsVirtualKeyCode: 39 },
  ArrowLeft: { code: "ArrowLeft", windowsVirtualKeyCode: 37 },
  ArrowUp: { code: "ArrowUp", windowsVirtualKeyCode: 38 },
  ArrowDown: { code: "ArrowDown", windowsVirtualKeyCode: 40 },
  Enter: { code: "Enter", windowsVirtualKeyCode: 13, text: "\r" },
  Space: { code: "Space", windowsVirtualKeyCode: 32, key: " ", text: " " },
  Escape: { code: "Escape", windowsVirtualKeyCode: 27 },
  Tab: { code: "Tab", windowsVirtualKeyCode: 9 },
};
