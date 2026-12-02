import { mkdirSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";

/** Write to a temp file in the same directory, then rename over the target: a kill never leaves a half-written file. */
export function writeFileAtomic(file: string, content: string): void {
  mkdirSync(path.dirname(path.resolve(file)), { recursive: true });
  const tmp = `${file}.${process.pid}.tmp`;
  writeFileSync(tmp, content);
  renameSync(tmp, file);
}
