import "./motion.css";

export { countDurationMs, countFrameText, parseCountText, shouldCount } from "./count-format";
export type { CountParts } from "./count-format";
export {
  settleDelays,
  beat,
  delayStyle,
  SETTLE_STAGGER_MS,
  SETTLE_MAX_STEPS,
  BEAT_FIRST_MS,
  BEAT_REPEAT_MS,
  atStyle,
  durStyle,
  listStyle,
  mergeStyles,
} from "./delays";
export type { BeatStyle } from "./delays";
export { BEATS, EASE, SHARED, beatsFor } from "./beats";
