import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// Jitter lane (2026-12-09), motion.css rule "only transform and opacity animate": an animated layout property re-lays out
// the page every frame and moves the elements around it (sub-pixel shake, text snapping). This guard reads every
// stylesheet and component and fails on a keyframe, a transition or a script animation that names a layout property.

/** Properties whose animation changes layout. `transform`, `opacity`, `clip-path`, colors and `visibility` stay allowed. */
const LAYOUT_PROPERTIES = [
  "top", "left", "right", "bottom", "inset", "inset-block", "inset-inline",
  "width", "height", "min-width", "min-height", "max-width", "max-height", "block-size", "inline-size",
  "margin", "margin-top", "margin-right", "margin-bottom", "margin-left", "margin-block", "margin-inline",
  "padding", "padding-top", "padding-right", "padding-bottom", "padding-left", "padding-block", "padding-inline",
  "font-size", "letter-spacing", "line-height", "word-spacing", "border-width", "gap", "row-gap", "column-gap",
  "flex-basis", "grid-template-columns", "grid-template-rows", "all",
] as const;

const LAYOUT = new Set<string>(LAYOUT_PROPERTIES);

function filesUnder(dir: string, extensions: readonly string[]): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) out.push(...filesUnder(full, extensions));
    else if (extensions.some((ext) => full.endsWith(ext))) out.push(full);
  }
  return out;
}

const ROOTS = ["app", "components", "lib"] as const;
const cssFiles = ROOTS.flatMap((root) => filesUnder(root, [".css"]));
const codeFiles = ROOTS.flatMap((root) => filesUnder(root, [".tsx", ".ts"])).filter((file) => !/\.test\.tsx?$/.test(file));

/** The body of every `@keyframes name { ... }` block, braces balanced. */
function keyframeBodies(css: string): { readonly name: string; readonly body: string }[] {
  const out: { name: string; body: string }[] = [];
  const head = /@keyframes\s+([\w-]+)\s*\{/g;
  let match: RegExpExecArray | null;
  while ((match = head.exec(css)) !== null) {
    let depth = 1;
    let i = head.lastIndex;
    while (i < css.length && depth > 0) {
      if (css[i] === "{") depth += 1;
      if (css[i] === "}") depth -= 1;
      i += 1;
    }
    out.push({ name: match[1] ?? "", body: css.slice(head.lastIndex, i - 1) });
  }
  return out;
}

/** Property names declared inside keyframe steps. */
function declaredProperties(body: string): string[] {
  return Array.from(body.matchAll(/([a-z-]+)\s*:/g), (m) => m[1] ?? "");
}

/** Property names a `transition` / `transition-property` value animates (the first word of each comma part). */
function transitionedProperties(value: string): string[] {
  return value
    .split(",")
    .map((part) => part.trim().split(/\s+/)[0] ?? "")
    .filter((word) => word !== "" && !/^\d|^var\(|^none$/.test(word));
}

describe("helpers", () => {
  it("reads keyframe bodies and their properties", () => {
    const [frames] = keyframeBodies("@keyframes a { from { top: 0; opacity: 0 } to { top: 4px } } .x { color: red }");
    expect(frames?.name).toBe("a");
    expect(declaredProperties(frames?.body ?? "")).toEqual(["top", "opacity", "top"]);
  });

  it("reads transitioned properties", () => {
    expect(transitionedProperties("transform 700ms ease, opacity 300ms ease-out")).toEqual(["transform", "opacity"]);
    expect(transitionedProperties("width 200ms")).toEqual(["width"]);
    expect(transitionedProperties("none")).toEqual([]);
  });
});

describe("only transform and opacity animate", () => {
  it("the scan sees the motion stylesheets", () => {
    expect(cssFiles).toEqual(expect.arrayContaining([path.join("lib", "motion", "motion.css"), path.join("components", "stage", "stage.css")]));
  });

  it("no @keyframes animates a layout property", () => {
    const offenders: string[] = [];
    for (const file of cssFiles) {
      for (const { name, body } of keyframeBodies(readFileSync(file, "utf8"))) {
        for (const prop of declaredProperties(body)) {
          if (LAYOUT.has(prop)) offenders.push(`${file} @keyframes ${name}: ${prop}`);
        }
      }
    }
    expect(offenders).toEqual([]);
  });

  it("no CSS transition names a layout property or `all`", () => {
    const offenders: string[] = [];
    for (const file of cssFiles) {
      const css = readFileSync(file, "utf8");
      for (const m of css.matchAll(/transition(?:-property)?\s*:\s*([^;}]+)/g)) {
        for (const prop of transitionedProperties(m[1] ?? "")) {
          if (LAYOUT.has(prop)) offenders.push(`${file}: transition ${prop}`);
        }
      }
    }
    expect(offenders).toEqual([]);
  });

  it("no component uses a Tailwind layout transition (transition-all, transition-[width] and the like)", () => {
    const offenders: string[] = [];
    for (const file of codeFiles) {
      const text = readFileSync(file, "utf8");
      if (/(^|[\s"'`])transition-all(?![\w-])/.test(text)) offenders.push(`${file}: transition-all`);
      for (const m of text.matchAll(/transition-\[([^\]]+)\]/g)) {
        for (const prop of (m[1] ?? "").split(",")) {
          if (LAYOUT.has(prop.trim())) offenders.push(`${file}: transition-[${m[1]}]`);
        }
      }
    }
    expect(offenders).toEqual([]);
  });

  it("no inline transition string or script animation (element.animate) names a layout property", () => {
    const offenders: string[] = [];
    const layoutKey = new RegExp(`\\b(${LAYOUT_PROPERTIES.filter((p) => p !== "all").map((p) => p.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase())).join("|")})\\s*:`);
    for (const file of codeFiles) {
      const text = readFileSync(file, "utf8");
      for (const m of text.matchAll(/transition:\s*[`"]([^`"]+)[`"]/g)) {
        for (const prop of transitionedProperties((m[1] ?? "").replace(/\$\{[^}]*\}/g, "0ms"))) {
          if (LAYOUT.has(prop)) offenders.push(`${file}: inline transition ${prop}`);
        }
      }
      for (const m of text.matchAll(/\.animate\(\s*\[([\s\S]*?)\]\s*,/g)) {
        if (layoutKey.test(m[1] ?? "")) offenders.push(`${file}: element.animate keyframes animate a layout property`);
      }
    }
    expect(offenders).toEqual([]);
  });
});
