// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { m } from "motion/react";
import { afterEach, describe, expect, it } from "vitest";
import { MotionRoot } from "@/components/motion/MotionRoot";

afterEach(cleanup);

describe("MotionRoot", () => {
  it("renders children and accepts the light m.* components under strict LazyMotion", () => {
    render(
      <MotionRoot>
        <m.p animate={{ opacity: 1 }}>inside</m.p>
      </MotionRoot>,
    );
    expect(screen.getByText("inside")).toBeTruthy();
  });
});
