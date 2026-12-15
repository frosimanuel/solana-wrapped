import { notFound } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input, InputLabel, InputMessage } from "@/components/ui/input";
import { Nav, NavItem, NavLink, NavList } from "@/components/ui/nav";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { BRAND_NAME } from "@/lib/content/brand";

// Dev-only gallery of the parts (docs/design/parts.md). 404 in production.
const rows = [
  { token: "WIF", date: "12 Mar 2026", amount: "4,812.50 USDC" },
  { token: "BONK", date: "02 Jun 2026", amount: "1,206.08 USDC" },
  { token: "POPCAT", date: "19 Sep 2026", amount: "377.41 USDC" },
] as const;

export default function PartsPage(): React.JSX.Element {
  if (process.env.NODE_ENV === "production") notFound();

  return (
    <main className="mx-auto flex w-full max-w-[640px] flex-col gap-16 px-6 pt-8 pb-32 md:px-12 lg:mx-0 lg:ml-12">
      <Nav aria-label="Primary">
        <NavList>
          <NavItem>
            <NavLink href="/" active>
              {BRAND_NAME}
            </NavLink>
          </NavItem>
          <NavItem>
            <NavLink href="/dev/parts">Method</NavLink>
          </NavItem>
          <NavItem>
            <NavLink href="/dev/parts">Sources</NavLink>
          </NavItem>
        </NavList>
      </Nav>

      <section className="flex flex-col gap-4">
        <h1 className="text-headline font-extrabold">Your year, one wallet.</h1>
        <p className="text-body text-ink-2">Paste an address. Nothing is signed and nothing leaves your wallet.</p>
      </section>

      <section className="flex flex-col gap-0 md:grid md:grid-cols-[160px_1fr] md:items-baseline md:gap-x-6">
        <InputLabel htmlFor="wallet">Wallet address</InputLabel>
        <div>
          <Input id="wallet" placeholder="7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU" autoComplete="off" spellCheck={false} />
          <InputMessage>
            Read-only, no signature. Or{" "}
            <Button variant="secondary" size="sm" className="text-meta font-normal normal-case">
              try the demo wallet
            </Button>
            .
          </InputMessage>
        </div>
        <div className="pt-6 md:col-start-2">
          <Button>See my year</Button>
        </div>
      </section>

      <Card>
        <CardHeader>
          <CardTitle>Biggest sells</CardTitle>
          <CardAction>
            <Badge variant="secondary">Estimated</Badge>
          </CardAction>
        </CardHeader>
        <CardContent>
          <p className="pt-4 text-display font-extrabold tabular-nums">6,396</p>
          <p className="pb-8 text-meta text-ink-2">USDC across your three biggest sells</p>
          <table className="w-full border-collapse text-body">
            <tbody>
              {rows.map((row, index) => (
                <tr key={row.token} className="border-b border-rule">
                  <td className="py-3 pr-4 font-semibold">{row.token}</td>
                  <td className="py-3 pr-4 text-ink-2">{row.date}</td>
                  <td className="py-3 text-right tabular-nums">
                    <span className={index === 0 ? "bg-accent pl-1" : undefined}>{row.amount}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
        <CardFooter>Proceeds in USD, cost basis FIFO, 2026 daily closes from the CoinGecko API.</CardFooter>
      </Card>

      <section className="flex flex-col gap-6">
        <div className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between text-meta text-ink-2">
            <span>Reading your trades</span>
            <span className="tabular-nums">64%</span>
          </div>
          <Progress aria-label="Reading your trades" value={64} />
        </div>
        <div className="flex flex-col gap-3">
          <span className="text-meta text-ink-2">Pricing 41 tokens</span>
          <Skeleton className="h-6 w-2/3" />
        </div>
      </section>

      <section>
        <Dialog>
          <DialogTrigger>How we count</DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>How we count</DialogTitle>
            </DialogHeader>
            <DialogDescription>
              Every sell is matched against your earliest buys first. Prices are daily closes from the CoinGecko API,
              so a number can be off by the move inside one day.
            </DialogDescription>
          </DialogContent>
        </Dialog>
      </section>
    </main>
  );
}
