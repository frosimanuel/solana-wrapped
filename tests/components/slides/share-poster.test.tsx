// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { PORTRAIT_MEDIA, SharePoster } from "@/components/slides/SharePoster";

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

function renderPoster(): HTMLElement | null {
  const { container } = render(
    <SharePoster src="/s/abc/opengraph-image" alt="Solana Wrapped card">
      <p>actions</p>
    </SharePoster>,
  );
  return container.querySelector("[data-slot=card-arrival]");
}

describe("SharePoster (share page, CSS only)", () => {
  let decoder: Decoder;
  beforeEach(() => {
    decoder = stubDecode();
  });

  it("reserves the image box and shows the actions while decode is pending", async () => {
    const card = renderPoster();
    expect(card?.className).toContain("aspect-[1200/630]");
    expect(card?.getAttribute("data-run")).toBe("false");
    expect(card?.contains(screen.getByAltText("Solana Wrapped card"))).toBe(true);
    expect(screen.getByText("actions").closest("[data-slot=card-arrival]")).toBeNull();
    expect(decoder.calls).toBe(1);
    await act(async () => decoder.resolve());
    expect(card?.getAttribute("data-run")).toBe("true");
  });

  it("keeps the fallback and actions available if decode fails, and still lets the seat land (never stuck tilted)", async () => {
    const card = renderPoster();
    await act(async () => decoder.reject());
    expect(card?.getAttribute("data-run")).toBe("true");
    expect(screen.getByAltText("Solana Wrapped card").getAttribute("src")).toBe("/s/abc/opengraph-image");
    expect(screen.getByText("actions")).toBeTruthy();
  });

  it("lands the poster at once where decode is unavailable", async () => {
    Reflect.deleteProperty(HTMLImageElement.prototype, "decode");
    const card = renderPoster();
    await act(async () => {});
    expect(card?.getAttribute("data-run")).toBe("true");
    expect(card?.contains(screen.getByAltText("Solana Wrapped card"))).toBe(true);
  });
});

describe("R2-06: the portrait poster under 768 px", () => {
  it("offers the 4:5 poster as the narrow-screen source and keeps the landscape image as the img", () => {
    const { container } = render(<SharePoster src="/s/abc/opengraph-image" portraitSrc="/s/abc/poster-image" alt="Solana Wrapped card" />);
    const source = container.querySelector("picture source");
    expect(source?.getAttribute("srcset")).toBe("/s/abc/poster-image");
    expect(source?.getAttribute("media")).toBe(PORTRAIT_MEDIA);
    expect(PORTRAIT_MEDIA).toBe("(max-width: 767px)");
    expect(screen.getByAltText("Solana Wrapped card").getAttribute("src")).toBe("/s/abc/opengraph-image");
    const box = container.querySelector("[data-slot=card-arrival]");
    expect(box?.className).toContain("aspect-[1200/630]");
    expect(box?.className).toContain("max-md:aspect-[4/5]");
  });

  it("without a poster, renders the landscape image alone", () => {
    const { container } = render(<SharePoster src="/s/abc/opengraph-image" alt="Solana Wrapped card" />);
    expect(container.querySelector("picture source")).toBeNull();
    expect(container.querySelector("[data-slot=card-arrival]")?.className).not.toContain("max-md:");
  });
});
