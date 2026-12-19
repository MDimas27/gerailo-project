// Resolver halaman publik /t/:token (Fase 7): prefix `wrk_` → pelacakan Work
// Order; token 32-hex → halaman transaksi M8 existing (tidak berubah).
import { useParams } from "react-router";

import { TransactionPage } from "./transaction";
import { WorkOrderTrackingPage } from "./work-order-tracking";

export function PublicTokenPage() {
  const params = useParams<{ token: string }>();
  const token = params.token ?? "";

  if (token.startsWith("wrk_")) {
    return <WorkOrderTrackingPage />;
  }

  return <TransactionPage />;
}
