// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input, InputLabel, InputMessage } from "@/components/ui/input";
import { Nav, NavItem, NavLink, NavList } from "@/components/ui/nav";
import { Progress } from "@/components/ui/progress";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";

afterEach(cleanup);

function allClasses(root: ParentNode): string[] {
  return Array.from(root.querySelectorAll("[class]")).flatMap((el) => (el.getAttribute("class") ?? "").split(/\s+/)).filter(Boolean);
}

function expectFlat(classes: readonly string[]): void {
  const rounded = classes.filter((c) => /(^|:)rounded(-|$)/.test(c) && !/(^|:)rounded-none$/.test(c));
  const shadows = classes.filter((c) => /(^|:)shadow(-|$)/.test(c) && !/(^|:)shadow-none$/.test(c));
  const gradients = classes.filter((c) => /(^|:)(bg-gradient|bg-linear|from-|to-|via-)/.test(c));
  expect(rounded).toEqual([]);
  expect(shadows).toEqual([]);
  expect(gradients).toEqual([]);
}

describe("parts carry no radius, no shadow, no gradient", () => {
  it("button, in every variant and size", () => {
    const variants = ["default", "destructive", "outline", "secondary", "ghost", "link"] as const;
    const sizes = ["default", "xs", "sm", "lg", "icon"] as const;
    for (const variant of variants) {
      for (const size of sizes) {
        const { container } = render(<Button variant={variant} size={size}>Go</Button>);
        expectFlat(allClasses(container));
        cleanup();
      }
    }
  });

  it("badge, in every variant", () => {
    for (const variant of ["default", "secondary", "destructive", "outline", "ghost", "link"] as const) {
      const { container } = render(<Badge variant={variant}>Estimated</Badge>);
      expectFlat(allClasses(container));
      cleanup();
    }
  });

  it("card, input, progress, skeleton, nav", () => {
    const { container } = render(
      <div>
        <Card>
          <CardHeader>
            <CardTitle>Biggest sells</CardTitle>
            <CardDescription>FIFO</CardDescription>
          </CardHeader>
          <CardContent>row</CardContent>
        </Card>
        <InputLabel htmlFor="a">Wallet</InputLabel>
        <Input id="a" />
        <InputMessage>Hint</InputMessage>
        <Progress value={40} />
        <Progress />
        <Skeleton className="h-6" />
        <Nav>
          <NavList>
            <NavItem>
              <NavLink href="/">Home</NavLink>
            </NavItem>
          </NavList>
        </Nav>
      </div>
    );
    expectFlat(allClasses(container));
  });

  it("dialog and sheet content (rendered in a portal)", () => {
    render(
      <div>
        <Dialog open>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>How we count</DialogTitle>
            </DialogHeader>
            <DialogDescription>text</DialogDescription>
          </DialogContent>
        </Dialog>
        <Sheet open>
          <SheetContent side="bottom">
            <SheetHeader>
              <SheetTitle>Why</SheetTitle>
              <SheetDescription>because</SheetDescription>
            </SheetHeader>
          </SheetContent>
        </Sheet>
      </div>
    );
    expectFlat(allClasses(document.body));
  });
});

describe("part shapes", () => {
  it("buttons use the label style", () => {
    const { getByRole } = render(<Button>See my year</Button>);
    const classes = getByRole("button").className.split(/\s+/);
    expect(classes).toContain("text-label");
    expect(classes).toContain("uppercase");
    expect(classes).toContain("font-semibold");
    expect(classes).toContain("h-12");
    expect(classes).toContain("px-6");
    expect(classes).toContain("bg-primary");
  });

  it("the secondary button is a bare underlined word", () => {
    const { getByRole } = render(<Button variant="secondary">Demo</Button>);
    const classes = getByRole("button").className.split(/\s+/);
    expect(classes).toContain("underline");
    expect(classes).toContain("bg-transparent");
    expect(classes).not.toContain("bg-primary");
  });

  it("the input is a rule under the text, with no box", () => {
    const { getByRole } = render(<Input aria-label="Wallet" />);
    const classes = getByRole("textbox").className.split(/\s+/);
    expect(classes).toContain("border-0");
    expect(classes).toContain("border-b");
    expect(classes).toContain("bg-transparent");
    expect(classes.some((c) => c.startsWith("ring"))).toBe(false);
  });

  it("the badge is a plain label with no fill", () => {
    const { getByText } = render(<Badge>Estimated</Badge>);
    const classes = getByText("Estimated").className.split(/\s+/);
    expect(classes).toContain("bg-transparent");
    expect(classes).toContain("uppercase");
    expect(classes.some((c) => /^bg-(primary|secondary|destructive)/.test(c))).toBe(false);
  });

  it("the card renders as a section with a rule under its header", () => {
    const { container } = render(
      <Card>
        <CardHeader>
          <CardTitle>Label</CardTitle>
        </CardHeader>
      </Card>
    );
    expect(container.querySelector("section[data-slot=card]")).not.toBeNull();
    expect(container.querySelector("[data-slot=card-header]")?.className).toContain("border-b");
  });

  it("the skeleton is a rule that draws in, with no pulse", () => {
    const { container } = render(<Skeleton className="h-6" />);
    expect(container.innerHTML).not.toContain("animate-pulse");
    expect(container.querySelector(".m-draw-rule")).not.toBeNull();
  });

  it("the progress keeps its value contract", () => {
    const { getByRole, rerender } = render(<Progress value={150} />);
    expect(getByRole("progressbar").getAttribute("aria-valuenow")).toBe("100");
    rerender(<Progress />);
    expect(getByRole("progressbar").getAttribute("aria-valuenow")).toBeNull();
  });

  it("the dialog closes with the word close, not an icon", () => {
    render(
      <Dialog open>
        <DialogContent>
          <DialogTitle>T</DialogTitle>
          <DialogDescription>D</DialogDescription>
        </DialogContent>
      </Dialog>
    );
    const close = document.body.querySelector("[data-slot=dialog-close]");
    expect(close?.textContent).toBe("close");
    expect(document.body.querySelector("svg")).toBeNull();
  });
});
