import { describe, expect, it } from "vitest";
import { buildWalletOptions } from "./catalog";
import { phantomBrowseUrl, solflareBrowseUrl } from "./deeplinks";

const PAGE = "https://wrapped.example/path?x=1";
const ORIGIN = "https://wrapped.example";

describe("buildWalletOptions", () => {
  it("lists detected wallets first, in registry order, with their icons", () => {
    const options = buildWalletOptions(
      [
        { name: "Zed", icon: "data:image/png;base64,Z" },
        { name: "Acme", icon: "data:image/png;base64,A" },
      ],
      { isMobile: false, pageUrl: null },
    );
    expect(options[0]).toEqual({ kind: "installed", name: "Zed", icon: "data:image/png;base64,Z" });
    expect(options[1]).toEqual({ kind: "installed", name: "Acme", icon: "data:image/png;base64,A" });
    expect(options.slice(2).every((o) => o.kind === "install")).toBe(true);
  });

  it("removes the catalog entry of a detected wallet, case-insensitively", () => {
    const options = buildWalletOptions([{ name: "phantom", icon: "i" }], { isMobile: false, pageUrl: null });
    expect(options.filter((o) => o.name.toLowerCase() === "phantom")).toHaveLength(1);
    expect(options[0]?.kind).toBe("installed");
    expect(options.map((o) => o.name)).toEqual(["phantom", "Solflare", "Backpack", "Glow", "Nightly"]);
  });

  it("on a phone turns Phantom and Solflare into in-app browser links and keeps the rest as installs", () => {
    const options = buildWalletOptions([], { isMobile: true, pageUrl: PAGE });
    expect(options).toEqual([
      { kind: "open-in", name: "Phantom", href: phantomBrowseUrl(PAGE, ORIGIN) },
      { kind: "open-in", name: "Solflare", href: solflareBrowseUrl(PAGE, ORIGIN) },
      { kind: "install", name: "Backpack", href: "https://backpack.app" },
      { kind: "install", name: "Glow", href: "https://glow.app" },
      { kind: "install", name: "Nightly", href: "https://nightly.app" },
    ]);
  });

  it("on a phone without a page URL yet falls back to install links", () => {
    const options = buildWalletOptions([], { isMobile: true, pageUrl: null });
    expect(options.every((o) => o.kind === "install")).toBe(true);
  });

  it("on a desktop every missing wallet is an install link", () => {
    const options = buildWalletOptions([], { isMobile: false, pageUrl: PAGE });
    expect(options.map((o) => o.kind)).toEqual(["install", "install", "install", "install", "install"]);
    expect(options[0]).toEqual({ kind: "install", name: "Phantom", href: "https://phantom.com" });
  });
});
