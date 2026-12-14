// pnpm schema:receipt: writes public/schema/receipt.v1.json from ReceiptSchema. Run it after any change to
// lib/receipt/types.ts; the test in tests/lib/schema/receipt-json-schema.test.ts fails until the file matches.
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { receiptJsonSchemaText } from "@/lib/schema/receipt-json-schema";

const file = path.join(process.cwd(), "public/schema/receipt.v1.json");
mkdirSync(path.dirname(file), { recursive: true });
writeFileSync(file, receiptJsonSchemaText());
console.log(`wrote ${path.relative(process.cwd(), file)}`);
