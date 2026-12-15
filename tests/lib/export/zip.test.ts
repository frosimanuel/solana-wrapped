import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { buildZip, crc32, readStoredZip } from "@/lib/export/zip";

const enc = new TextEncoder();

function hasUnzip(): boolean {
  try {
    execFileSync("unzip", ["-v"], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

describe("zip writer", () => {
  it("crc32 matches the standard check value", () => {
    expect(crc32(enc.encode("123456789"))).toBe(0xcbf43926);
  });

  it("round-trips names and bytes, and is deterministic for the same input", () => {
    const entries = [
      { name: "README.txt", data: enc.encode("hello\n") },
      { name: "books/ledger.csv", data: enc.encode("a,b\r\n1,2\r\n") },
      { name: "émoji-✓.txt", data: new Uint8Array() },
    ];
    const at = new Date("2026-12-10T12:34:56Z");
    const zip = buildZip(entries, at);
    expect(readStoredZip(zip).map((e) => [e.name, new TextDecoder().decode(e.data)])).toEqual(entries.map((e) => [e.name, new TextDecoder().decode(e.data)]));
    expect(buildZip(entries, at)).toEqual(zip);
  });

  it.runIf(hasUnzip())("is a valid archive for the system unzip", () => {
    const dir = mkdtempSync(path.join(tmpdir(), "solwrap-zip-"));
    const file = path.join(dir, "t.zip");
    writeFileSync(file, buildZip([{ name: "a/b.txt", data: enc.encode("ok") }], new Date("2026-01-01T00:00:00Z")));
    execFileSync("unzip", ["-tq", file]);
    expect(execFileSync("unzip", ["-p", file, "a/b.txt"]).toString()).toBe("ok");
  });
});
