import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Navigate, Outlet, RouterProvider, createBrowserRouter } from "react-router";

import { AdminParserPage } from "./routes/admin-parser.js";
import { AdminBillingPage } from "./routes/admin-billing.js";
import { MulaiPage } from "./routes/mulai.js";
import { CustomerDetailPage } from "./routes/customers-detail.js";
import { CustomersPage } from "./routes/customers.js";
import { AuthPage } from "./routes/auth.js";
import { AuthCallbackPage } from "./routes/auth-callback.js";
import { AuthVerifyPage } from "./routes/auth-verify.js";
import { OnboardingCepatPage } from "./routes/onboarding-cepat.js";
import { HomePage } from "./routes/home.js";
import { KatalogTokoPage } from "./routes/katalog-toko.js";
import { LegalPage, NotFoundPage } from "./routes/legal.js";
import { OnboardingPage } from "./routes/onboarding.js";
import { OrderDetailPage } from "./routes/orders-detail.js";
import { OrderNewPage } from "./routes/orders-new.js";
import { WorkOrderDetailPage } from "./routes/work-order-detail.js";
import { WorkOrderNewPage } from "./routes/work-order-new.js";
import { OrdersPage } from "./routes/orders.js";
import { PasteConfirmPage } from "./routes/paste-confirm.js";
import { PastePage } from "./routes/paste.js";
import { ProductFormPage } from "./routes/product-form.js";
import { ProductsPage } from "./routes/products.js";
import { ReportsCashflowPage } from "./routes/reports-cashflow.js";
import { ReportsDailyPage } from "./routes/reports-daily.js";
import { ReportsPnlPage } from "./routes/reports-pnl.js";
import { ReportsReceivablesPage } from "./routes/reports-receivables.js";
import { SharePage } from "./routes/share.js";
import { SettingsPage } from "./routes/settings.js";
import { PublicTokenPage } from "./routes/public-token.js";
import { StockAdjustPage } from "./routes/stock-adjust.js";
import { StockPage } from "./routes/stock.js";
import { AppShell } from "./components/app-shell.js";
import { PembaruanAplikasi } from "./components/pembaruan-aplikasi.js";
import { AuthProvider, RequireAuth } from "./lib/auth.js";
import { mulaiPemantauPembaruan } from "./lib/pwa-update.js";
import { initSentry } from "./lib/sentry-init.js";
import * as Sentry from "@sentry/react";
import "./index.css";

const queryClient = new QueryClient();

// G1 AppShell (ACC PLAN W4-G1-APPSHELL): tiga grup route.
// (a) shell — 8 halaman level-atas seller (bottom-nav + sidebar);
// (b) RequireAuth tanpa shell — onboarding/admin/share/sub-halaman (header kembali);
// (c) publik — /t/:token (rules/00 §13), auth, legal, 404.
// Guard tiap route TIDAK berubah: hanya dibungkus ulang (catatan ACC 3b).
const router = createBrowserRouter([
  {
    element: (
      <RequireAuth>
        <AppShell />
      </RequireAuth>
    ),
    children: [
      { path: "/", element: <HomePage /> },
      { path: "/orders", element: <OrdersPage /> },
      { path: "/paste", element: <PastePage /> },
      { path: "/products", element: <ProductsPage /> },
      { path: "/customers", element: <CustomersPage /> },
      { path: "/stock", element: <StockPage /> },
      { path: "/reports/daily", element: <ReportsDailyPage /> },
      { path: "/settings", element: <SettingsPage /> },
    ],
  },
  {
    element: (
      <RequireAuth>
        <Outlet />
      </RequireAuth>
    ),
    children: [
      { path: "/onboarding", element: <OnboardingPage /> },
      { path: "/onboarding-cepat", element: <OnboardingCepatPage /> },
      { path: "/admin/parser", element: <AdminParserPage /> },
      { path: "/admin/billing", element: <AdminBillingPage /> },
      { path: "/share", element: <SharePage /> },
      { path: "/tes-smart-paste", element: <Navigate to="/paste" replace /> },
      { path: "/paste/confirm", element: <PasteConfirmPage /> },
      { path: "/orders/new", element: <OrderNewPage /> },
      { path: "/orders/:id", element: <OrderDetailPage /> },
      { path: "/work-orders/new", element: <WorkOrderNewPage /> },
      { path: "/work-orders/:id", element: <WorkOrderDetailPage /> },
      { path: "/products/new", element: <ProductFormPage mode="create" /> },
      { path: "/products/:id/edit", element: <ProductFormPage mode="edit" /> },
      { path: "/customers/:id", element: <CustomerDetailPage /> },
      { path: "/stock/adjust", element: <StockAdjustPage /> },
      { path: "/reports/pnl", element: <ReportsPnlPage /> },
      { path: "/reports/cashflow", element: <ReportsCashflowPage /> },
      { path: "/reports/receivables", element: <ReportsReceivablesPage /> },
    ],
  },
  { path: "/auth/login", element: <AuthPage mode="login" /> },
  { path: "/auth/register", element: <AuthPage mode="register" /> },
  { path: "/auth/verify", element: <AuthVerifyPage /> },
  { path: "/auth/callback", element: <AuthCallbackPage /> },
  {
    // Landing minimal (Task ④; statis, publik, tanpa query) + alias /daftar.
    path: "/mulai",
    element: <MulaiPage />,
  },
  { path: "/daftar", element: <Navigate to="/auth/register" replace /> },
  {
    // M8/M9/Work Order: halaman publik ber-token — TANPA RequireAuth
    // (rules/00 §13). Resolver prefix `wrk_` → Work Order; 32-hex → M8.
    path: "/t/:token",
    element: <PublicTokenPage />,
  },
  {
    // M9: katalog publik toko — TANPA RequireAuth (rules/00 §14).
    path: "/toko/:slug",
    element: <KatalogTokoPage />,
  },
  {
    path: "/privasi",
    element: <LegalPage route="privasi" />,
  },
  {
    path: "/syarat",
    element: <LegalPage route="syarat" />,
  },
  { path: "*", element: <NotFoundPage /> },
]);

const rootElement = document.getElementById("root");

if (!rootElement) {
  throw new Error("Elemen #root tidak ditemukan");
}

// Sentry (Task ⑧): no-op bila VITE_SENTRY_DSN kosong — tanpa PII, tanpa tracing.
initSentry(
  import.meta.env.VITE_SENTRY_DSN,
  (dsn) =>
    void Sentry.init({
      dsn,
      environment: import.meta.env.MODE,
      tracesSampleRate: 0,
    }),
);

createRoot(rootElement).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <RouterProvider router={router} />
        <PembaruanAplikasi />
      </AuthProvider>
    </QueryClientProvider>
  </StrictMode>,
);

// Micro-slice pwa-update (ACC 3 Des): cek update berkala + toast "Muat ulang".
mulaiPemantauPembaruan();
