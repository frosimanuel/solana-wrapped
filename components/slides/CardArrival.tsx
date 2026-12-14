"use client";

import "./card-motion.css";
import { useScreenActive, useSettled } from "@/components/stage/use-settle";
import { cn } from "@/lib/utils";

interface CardArrivalProps {
  readonly ready?: boolean;
  readonly className?: string;
  readonly children: React.ReactNode;
}

/** The same short landing for the deck finale and the decoded poster. The face always fills the reserved box. */
export function CardArrival({ ready = true, className, children }: CardArrivalProps): React.JSX.Element {
  const active = useScreenActive();
  const settled = useSettled();
  return (
    <div
      data-slot="card-arrival"
      data-run={active && ready}
      data-settled={settled}
      className={cn("block", className)}
    >
      {children}
    </div>
  );
}
