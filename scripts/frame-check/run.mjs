#!/usr/bin/env node
// frame-check: drive Chrome over CDP, run a scenario, record screencast frames after an action and measure motion
// timings per region. Dev-only. Node 22+ built-ins only. See README.md.
import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { CHROME_DEFAULT, connectPage, launchChrome, sleep } from "./cdp.mjs";
import {
  KEYS, decodePng, diffFraction, frameName, frameRateVerdict, intervalsMs, motionEnd, motionStart, offsetMs, pickEven,
} from "./lib.mjs";

function parseArgs(argv) {
  const o = { port: 9680, rate: 1, chrome: CHROME_DEFAULT, headless: true };
  const rest = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--out") o.out = argv[++i];
    else if (a === "--port") o.port = Number(argv[++i]);
    else if (a === "--rate") o.rate = Number(argv[++i]);
    else if (a === "--chrome") o.chrome = argv[++i];
    else if (a === "--headed") o.headless = false;
    else if (a === "--no-contact-sheet") o.noSheet = true;
    else rest.push(a);
  }
  o.scenario = rest[0];
  return o;
}

const evalJs = async (cdp, expression) => {
  const r = await cdp.send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(`page eval failed: ${r.exceptionDetails.text} ${r.exceptionDetails.exception?.description ?? ""}`);
  return r.result.value;
};

async function rectOf(cdp, selector) {
  return evalJs(cdp, `(() => { const el = document.querySelector(${JSON.stringify(selector)}); if (!el) return null;
    const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; })()`);
}

async function waitFor(cdp, selector, timeoutMs) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeoutMs) {
    const r = await rectOf(cdp, selector);
    if (r && r.width > 0 && r.height > 0) return r;
    await sleep(50);
  }
  throw new Error(`timeout waiting for ${selector}`);
}

async function mouseTap(cdp, x, y) {
  const base = { x, y, button: "left", clickCount: 1 };
  await cdp.send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y });
  await cdp.send("Input.dispatchMouseEvent", { ...base, type: "mousePressed" });
  await cdp.send("Input.dispatchMouseEvent", { ...base, type: "mouseReleased" });
}

async function keyPress(cdp, name) {
  const k = KEYS[name] ?? { code: name, key: name, windowsVirtualKeyCode: name.length === 1 ? name.toUpperCase().charCodeAt(0) : 0 };
  const key = k.key ?? name;
  const common = { key, code: k.code, windowsVirtualKeyCode: k.windowsVirtualKeyCode };
  await cdp.send("Input.dispatchKeyEvent", { type: k.text ? "keyDown" : "rawKeyDown", ...common, text: k.text });
  await cdp.send("Input.dispatchKeyEvent", { type: "keyUp", ...common });
}

const ACTION_KINDS = ["tap", "key", "fill"];

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!args.scenario || !args.out) {
    console.error("usage: node scripts/frame-check/run.mjs <scenario.json> --out <dir> [--port 9680] [--rate 0.25] [--headed]");
    process.exit(2);
  }
  const sc = JSON.parse(readFileSync(resolve(args.scenario), "utf8"));
  const out = resolve(args.out);
  const framesDir = join(out, "frames");
  mkdirSync(framesDir, { recursive: true });
  const vp = { width: 390, height: 844, deviceScaleFactor: 1, mobile: false, ...sc.viewport };
  const rec = { durationMs: 3000, preMs: 300, stableMs: 200, pixelDelta: 24, minChangedFraction: 0.002, ...sc.recording };
  const steps = sc.steps ?? [];
  let actionIdx = steps.findIndex((s) => s.action === true);
  if (actionIdx < 0) {
    for (let i = steps.length - 1; i >= 0; i--) {
      if (ACTION_KINDS.some((k) => k in steps[i])) { actionIdx = i; break; }
    }
  }
  const fromLoad = actionIdx < 0;

  const chrome = await launchChrome({ chromePath: args.chrome, port: args.port, headless: args.headless });
  console.error(`chrome pid ${chrome.pid} on port ${args.port}`);
  const cdp = await connectPage(args.port);
  const frames = [];
  let t0 = null;
  let result;
  try {
    await cdp.send("Page.enable");
    await cdp.send("Runtime.enable");
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width: vp.width, height: vp.height, deviceScaleFactor: vp.deviceScaleFactor, mobile: vp.mobile,
    });
    if (sc.reducedMotion) {
      await cdp.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
    }
    if (args.rate !== 1) {
      await cdp.send("Animation.enable");
      await cdp.send("Animation.setPlaybackRate", { playbackRate: args.rate });
    }
    cdp.on("Page.screencastFrame", (p) => {
      cdp.send("Page.screencastFrameAck", { sessionId: p.sessionId }).catch(() => {});
      frames.push({ ts: p.metadata.timestamp, png: Buffer.from(p.data, "base64") });
    });
    const startShots = () => cdp.send("Page.startScreencast", { format: "png", everyNthFrame: 1 });

    const armListeners = () => evalJs(cdp, `(() => { window.__fc = {}; for (const t of ["click","keydown","input"]) {
      window.addEventListener(t, () => { if (window.__fc[t] === undefined) window.__fc[t] = performance.timeOrigin + performance.now(); }, true); } return true; })()`);

    const runStep = async (s) => {
      if (s.wait) await waitFor(cdp, s.wait, s.timeoutMs ?? 15000);
      else if (s.waitMs !== undefined) await sleep(s.waitMs);
      else if (s.tap) {
        const r = await waitFor(cdp, s.tap, s.timeoutMs ?? 15000);
        const x = s.at ? r.x + r.width * s.at[0] : r.x + r.width / 2;
        const y = s.at ? r.y + r.height * s.at[1] : r.y + r.height / 2;
        await mouseTap(cdp, x, y);
      } else if (s.key) await keyPress(cdp, s.key);
      else if (s.fill) {
        await waitFor(cdp, s.fill, s.timeoutMs ?? 15000);
        await evalJs(cdp, `document.querySelector(${JSON.stringify(s.fill)}).focus()`);
        await cdp.send("Input.insertText", { text: s.text ?? "" });
      } else throw new Error(`unknown step ${JSON.stringify(s)}`);
    };

    let actionKind = "load";
    if (fromLoad) {
      await startShots();
      await sleep(100);
      t0 = Date.now() / 1000;
      await cdp.send("Page.navigate", { url: sc.url });
      for (const s of steps) await runStep(s);
    } else {
      await cdp.send("Page.navigate", { url: sc.url });
      await sleep(sc.loadSettleMs ?? 800);
      for (let i = 0; i < actionIdx; i++) await runStep(steps[i]);
      await sleep(sc.settleMs ?? 500);
      await armListeners();
      await startShots();
      await sleep(rec.preMs);
      const s = steps[actionIdx];
      actionKind = s.tap ? "click" : s.fill ? "input" : "keydown";
      const nodeT0 = Date.now() / 1000;
      await runStep(s);
      const pageT0 = await evalJs(cdp, `window.__fc && window.__fc[${JSON.stringify(actionKind)}]`);
      t0 = typeof pageT0 === "number" ? pageT0 / 1000 : nodeT0;
      result = { t0Source: typeof pageT0 === "number" ? `page ${actionKind} event` : "node clock before dispatch" };
    }
    result ??= { t0Source: "node clock before navigate" };
    await sleep(rec.durationMs);
    await cdp.send("Page.stopScreencast");
    await sleep(100);

    const regionDefs = (sc.regions ?? []).map((r) => ({ name: r.name ?? r.selector, selector: r.selector, padding: r.padding ?? 0, baselineAtMs: r.baselineAtMs }));
    const regionRects = [];
    for (const r of regionDefs) {
      const rect = await rectOf(cdp, r.selector);
      if (rect) {
        const d = vp.deviceScaleFactor;
        regionRects.push({ ...r, rect: { x: (rect.x - r.padding) * d, y: (rect.y - r.padding) * d, width: (rect.width + 2 * r.padding) * d, height: (rect.height + 2 * r.padding) * d } });
      } else regionRects.push({ ...r, rect: null });
    }
    const fullRect = { x: 0, y: 0, width: vp.width * vp.deviceScaleFactor, height: vp.height * vp.deviceScaleFactor };
    regionRects.unshift({ name: "viewport", selector: null, rect: fullRect });

    // Frames sorted by timestamp, offsets from the action.
    frames.sort((a, b) => a.ts - b.ts);
    const timeline = frames.map((f, i) => {
      const off = offsetMs(f.ts, t0);
      const file = frameName(i, off);
      writeFileSync(join(framesDir, file), f.png);
      return { seq: i, offsetMs: off, file: `frames/${file}` };
    });
    const decoded = frames.map((f) => decodePng(f.png));
    const preIdx = timeline.map((t, i) => (t.offsetMs < 0 ? i : -1)).filter((i) => i >= 0);
    let baselineIdx = preIdx.length ? preIdx[preIdx.length - 1] : 0;
    const baselineNote = preIdx.length ? "last frame before the action" : "no frame before the action: the first frame is used as baseline";
    const post = timeline.map((t, i) => i).filter((i) => timeline[i].offsetMs >= 0);
    const windowEndMs = rec.durationMs;
    const scale = args.rate;

    const regionsOut = {};
    for (const r of regionRects) {
      if (!r.rect) { regionsOut[r.name] = { error: `selector not found at the end of the window: ${r.selector}` }; continue; }
      const finalImg = decoded[decoded.length - 1];
      let bIdx = baselineIdx;
      let minOff = 0;
      if (typeof r.baselineAtMs === "number") {
        const upTo = timeline.map((t, i) => (t.offsetMs <= r.baselineAtMs ? i : -1)).filter((i) => i >= 0);
        if (upTo.length) { bIdx = upTo[upTo.length - 1]; minOff = Math.max(timeline[bIdx].offsetMs, 0.001); }
      }
      const vsBase = timeline.map((t, i) => ({ offsetMs: t.offsetMs, diff: diffFraction(decoded[bIdx], decoded[i], r.rect, rec.pixelDelta) }));
      const vsFinal = timeline.map((t, i) => ({ offsetMs: t.offsetMs, diff: diffFraction(finalImg, decoded[i], r.rect, rec.pixelDelta) }));
      const start = motionStart(vsBase, rec.minChangedFraction, minOff);
      const end = motionEnd(vsFinal, rec.minChangedFraction, rec.stableMs, windowEndMs);
      regionsOut[r.name] = {
        selector: r.selector,
        baselineFrame: timeline[bIdx].file,
        rectPx: r.rect,
        motionStartMs: start,
        motionEndMs: end.endMs,
        durationMs: start !== null && end.endMs !== null ? Math.round((end.endMs - start) * 10) / 10 : null,
        animationTimeScale: scale === 1 ? undefined : { note: "CSS/WAAPI time = real ms * rate; rAF-driven motion is not scaled", startMs: start === null ? null : start * scale, endMs: end.endMs === null ? null : end.endMs * scale },
        endVerdict: end.reason,
        series: vsBase.map((p, i) => ({ offsetMs: p.offsetMs, diffVsBaseline: Number(p.diff.toFixed(5)), diffVsFinal: Number(vsFinal[i].diff.toFixed(5)) })),
      };
    }

    // Frame-rate: gaps between consecutive post-action frames while the viewport is actually changing.
    const vpDiffs = post.map((i, n) => ({ i, n, d: n === 0 ? 1 : diffFraction(decoded[post[n - 1]], decoded[i], fullRect, rec.pixelDelta) }));
    const changing = vpDiffs.filter((p) => p.d > 0);
    const lastChanging = changing.length ? changing[changing.length - 1].n : 0;
    const activeTimes = post.slice(0, lastChanging + 1).map((i) => timeline[i].offsetMs);
    const verdict = frameRateVerdict(intervalsMs(activeTimes));

    const timelineDoc = {
      scenario: sc,
      chrome: chrome.version.Browser,
      playbackRate: args.rate,
      t0: { epochSec: t0, source: result.t0Source, action: fromLoad ? "load" : steps[actionIdx] },
      baseline: { frame: timeline[baselineIdx]?.file, note: baselineNote },
      thresholds: { pixelDelta: rec.pixelDelta, minChangedFraction: rec.minChangedFraction, stableMs: rec.stableMs },
      windowMs: rec.durationMs,
      frameCount: timeline.length,
      frameRate: { ...verdict, activeSpanMs: activeTimes.length ? [activeTimes[0], activeTimes[activeTimes.length - 1]] : null, usableFor80msCheck: verdict.usable },
      regions: Object.fromEntries(Object.entries(regionsOut).map(([k, v]) => [k, { ...v, series: undefined }])),
      frames: timeline,
    };
    writeFileSync(join(out, "timeline.json"), JSON.stringify(timelineDoc, null, 2));
    writeFileSync(join(out, "series.json"), JSON.stringify(Object.fromEntries(Object.entries(regionsOut).map(([k, v]) => [k, v.series ?? null])), null, 1));

    if (!args.noSheet) contactSheet(timeline, out);
    summarize(timelineDoc);
  } finally {
    try { cdp.close(); } catch { /* ignore */ }
    chrome.proc.kill("SIGTERM");
    console.error(`chrome pid ${chrome.pid} killed`);
  }
}

function contactSheet(timeline, out) {
  const cols = 6, rows = 5;
  const pickedAll = pickEven(timeline, cols * rows);
  const probe = spawnSync("ffmpeg", ["-version"], { stdio: "ignore" });
  if (probe.error || probe.status !== 0) { console.error("ffmpeg not available: no contact sheet"); return; }
  const list = pickedAll.map((t) => `file '${join(out, t.file)}'\nduration 1`).join("\n") + `\nfile '${join(out, pickedAll[pickedAll.length - 1].file)}'\n`;
  writeFileSync(join(out, "contact-sheet.list"), list);
  const labels = pickedAll.map((t, i) => `r${Math.floor(i / cols) + 1} c${(i % cols) + 1}  ${t.file.replace("frames/", "")}`).join("\n");
  writeFileSync(join(out, "contact-sheet.txt"), `${labels}\n`);
  const r = spawnSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", join(out, "contact-sheet.list"),
    "-vf", `scale=240:-1,tile=${cols}x${rows}:padding=4:color=gray`, "-frames:v", "1", join(out, "contact-sheet.png")], { encoding: "utf8" });
  if (r.status !== 0) console.error(`ffmpeg failed: ${r.stderr}`);
}

function summarize(t) {
  const fr = t.frameRate;
  console.log(`frames ${t.frameCount}, active-span intervals ${fr.intervals}: median ${fr.medianMs === null ? "n/a" : fr.medianMs.toFixed(1)} ms, p90 ${fr.p90Ms === null ? "n/a" : fr.p90Ms.toFixed(1)} ms, max ${fr.maxMs === null ? "n/a" : fr.maxMs.toFixed(1)} ms`);
  console.log(`verdict: ${fr.usable ? "USABLE" : "NOT USABLE"} for a +-80 ms check (${fr.reason})`);
  for (const [name, r] of Object.entries(t.regions)) {
    if (r.error) { console.log(`${name}: ${r.error}`); continue; }
    console.log(`${name}: start ${r.motionStartMs} ms, end ${r.motionEndMs} ms (${r.endVerdict})`);
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
