import { permanentRedirect } from "next/navigation";
import { EXAMPLE_RECEIPT_HREF } from "@/lib/slides/demo-receipt";

/**
 * `/receipt`: a short, memorable door to the example wallet's receipt, linked from the landing's discovery row. It is a
 * redirect and not a `/w/` link on the landing because every `/w/` link there must be a bare pool wallet (D-085, prod
 * honesty check 2).
 */
export default function ReceiptShortcut(): never {
  permanentRedirect(EXAMPLE_RECEIPT_HREF);
}
