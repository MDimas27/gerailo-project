import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Navigate, RouterProvider, createBrowserRouter } from "react-router";

import { AdminParserPage } from "./routes/admin-parser.js";
import { CustomerDetailPage } from "./routes/customers-detail.js";
import { CustomersPage } from "./routes/customers.js";
import { AuthPage } from "./routes/auth.js";
import { AuthCallbackPage } from "./routes/auth-callback.js";
import { HomePage } from "./routes/home.js";
import { LegalPage, NotFoundPage } from "./routes/legal.js";
import { OnboardingPage } from "./routes/onboarding.js";
import { OrderDetailPage } from "./routes/orders-detail.js";
import { OrderNewPage } from "./routes/orders-new.js";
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
import { TransactionPage } from "./routes/transaction.js";
import { StockAdjustPage } from "./routes/stock-adjust.js";
import { StockPage } from "./routes/stock.js";
import { AuthProvider, RequireAuth } from "./lib/auth.js";
import "./index.css";

const queryClient = new QueryClient();

const router = createBrowserRouter([
  {
    path: "/",
    element: (
      <RequireAuth>
        <HomePage />
      </RequireAuth>
    ),
  },
  { path: "/auth/login", element: <AuthPage mode="login" /> },
  { path: "/auth/register", element: <AuthPage mode="register" /> },
  { path: "/auth/callback", element: <AuthCallbackPage /> },
  {
    path: "/onboarding",
    element: (
      <RequireAuth>
        <OnboardingPage />
      </RequireAuth>
    ),
  },
  {
    path: "/admin/parser",
    element: (
      <RequireAuth>
        <AdminParserPage />
      </RequireAuth>
    ),
  },
  {
    path: "/share",
    element: (
      <RequireAuth>
        <SharePage />
      </RequireAuth>
    ),
  },
  {
    path: "/tes-smart-paste",
    element: (
      <RequireAuth>
        <Navigate to="/paste" replace />
      </RequireAuth>
    ),
  },
  {
    path: "/paste",
    element: (
      <RequireAuth>
        <PastePage />
      </RequireAuth>
    ),
  },
  {
    path: "/paste/confirm",
    element: (
      <RequireAuth>
        <PasteConfirmPage />
      </RequireAuth>
    ),
  },
  {
    path: "/orders",
    element: (
      <RequireAuth>
        <OrdersPage />
      </RequireAuth>
    ),
  },
  {
    path: "/orders/new",
    element: (
      <RequireAuth>
        <OrderNewPage />
      </RequireAuth>
    ),
  },
  {
    path: "/orders/:id",
    element: (
      <RequireAuth>
        <OrderDetailPage />
      </RequireAuth>
    ),
  },
  {
    path: "/products",
    element: (
      <RequireAuth>
        <ProductsPage />
      </RequireAuth>
    ),
  },
  {
    path: "/products/new",
    element: (
      <RequireAuth>
        <ProductFormPage mode="create" />
      </RequireAuth>
    ),
  },
  {
    path: "/products/:id/edit",
    element: (
      <RequireAuth>
        <ProductFormPage mode="edit" />
      </RequireAuth>
    ),
  },
  {
    path: "/customers",
    element: (
      <RequireAuth>
        <CustomersPage />
      </RequireAuth>
    ),
  },
  {
    path: "/customers/:id",
    element: (
      <RequireAuth>
        <CustomerDetailPage />
      </RequireAuth>
    ),
  },
  {
    path: "/stock",
    element: (
      <RequireAuth>
        <StockPage />
      </RequireAuth>
    ),
  },
  {
    path: "/stock/adjust",
    element: (
      <RequireAuth>
        <StockAdjustPage />
      </RequireAuth>
    ),
  },
  {
    path: "/reports/daily",
    element: (
      <RequireAuth>
        <ReportsDailyPage />
      </RequireAuth>
    ),
  },
  {
    path: "/reports/pnl",
    element: (
      <RequireAuth>
        <ReportsPnlPage />
      </RequireAuth>
    ),
  },
  {
    path: "/reports/cashflow",
    element: (
      <RequireAuth>
        <ReportsCashflowPage />
      </RequireAuth>
    ),
  },
  {
    path: "/reports/receivables",
    element: (
      <RequireAuth>
        <ReportsReceivablesPage />
      </RequireAuth>
    ),
  },
  {
    // M8 Task 10: pengaturan identitas toko & rekening halaman pembeli.
    path: "/settings",
    element: (
      <RequireAuth>
        <SettingsPage />
      </RequireAuth>
    ),
  },
  {
    // M8: halaman pembeli publik ber-token — TANPA RequireAuth (rules/00 §13).
    path: "/t/:token",
    element: <TransactionPage />,
  },
  {
    path: "/privasi",
    element: (
      <LegalPage
        title="Kebijakan Privasi"
        description="Kami memakai data usahamu hanya untuk menjalankan layanan Gerailo, sesuai UU PDP No. 27/2022."
      />
    ),
  },
  {
    path: "/syarat",
    element: (
      <LegalPage
        title="Syarat Layanan"
        description="Ketentuan penggunaan Gerailo untuk penjual UMKM, termasuk batas paket dan tanggung jawab data."
      />
    ),
  },
  { path: "*", element: <NotFoundPage /> },
]);

const rootElement = document.getElementById("root");

if (!rootElement) {
  throw new Error("Elemen #root tidak ditemukan");
}

createRoot(rootElement).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <RouterProvider router={router} />
      </AuthProvider>
    </QueryClientProvider>
  </StrictMode>,
);
