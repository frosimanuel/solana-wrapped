// @vitest-environment jsdom
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import { TableScroll } from "@/components/receipt/TableScroll";

interface Box {
  scrollHeight: number;
  clientHeight: number;
  scrollTop: number;
}

/** jsdom has no layout, so the box's sizes are set on the prototype for the duration of a test. */
const box: Box = { scrollHeight: 0, clientHeight: 0, scrollTop: 0 };
const KEYS = ["scrollHeight", "clientHeight", "scrollTop"] as const;

function sizeBoxes(next: Box): void {
  Object.assign(box, next);
  for (const k of KEYS) {
    Object.defineProperty(HTMLElement.prototype, k, {
      configurable: true,
      get: () => box[k],
      set: (v: number) => {
        box[k] = v;
      },
    });
  }
}

afterEach(() => {
  cleanup();
  for (const k of KEYS) Reflect.deleteProperty(HTMLElement.prototype, k);
});

function region(container: HTMLElement): HTMLElement {
  const el = container.querySelector<HTMLElement>("[data-slot=receipt-table]");
  if (el === null) throw new Error("no table region");
  return el;
}

function hint(container: HTMLElement): string {
  return container.querySelector("[data-slot=receipt-scroll-hint]")?.textContent ?? "";
}

function table(): React.JSX.Element {
  return (
    <TableScroll labelledBy="cap" rowsText="62 rows" scrollText="scroll inside the table">
      <table>
        <caption id="cap">Days</caption>
        <tbody>
          <tr>
            <th scope="row">2026-01-14</th>
            <td>2</td>
          </tr>
        </tbody>
      </table>
    </TableScroll>
  );
}

describe("TableScroll: the fade only while there is more below", () => {
  it("server-renders with no fade and no scroll hint, so nothing is masked before the first measure", () => {
    const html = renderToString(table());
    expect(html).not.toContain("data-more");
    expect(html).toContain("62 rows");
    expect(html).not.toContain("scroll inside the table");
  });

  it("a table that fits its box shows every row unmasked and no scroll hint", () => {
    sizeBoxes({ scrollHeight: 300, clientHeight: 300, scrollTop: 0 });
    const { container } = render(table());
    expect(region(container).hasAttribute("data-more")).toBe(false);
    expect(hint(container)).toBe("62 rows");
  });

  it("an overflowing table at the top fades its bottom edge and says it scrolls", () => {
    sizeBoxes({ scrollHeight: 2000, clientHeight: 352, scrollTop: 0 });
    const { container } = render(table());
    expect(region(container).getAttribute("data-more")).toBe("true");
    expect(hint(container)).toBe("62 rows · scroll inside the table");
  });

  it("drops the fade once scrolled to the end, so the last row is never covered, and brings it back on the way up", () => {
    sizeBoxes({ scrollHeight: 2000, clientHeight: 352, scrollTop: 0 });
    const { container } = render(table());
    const el = region(container);
    act(() => {
      box.scrollTop = 2000 - 352;
      fireEvent.scroll(el);
    });
    expect(el.hasAttribute("data-more")).toBe(false);
    expect(hint(container)).toBe("62 rows · scroll inside the table");
    act(() => {
      box.scrollTop = 2000 - 352 - 1;
      fireEvent.scroll(el);
    });
    expect(el.hasAttribute("data-more")).toBe(false);
    act(() => {
      box.scrollTop = 400;
      fireEvent.scroll(el);
    });
    expect(el.getAttribute("data-more")).toBe("true");
  });

  it("keeps the fade off the box at rest in the stylesheet: only the data-more state carries a mask", () => {
    const css = readFileSync("components/receipt/receipt.css", "utf8");
    const rules = css.replace(/\/\*[\s\S]*?\*\//g, "").split("}");
    const masked = rules.filter((r) => /mask-image:\s*linear-gradient/.test(r)).map((r) => r.split("{")[0]?.trim());
    expect(masked).toEqual(['.receipt-table-scroll[data-more="true"]']);
  });
});
