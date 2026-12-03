// Tiny Chrome DevTools Protocol client over the global WebSocket (Node 22+). No dependencies.
import { spawn } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const CHROME_DEFAULT = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export { sleep };

export async function launchChrome({ chromePath = CHROME_DEFAULT, port = 9680, headless = true } = {}) {
  const userDir = mkdtempSync(join(tmpdir(), "frame-check-chrome-"));
  const args = [
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${userDir}`,
    "--no-first-run",
    "--no-default-browser-check",
    "--disable-background-timer-throttling",
    "--disable-renderer-backgrounding",
    "--disable-backgrounding-occluded-windows",
    "about:blank",
  ];
  if (headless) args.unshift("--headless=new");
  const proc = spawn(chromePath, args, { stdio: "ignore" });
  let version = null;
  for (let i = 0; i < 60 && version === null; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/version`);
      if (res.ok) version = await res.json();
    } catch {
      await sleep(250);
    }
  }
  if (version === null) {
    proc.kill();
    throw new Error(`Chrome did not expose CDP on port ${port}`);
  }
  return { proc, pid: proc.pid, port, userDir, version };
}

export async function connectPage(port) {
  const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  const page = list.find((t) => t.type === "page");
  if (!page) throw new Error("no page target");
  return new Cdp(page.webSocketDebuggerUrl).open();
}

export class Cdp {
  constructor(url) {
    this.url = url;
    this.nextId = 1;
    this.pending = new Map();
    this.handlers = new Map();
  }

  open() {
    return new Promise((resolve, reject) => {
      this.ws = new WebSocket(this.url);
      this.ws.addEventListener("open", () => resolve(this));
      this.ws.addEventListener("error", (e) => reject(new Error(`CDP socket error: ${e.message ?? "unknown"}`)));
      this.ws.addEventListener("message", (ev) => {
        const msg = JSON.parse(ev.data);
        if (msg.id !== undefined) {
          const p = this.pending.get(msg.id);
          if (!p) return;
          this.pending.delete(msg.id);
          if (msg.error) p.reject(new Error(`${p.method}: ${msg.error.message}`));
          else p.resolve(msg.result);
        } else {
          for (const h of this.handlers.get(msg.method) ?? []) h(msg.params);
        }
      });
    });
  }

  send(method, params = {}) {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject, method });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  on(method, handler) {
    const list = this.handlers.get(method) ?? [];
    list.push(handler);
    this.handlers.set(method, list);
  }

  close() {
    this.ws.close();
  }
}
