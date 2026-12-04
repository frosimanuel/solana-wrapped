export type WipeDirection = "fwd" | "back";

/** Without the Web Animations API (old engines, jsdom) the shell cuts instead of running the flood. */
export function wipeSupported(): boolean {
  return typeof Element !== "undefined" && typeof Element.prototype.animate === "function";
}
