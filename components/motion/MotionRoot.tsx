"use client";

import { LazyMotion, MotionConfig, domAnimation } from "motion/react";
import type { ReactNode } from "react";

/**
 * Mount once on the report and share routes (D-040). `LazyMotion` strict means only the light `m.*` components
 * work below it, so the feature bundle (`domAnimation`) loads once. `reducedMotion="user"` makes transform
 * animations follow the OS setting. Not mounted anywhere yet.
 */
export function MotionRoot({ children }: { readonly children: ReactNode }): ReactNode {
  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </LazyMotion>
  );
}
