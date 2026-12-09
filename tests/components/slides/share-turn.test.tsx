// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { PORTRAIT_MEDIA, ShareTurn } from "@/components/slides/ShareTurn";
import { BEATS } from "@/lib/motion/beats";

afterEach(() => {
  cleanup();
  Reflect.deleteProperty(HTMLImageElement.prototype, "decode");
});

interface Decoder {
  resolve: () => void;
  reject: () => void;
  calls: number;
}

function stubDecode(): Decoder {
  const d: Decoder = { resolve: () => {}, reject: () => {}, calls: 0 };
  Object.defineProperty(HTMLImageElement.prototype, "decode", {
    configurable: true,
    value: function decode(): Promise<void> {
      d.calls += 1;
      return new Promise<void>((resolve, reject) => {
        d.resolve = resolve;
        d.reject = () => reject(new Error("decode failed"));
      });
    },
  });
  return d;
}

function renderTurn(): void {
  render(
    <ShareTurn src="/s/abc/opengraph-image" alt="Solana Wrapped card">
      <p>actions</p>
    </ShareTurn>,
  );
}

describe("ShareTurn (share page, CSS only)", () => {
  let decoder: Decoder;
  beforeEach(() => {
    decoder = stubDecode();
  });

  it("reserves 1200:630, shows the back and does not start until the image has decoded", async () => {
    renderTurn();
    const turn = screen.getByTestId("turn-reveal");
    // The ratio is a class now (R2-06: 4:5 under 768 px when a poster is given), still reserved before the image loads.
    expect(turn.className).toContain("aspect-[1200/630]");
    expect(screen.getByTestId("share-stage").getAttribute("data-state")).toBe("wait");
    expect(turn.getAttribute("data-run")).toBe("false");
    expect(decoder.calls).toBe(1);
    await act(async () => {
      decoder.resolve();
    });
    expect(screen.getByTestId("share-stage").getAttribute("data-state")).toBe("go");
    expect(turn.getAttribute("data-run")).toBe("true");
  });

  it("turns on the share beats: edge at 200 for 600, face at 800 for 800", () => {
    renderTurn();
    const turn = screen.getByTestId("turn-reveal");
    expect(turn.style.getPropertyValue("--turn-edge-d")).toBe(`${BEATS.share.edgeStartMs}ms`);
    expect(turn.style.getPropertyValue("--turn-edge")).toBe(`${BEATS.share.edgeMs}ms`);
    expect(turn.style.getPropertyValue("--turn-face-d")).toBe(`${BEATS.share.faceStartMs}ms`);
    expect(turn.style.getPropertyValue("--turn-face")).toBe(`${BEATS.share.faceMs}ms`);
    expect(BEATS.share.edgeStartMs).toBe(200);
    expect(BEATS.share.faceStartMs).toBe(800);
  });

  it("starts anyway when the image cannot be decoded, so the page is never stuck on the back", async () => {
    renderTurn();
    await act(async () => {
      decoder.reject();
    });
    expect(screen.getByTestId("share-stage").getAttribute("data-state")).toBe("go");
  });

  it("starts at once where img.decode does not exist", () => {
    Reflect.deleteProperty(HTMLImageElement.prototype, "decode");
    renderTurn();
    expect(screen.getByTestId("share-stage").getAttribute("data-state")).toBe("go");
  });

  it("renders the image with its alt text and the staged actions inside the stage", () => {
    renderTurn();
    expect(screen.getByAltText("Solana Wrapped card").getAttribute("src")).toBe("/s/abc/opengraph-image");
    expect(screen.getByTestId("share-stage").textContent).toContain("actions");
  });
});

describe("R2-06: the portrait poster under 768 px", () => {
  it("offers the 4:5 poster as the narrow-screen source and keeps the landscape image as the img", () => {
    const { container } = render(<ShareTurn src="/s/abc/opengraph-image" portraitSrc="/s/abc/poster-image" alt="Solana Wrapped card" />);
    const source = container.querySelector("picture source");
    expect(source?.getAttribute("srcset")).toBe("/s/abc/poster-image");
    expect(source?.getAttribute("media")).toBe(PORTRAIT_MEDIA);
    expect(PORTRAIT_MEDIA).toBe("(max-width: 767px)");
    expect(screen.getByAltText("Solana Wrapped card").getAttribute("src")).toBe("/s/abc/opengraph-image");
    const box = container.querySelector(".turn-reveal");
    expect(box?.className).toContain("aspect-[1200/630]");
    expect(box?.className).toContain("max-md:aspect-[4/5]");
  });

  it("without a poster, renders the landscape image alone", () => {
    const { container } = render(<ShareTurn src="/s/abc/opengraph-image" alt="Solana Wrapped card" />);
    expect(container.querySelector("picture source")).toBeNull();
    expect(container.querySelector(".turn-reveal")?.className).not.toContain("max-md:");
  });
});
