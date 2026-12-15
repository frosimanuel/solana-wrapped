"use client";

import { useEffect, useRef, useState } from "react";

/** Under this many pixels left to scroll counts as "at the end" (sub-pixel rounding on zoomed screens). */
const END_SLACK_PX = 2;

interface Overflow {
  readonly scrollable: boolean;
  readonly moreBelow: boolean;
}

function measure(el: HTMLElement): Overflow {
  const overflow = el.scrollHeight - el.clientHeight;
  return { scrollable: overflow > END_SLACK_PX, moreBelow: overflow - el.scrollTop > END_SLACK_PX };
}

/**
 * The scroll box around one dated table. The bottom fade and the "scroll inside the table" hint show only while the box
 * really overflows and is not scrolled to its end, so they never cover a row at rest. The server render carries neither:
 * nothing is faded before the first measure. The page passes the hint's words in its locale (lib/receipt/i18n.ts), so the
 * client bundle carries no dictionary.
 */
export function TableScroll({
  labelledBy,
  rowsText,
  scrollText,
  children,
}: {
  readonly labelledBy: string;
  /** "62 rows": always shown. */
  readonly rowsText: string;
  /** "scroll inside the table": shown only while the box overflows. */
  readonly scrollText: string;
  readonly children: React.ReactNode;
}): React.JSX.Element {
  const ref = useRef<HTMLDivElement>(null);
  const [scrollable, setScrollable] = useState(false);
  const [moreBelow, setMoreBelow] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (el === null) return;
    function update(): void {
      if (el === null) return;
      const next = measure(el);
      setScrollable(next.scrollable);
      setMoreBelow(next.moreBelow);
    }
    update();
    el.addEventListener("scroll", update, { passive: true });
    const resize = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(update);
    resize?.observe(el);
    if (el.firstElementChild !== null) resize?.observe(el.firstElementChild);
    return () => {
      el.removeEventListener("scroll", update);
      resize?.disconnect();
    };
  }, []);

  return (
    <>
      <div
        ref={ref}
        role="region"
        aria-labelledby={labelledBy}
        tabIndex={0}
        className="receipt-table-scroll"
        data-slot="receipt-table"
        data-more={moreBelow ? "true" : undefined}
      >
        {children}
      </div>
      <p className="receipt-scroll-hint" aria-hidden="true" data-slot="receipt-scroll-hint">
        {scrollable ? `${rowsText} · ${scrollText}` : rowsText}
      </p>
    </>
  );
}
