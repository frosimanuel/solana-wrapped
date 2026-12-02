// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import * as React from "react";
import { afterEach, describe, expect, it } from "vitest";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input, InputLabel, InputMessage } from "@/components/ui/input";
import { Nav, NavItem, NavLink, NavList } from "@/components/ui/nav";
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Progress } from "@/components/ui/progress";

// @testing-library/user-event is not installed and no dependency may be added, so keys go through fireEvent.
afterEach(cleanup);

function Harness(): React.JSX.Element {
  return (
    <div>
      <Dialog>
        <DialogTrigger>open it</DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>How we count</DialogTitle>
          </DialogHeader>
          <DialogDescription>Earliest buys first.</DialogDescription>
          <Button>inside action</Button>
        </DialogContent>
      </Dialog>
      <button type="button">outside</button>
    </div>
  );
}

describe("dialog", () => {
  it("names itself, describes itself and has a real close button", () => {
    render(<Harness />);
    fireEvent.click(screen.getByText("open it"));
    const dialog = screen.getByRole("dialog");
    expect(dialog.getAttribute("aria-labelledby")).toBeTruthy();
    expect(dialog.getAttribute("aria-describedby")).toBeTruthy();
    expect(screen.getByRole("dialog", { name: "How we count" })).toBe(dialog);
    const close = screen.getByRole("button", { name: "close" });
    expect(close.tagName).toBe("BUTTON");
  });

  it("moves focus inside on open", () => {
    render(<Harness />);
    fireEvent.click(screen.getByText("open it"));
    const dialog = screen.getByRole("dialog");
    expect(dialog.contains(document.activeElement)).toBe(true);
  });

  it("traps focus: Tab from the last control wraps to the first, and outside focus is pulled back", () => {
    render(<Harness />);
    fireEvent.click(screen.getByText("open it"));
    const first = screen.getByRole("button", { name: "inside action" });
    const close = screen.getByRole("button", { name: "close" });
    close.focus();
    fireEvent.keyDown(close, { key: "Tab" });
    expect(document.activeElement).toBe(first);
    fireEvent.keyDown(first, { key: "Tab", shiftKey: true });
    expect(document.activeElement).toBe(close);
    screen.getByText("outside").focus();
    expect(screen.getByRole("dialog").contains(document.activeElement)).toBe(true);
  });

  it("closes on Escape and restores focus to the trigger", async () => {
    render(<Harness />);
    const trigger = screen.getByText("open it");
    trigger.focus();
    fireEvent.click(trigger);
    expect(screen.getByRole("dialog")).toBeTruthy();
    fireEvent.keyDown(document.activeElement ?? document.body, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    await waitFor(() => expect(document.activeElement).toBe(trigger));
  });

  it("closes with the close button and restores focus to the trigger", async () => {
    render(<Harness />);
    const trigger = screen.getByText("open it");
    trigger.focus();
    fireEvent.click(trigger);
    fireEvent.click(screen.getByRole("button", { name: "close" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    await waitFor(() => expect(document.activeElement).toBe(trigger));
  });
});

describe("sheet", () => {
  it("is a labelled, described dialog with a close word that returns focus", async () => {
    render(
      <Sheet>
        <SheetTrigger>menu</SheetTrigger>
        <SheetContent>
          <SheetTitle>Sources</SheetTitle>
          <SheetDescription>Where numbers come from.</SheetDescription>
        </SheetContent>
      </Sheet>,
    );
    const trigger = screen.getByText("menu");
    trigger.focus();
    fireEvent.click(trigger);
    const dialog = screen.getByRole("dialog", { name: "Sources" });
    expect(dialog.getAttribute("aria-describedby")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "close" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    await waitFor(() => expect(document.activeElement).toBe(trigger));
  });
});

describe("nav", () => {
  it("is a labelled nav landmark holding a list of links", () => {
    render(
      <Nav aria-label="Primary">
        <NavList>
          <NavItem>
            <NavLink href="/">Home</NavLink>
          </NavItem>
          <NavItem>
            <NavLink href="/method">Method</NavLink>
          </NavItem>
        </NavList>
      </Nav>,
    );
    const nav = screen.getByRole("navigation", { name: "Primary" });
    expect(nav.tagName).toBe("NAV");
    const list = screen.getByRole("list");
    expect(nav.contains(list)).toBe(true);
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    expect(screen.getAllByRole("link")).toHaveLength(2);
  });
});

describe("input", () => {
  it("has an associated visible label", () => {
    render(
      <div>
        <InputLabel htmlFor="wallet">Wallet address</InputLabel>
        <Input id="wallet" />
      </div>,
    );
    expect(screen.getByLabelText("Wallet address").tagName).toBe("INPUT");
  });

  it("links the error line with aria-describedby and flags aria-invalid", () => {
    render(
      <div>
        <InputLabel htmlFor="wallet">Wallet address</InputLabel>
        <Input id="wallet" aria-invalid="true" aria-describedby="wallet-error" />
        <InputMessage id="wallet-error">That is not a Solana address.</InputMessage>
      </div>,
    );
    const input = screen.getByLabelText("Wallet address");
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(input.getAttribute("aria-describedby")).toBe("wallet-error");
    expect(document.getElementById("wallet-error")?.textContent).toBe("That is not a Solana address.");
  });
});

describe("progress", () => {
  it("is a progressbar that needs a name from the caller and reports its value", () => {
    render(<Progress aria-label="Reading your trades" value={64} />);
    const bar = screen.getByRole("progressbar", { name: "Reading your trades" });
    expect(bar.getAttribute("aria-valuenow")).toBe("64");
  });
});
