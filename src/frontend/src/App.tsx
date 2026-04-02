import { Toaster } from "@/components/ui/sonner";
import {
  Outlet,
  RouterProvider,
  createRootRoute,
  createRoute,
  createRouter,
} from "@tanstack/react-router";
import Layout from "./components/Layout";
import Archive from "./pages/Archive";
import Backup from "./pages/Backup";
import Clients from "./pages/Clients";
import DailyEntry from "./pages/DailyEntry";
import Dashboard from "./pages/Dashboard";
import Invoices from "./pages/Invoices";
import PaymentLogs from "./pages/PaymentLogs";
import SlotTypes from "./pages/SlotTypes";

const rootRoute = createRootRoute({
  component: () => <Outlet />,
});

const dashboardRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: () => (
    <Layout title="Dashboard">
      <Dashboard />
    </Layout>
  ),
});

const dailyEntryRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/daily-entry",
  component: () => (
    <Layout title="Daily Entry">
      <DailyEntry />
    </Layout>
  ),
});

const paymentLogsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/payment-logs",
  component: () => (
    <Layout title="Payment Logs">
      <PaymentLogs />
    </Layout>
  ),
});

const invoicesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/invoices",
  component: () => (
    <Layout title="Invoice Generator">
      <Invoices />
    </Layout>
  ),
});

const clientsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/clients",
  component: () => (
    <Layout title="Clients">
      <Clients />
    </Layout>
  ),
});

const slotTypesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/slot-types",
  component: () => (
    <Layout title="Slot Types">
      <SlotTypes />
    </Layout>
  ),
});

const archiveRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/archive",
  component: () => (
    <Layout title="Archive">
      <Archive />
    </Layout>
  ),
});

const backupRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/backup",
  component: () => (
    <Layout title="Backup">
      <Backup />
    </Layout>
  ),
});

const routeTree = rootRoute.addChildren([
  dashboardRoute,
  dailyEntryRoute,
  paymentLogsRoute,
  invoicesRoute,
  clientsRoute,
  slotTypesRoute,
  archiveRoute,
  backupRoute,
]);

const router = createRouter({ routeTree });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

export default function App() {
  return (
    <>
      <RouterProvider router={router} />
      <Toaster position="top-right" richColors />
    </>
  );
}
