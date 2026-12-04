import Link from "next/link";
import { asStyle } from "@/components/landing/beat-style";
import { Comet } from "@/components/kit";
import { Stage } from "@/components/stage/Stage";
import { Button } from "@/components/ui/button";
import { BEATS } from "@/lib/motion/beats";
import { atStyle } from "@/lib/motion/delays";
import { fontVariables } from "@/lib/slides/fonts";
import "./night-controls.css";

export interface GoneProps {
  readonly title: string;
  readonly body: string;
  readonly action: string;
  /** Rendered under the beats, unstaged (the share page's data attribution). */
  readonly footer?: React.ReactNode;
}

/**
 * The two not-found pages share this: two staged beats, CSS only (motion.md section 6, Not-found). The line (title and
 * body) rises at `lineStartMs`, the single action at `actionStartMs`. A server component: no client JS, no `motion`.
 */
export function Gone({ title, body, action, footer }: GoneProps): React.JSX.Element {
  return (
    <main id="main" className={`${fontVariables} flex w-full flex-1 flex-col font-sans`}>
      <Stage field="night">
        <div
          data-night-controls=""
          className="relative flex min-h-0 flex-1 flex-col gap-10 overflow-x-hidden overflow-y-auto px-6 pt-10 pb-8"
        >
          <span aria-hidden="true" className="pointer-events-none absolute -right-24 bottom-24 z-0 opacity-35">
            <Comet width={420} seed={11} angle={-12} settled color="var(--accent)" />
          </span>
          <div
            data-slot="gone-line"
            data-m="rise"
            style={asStyle(atStyle(BEATS.notFound.lineStartMs))}
            className="relative z-10 flex flex-col gap-4"
          >
            <p className="type-tag">404</p>
            <h1 className="type-display-word">{title}</h1>
            <p className="type-sentence">{body}</p>
          </div>
          <div data-slot="gone-action" data-m="rise" style={asStyle(atStyle(BEATS.notFound.actionStartMs))} className="relative z-10">
            <Button asChild className="w-fit">
              <Link href="/">{action}</Link>
            </Button>
          </div>
          {footer === undefined ? null : <footer className="relative z-10 mt-auto">{footer}</footer>}
        </div>
      </Stage>
    </main>
  );
}
