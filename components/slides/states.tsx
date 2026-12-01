import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCount } from "@/lib/content/format";
import {
  ERROR_COPY,
  FALLBACK_BANNER,
  LOADING_LINES,
  LOADING_NOTE,
  PARTIAL_NOTICE,
  SHARING_OFF_NOTICE,
  TRUNCATED_NOTICE,
  type ErrorCase,
} from "@/lib/slides/copy";

export interface LoadingCounts {
  readonly txs?: number;
  readonly tokens?: number;
  readonly wallets?: number;
}

const LINE_COUNT_KEYS: readonly (keyof LoadingCounts | null)[] = ["txs", "tokens", null, "wallets", null];

function fillLine(line: string, count: number | undefined): string {
  if (count === undefined) {
    // No honest number yet: drop the placeholder rather than invent one.
    return line
      .replace(/ \(found \{N\} so far\)/, "")
      .replace("{N} tokens", "your tokens")
      .replace("{N} wallets", "other wallets");
  }
  return line.replace("{N}", formatCount(count));
}

export function LoadingState({ counts }: { readonly counts: LoadingCounts }): React.JSX.Element {
  return (
    <div role="status" aria-live="polite" className="flex flex-col gap-6">
      <Progress aria-label="Building your report" />
      <ul className="flex flex-col gap-3 text-md">
        {LOADING_LINES.map((line, i) => {
          const key = LINE_COUNT_KEYS[i] ?? null;
          const count = key === null ? undefined : counts[key];
          return <li key={line}>{fillLine(line, count)}</li>;
        })}
      </ul>
      <p className="text-sm text-text-2">{LOADING_NOTE}</p>
      <div className="flex flex-col gap-3" aria-hidden="true">
        <Skeleton className="h-16 w-2/3" />
        <Skeleton className="h-24 w-full" />
      </div>
    </div>
  );
}

export interface ErrorStateProps {
  readonly error: ErrorCase;
  readonly period: string;
  readonly onAction: () => void;
}

export function ErrorState({ error, period, onAction }: ErrorStateProps): React.JSX.Element {
  const copy = ERROR_COPY[error];
  return (
    <div role="alert" className="flex flex-col items-start gap-4">
      <h2 className="font-display text-lg">{copy.title}</h2>
      <p className="text-md text-text-2">{copy.body.replaceAll("{period}", period)}</p>
      <button type="button" onClick={onAction} className="min-h-12 rounded-button bg-text px-5 font-semibold text-bg">
        {copy.action}
      </button>
    </div>
  );
}

export function EmptyState({ text }: { readonly text: string }): React.JSX.Element {
  return <p className="text-md text-text-2">{text}</p>;
}

function Notice({ children }: { readonly children: React.ReactNode }): React.JSX.Element {
  return (
    <p role="note" className="rounded-tile border border-line bg-surface p-3 text-sm text-text-2">
      {children}
    </p>
  );
}

export function FallbackBanner(): React.JSX.Element {
  return <Notice>{FALLBACK_BANNER}</Notice>;
}

export function SharingOffNotice(): React.JSX.Element {
  return <Notice>{SHARING_OFF_NOTICE}</Notice>;
}

export function PartialNotice({ count }: { readonly count: number }): React.JSX.Element {
  return <Notice>{PARTIAL_NOTICE.replace("{N}", formatCount(count))}</Notice>;
}

export function TruncatedNotice({ date }: { readonly date: string }): React.JSX.Element {
  return <Notice>{TRUNCATED_NOTICE.replace("{date}", date)}</Notice>;
}
