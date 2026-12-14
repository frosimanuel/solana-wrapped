import type { DemoPick } from "@/components/landing/demo-wallets";
import { DEMO_POOL } from "@/lib/report/demo-pool";

/** A DemoPick per pool entry, as `servedDemoPool` would give them with every fixture present and personas agreeing. */
export function poolPicks(): readonly DemoPick[] {
  return DEMO_POOL.map((entry) => ({
    address: entry.address,
    title: `Title of ${entry.persona}`,
    line: entry.line,
    featured: entry.featured,
  }));
}
