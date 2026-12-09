#!/usr/bin/env node
// frame-check stability: walks a running deck with the keyboard and fails when the screen jumps. Dev-only, Node 22+
// built-ins only. It measures three things on every animation frame (see README.md, "Stability budget"):
//   1. layout-shift entries (PerformanceObserver, buffered), all of them, including those after an input;
//   2. "snaps": a visible text or control element that moves more than --snap-px between two frames while neither it nor
//      any ancestor had an animation or transition in effect (layout moved it, not the motion system);
//   3. "flashes": a frame where the leaving slide layer is still in the DOM, visible, opaque and no longer animated.
// `--pick <selector>` clicks the first match once, 1.2 s after it first exists and outside a transition (the quiz options:
// a pick reveals the answer). Keep --gap above 1.5 s so the pick lands before the next key.
// Exit code 1 when a budget is exceeded, 0 otherwise.
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { CHROME_DEFAULT, connectPage, launchChrome, sleep } from "./cdp.mjs";

function parseArgs(argv) {
  const o = {
    port: 9681, steps: 30, back: 3, gapMs: 1500, loadMs: 6000, width: 375, height: 812, mobile: false, reduced: false,
    clsBudget: 0.01, snapPx: 2, out: null, url: null, chrome: null, headless: true, pick: null,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--url") o.url = argv[++i];
    else if (a === "--out") o.out = argv[++i];
    else if (a === "--port") o.port = Number(argv[++i]);
    else if (a === "--steps") o.steps = Number(argv[++i]);
    else if (a === "--back") o.back = Number(argv[++i]);
    else if (a === "--gap") o.gapMs = Number(argv[++i]);
    else if (a === "--load") o.loadMs = Number(argv[++i]);
    else if (a === "--viewport") [o.width, o.height] = argv[++i].split("x").map(Number);
    else if (a === "--mobile") o.mobile = true;
    else if (a === "--reduced") o.reduced = true;
    else if (a === "--cls-budget") o.clsBudget = Number(argv[++i]);
    else if (a === "--snap-px") o.snapPx = Number(argv[++i]);
    else if (a === "--chrome") o.chrome = argv[++i];
    else if (a === "--headed") o.headless = false;
    else if (a === "--pick") o.pick = argv[++i];
  }
  return o;
}

function findChrome(explicit) {
  if (explicit) return explicit;
  const candidates = [process.env.CHROME, CHROME_DEFAULT, "/usr/bin/google-chrome", "/usr/bin/chromium-browser", "/usr/bin/chromium"];
  return candidates.find((p) => p && existsSync(p)) ?? CHROME_DEFAULT;
}

// Runs in the page before any app script. Kept small: the work per frame is one rect per tracked element, and the
// ancestor walk only happens for an element that moved.
const INJECT = (snapPx, pick) => `(() => {
  const S = window.__stab = { shifts: [], snaps: [], flashes: [], frames: 0, marks: [], pick: ${JSON.stringify(pick)}, picked: false };
  try {
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) {
        S.shifts.push({ t: Math.round(e.startTime), value: e.value, hadRecentInput: e.hadRecentInput,
          sources: (e.sources || []).map((s) => s.node && s.node.nodeName ? s.node.nodeName + "." + String(s.node.className || "").split(" ").slice(0, 3).join(".") : "?") });
      }
    }).observe({ type: "layout-shift", buffered: true });
  } catch (e) { S.noLayoutShift = String(e); }
  const SEL = '[data-testid=slide-body] :is(h1,h2,h3,p,button,a,[data-count-live]), [data-testid=chrome-top], [data-testid=shell-footer], main :is(h1,h2,p,button,a)';
  const last = new WeakMap();
  // Targets of every animation in effect (running, paused, waiting in its delay, or holding its fill), this frame and
  // the one before: a settle that cancels a staged animation moves its element without one, and that is by design.
  let owned = new Set();
  let ownedBefore = new Set();
  function animated(el) {
    for (let n = el; n && n !== document.documentElement; n = n.parentElement) {
      if (owned.has(n) || ownedBefore.has(n)) return true;
    }
    return false;
  }
  function label(el) {
    return el.tagName.toLowerCase() + (el.dataset.testid ? "[" + el.dataset.testid + "]" : "") + ' "' + (el.textContent || "").trim().slice(0, 32) + '"';
  }
  function tick(ts) {
    S.frames++;
    ownedBefore = owned;
    owned = new Set();
    for (const a of document.getAnimations()) {
      const target = a.effect && a.effect.target;
      if (target) owned.add(target);
    }
    if (S.pick && !S.picked) {
      const option = document.querySelector(S.pick);
      if (option && S.pickSeen === undefined) S.pickSeen = ts;
      const shownLongEnough = option && ts - S.pickSeen > 1200 && !document.querySelector("[data-testid=slide-body-out]");
      if (shownLongEnough) { S.picked = true; option.click(); S.marks.push(["pick", Math.round(ts)]); }
    }
    const out = document.querySelector("[data-testid=slide-body-out]");
    const transitioning = out !== null;
    if (out) {
      const cs = getComputedStyle(out);
      const running = out.getAnimations().some((a) => a.playState !== "finished" && a.playState !== "idle");
      if (!running && cs.visibility !== "hidden" && Number(cs.opacity) > 0.01) S.flashes.push({ t: Math.round(ts), opacity: cs.opacity, transform: cs.transform });
    }
    const opacityOf = new Map();
    function shownOpacity(node) {
      if (!node || node === document.documentElement) return 1;
      const known = opacityOf.get(node);
      if (known !== undefined) return known;
      const cs = getComputedStyle(node);
      const own = cs.visibility === "hidden" ? 0 : Number(cs.opacity);
      const value = own * shownOpacity(node.parentElement);
      opacityOf.set(node, value);
      return value;
    }
    for (const el of document.querySelectorAll(SEL)) {
      if (el.closest("[aria-hidden=true], [data-testid=slide-body-out]")) continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) continue;
      const prev = last.get(el);
      const visible = shownOpacity(el) > 0.05;
      last.set(el, [r.x, r.y, r.width, r.height, visible]);
      // A jump only counts when the element was on screen before and after it (an element that lands from opacity 0
      // to its final place is an arrival, not a jump).
      if (!prev || transitioning || !visible || !prev[4]) continue;
      const d = Math.max(Math.abs(r.x - prev[0]), Math.abs(r.y - prev[1]));
      if (d > ${snapPx} && !animated(el)) S.snaps.push({ t: Math.round(ts), px: +d.toFixed(2), el: label(el), from: prev.slice(0, 4).map((v) => +v.toFixed(1)), to: [r.x, r.y, r.width, r.height].map((v) => +v.toFixed(1)) });
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
})();`;

async function main() {
  const o = parseArgs(process.argv.slice(2));
  if (!o.url) {
    console.error("usage: node scripts/frame-check/stability.mjs --url <url> [--viewport 375x812] [--mobile] [--reduced] [--steps 30] [--back 3] [--pick sel] [--out dir]");
    process.exit(2);
  }
  const chrome = await launchChrome({ chromePath: findChrome(o.chrome), port: o.port, headless: o.headless });
  let report;
  let cdp;
  try {
    cdp = await connectPage(o.port);
    const evaluate = async (expression) => {
      const r = await cdp.send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
      if (r.exceptionDetails) throw new Error(`page eval failed: ${r.exceptionDetails.text}`);
      return r.result.value;
    };
    await cdp.send("Page.enable");
    await cdp.send("Runtime.enable");
    await cdp.send("Emulation.setDeviceMetricsOverride", { width: o.width, height: o.height, deviceScaleFactor: o.mobile ? 2 : 1, mobile: o.mobile });
    await cdp.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: o.reduced ? "reduce" : "no-preference" }] });
    await cdp.send("Page.addScriptToEvaluateOnNewDocument", { source: INJECT(o.snapPx, o.pick) });
    await cdp.send("Page.navigate", { url: o.url });
    await sleep(o.loadMs);
    const press = async (key, code, vk) => {
      await evaluate(`window.__stab.marks.push([${JSON.stringify(key)}, Math.round(performance.now())]); 1`);
      await cdp.send("Input.dispatchKeyEvent", { type: "rawKeyDown", key, code, windowsVirtualKeyCode: vk });
      await cdp.send("Input.dispatchKeyEvent", { type: "keyUp", key, code, windowsVirtualKeyCode: vk });
      await sleep(o.gapMs);
    };
    for (let i = 0; i < o.steps; i++) await press("ArrowRight", "ArrowRight", 39);
    for (let i = 0; i < o.back; i++) await press("ArrowLeft", "ArrowLeft", 37);
    const s = await evaluate("window.__stab");
    const cls = s.shifts.reduce((sum, e) => sum + e.value, 0);
    const failures = [];
    if (cls > o.clsBudget) failures.push(`layout shift ${cls.toFixed(4)} > budget ${o.clsBudget}`);
    if (s.snaps.length > 0) failures.push(`${s.snaps.length} snap(s): an element moved more than ${o.snapPx}px with no animation running`);
    if (s.flashes.length > 0) failures.push(`${s.flashes.length} flash frame(s): the leaving slide painted opaque after its exit`);
    if (s.frames < 10) failures.push(`only ${s.frames} frames sampled: the page did not run`);
    report = { url: o.url, viewport: `${o.width}x${o.height}`, mobile: o.mobile, reduced: o.reduced, chrome: chrome.version.Browser,
      budget: { cls: o.clsBudget, snapPx: o.snapPx, flashes: 0 }, cls: +cls.toFixed(4), frames: s.frames,
      shifts: s.shifts, snaps: s.snaps, flashes: s.flashes, marks: s.marks, failures, pass: failures.length === 0 };
  } finally {
    try { cdp?.close(); } catch { /* already closed */ }
    chrome.proc.kill("SIGTERM");
  }
  if (o.out) {
    const out = resolve(o.out);
    mkdirSync(out, { recursive: true });
    writeFileSync(join(out, "stability.json"), JSON.stringify(report, null, 2));
  }
  const tag = `${report.viewport}${report.mobile ? " mobile" : ""}${report.reduced ? " reduced" : ""}`;
  console.log(`${report.pass ? "PASS" : "FAIL"} ${tag} cls=${report.cls} snaps=${report.snaps.length} flashes=${report.flashes.length} frames=${report.frames}`);
  for (const f of report.failures) console.log(`  - ${f}`);
  for (const snap of report.snaps.slice(0, 8)) console.log(`    snap t=${snap.t} ${snap.px}px ${snap.el}`);
  for (const e of report.shifts.filter((x) => x.value > 0.001).slice(0, 8)) console.log(`    shift t=${e.t} ${e.value.toFixed(4)} ${e.sources.join(", ")}`);
  process.exit(report.pass ? 0 : 1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
