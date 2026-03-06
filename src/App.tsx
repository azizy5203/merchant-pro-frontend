import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  Outlet,
} from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthProvider } from "@/contexts/AuthContext";
import { Toaster } from "@/components/ui/toaster";
import { Layout } from "@/components/shared/Layout";
import { ProtectedRoute } from "@/components/shared/ProtectedRoute";
import { PermissionRoute } from "@/components/shared/PermissionRoute";

// Pages
import { LoginPage } from "@/pages/auth/LoginPage";
import { DashboardPage } from "@/pages/dashboard/DashboardPage";
import { ProductsPage } from "@/pages/products/ProductsPage";
import { CategoriesPage } from "@/pages/categories/CategoriesPage";
import { UnitsPage } from "@/pages/units/UnitsPage";
import { WarehousesPage } from "@/pages/warehouses/WarehousesPage";
import { ClientsPage } from "@/pages/clients/ClientsPage";
import { SuppliersPage } from "@/pages/suppliers/SuppliersPage";
import { InvoicesPage } from "@/pages/invoices/InvoicesPage";
import { PurchasesPage } from "@/pages/purchases/PurchasesPage";
import { DisbursementsPage } from "@/pages/disbursements/DisbursementsPage";
import { ReportsPage } from "@/pages/reports/ReportsPage";
import { UsersPage } from "@/pages/users/UsersPage";
import { RolesPage } from "@/pages/roles/RolesPage";
import { AuditLogPage } from "@/pages/audit-logs/AuditLogPage";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 1000 * 60 * 5, // 5 mins
    },
  },
});

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route
              path="/login"
              element={<LoginPage />}
            />

            {/* Application Shell */}
            <Route element={<ProtectedRoute />}>
              <Route
                element={
                  <Layout>
                    <Outlet />
                  </Layout>
                }>
                <Route
                  index
                  element={
                    <PermissionRoute module="dashboard">
                      <DashboardPage />
                    </PermissionRoute>
                  }
                />
                <Route
                  path="products"
                  element={
                    <PermissionRoute module="products">
                      <ProductsPage />
                    </PermissionRoute>
                  }
                />
                <Route
                  path="categories"
                  element={
                    <PermissionRoute module="categories">
                      <CategoriesPage />
                    </PermissionRoute>
                  }
                />
                <Route
                  path="units"
                  element={
                    <PermissionRoute module="units">
                      <UnitsPage />
                    </PermissionRoute>
                  }
                />
                <Route
                  path="warehouses"
                  element={
                    <PermissionRoute module="warehouses">
                      <WarehousesPage />
                    </PermissionRoute>
                  }
                />
                <Route
                  path="clients"
                  element={
                    <PermissionRoute module="clients">
                      <ClientsPage />
                    </PermissionRoute>
                  }
                />
                <Route
                  path="suppliers"
                  element={
                    <PermissionRoute module="suppliers">
                      <SuppliersPage />
                    </PermissionRoute>
                  }
                />
                <Route
                  path="invoices"
                  element={
                    <PermissionRoute module="invoices">
                      <InvoicesPage />
                    </PermissionRoute>
                  }
                />
                <Route
                  path="purchases"
                  element={
                    <PermissionRoute module="purchases">
                      <PurchasesPage />
                    </PermissionRoute>
                  }
                />
                <Route
                  path="disbursements"
                  element={
                    <PermissionRoute module="disbursements">
                      <DisbursementsPage />
                    </PermissionRoute>
                  }
                />
                <Route
                  path="reports"
                  element={
                    <PermissionRoute module="reports">
                      <ReportsPage />
                    </PermissionRoute>
                  }
                />
                <Route
                  path="users"
                  element={
                    <PermissionRoute module="users">
                      <UsersPage />
                    </PermissionRoute>
                  }
                />
                <Route
                  path="roles"
                  element={
                    <PermissionRoute module="roles">
                      <RolesPage />
                    </PermissionRoute>
                  }
                />
                <Route
                  path="audit-log"
                  element={
                    <PermissionRoute module="auditLogs">
                      <AuditLogPage />
                    </PermissionRoute>
                  }
                />
              </Route>
            </Route>

            {/* Fallback */}
            <Route
              path="*"
              element={
                <Navigate
                  to="/"
                  replace
                />
              }
            />
          </Routes>
        </BrowserRouter>
        <Toaster />
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
