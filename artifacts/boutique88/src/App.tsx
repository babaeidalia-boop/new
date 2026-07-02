import { Switch, Route, Router as WouterRouter, Redirect } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import { AdminLayout } from "@/components/layout";
import { DashboardPage } from "@/pages/dashboard";
import { ProductsPage } from "@/pages/products";
import { ProductFormPage } from "@/pages/product-form";
import { CategoriesPage } from "@/pages/categories";
import { SizesPage } from "@/pages/sizes";
import { OrdersPage } from "@/pages/orders";
import { OrderDetailPage } from "@/pages/order-detail";
import { UsersPage } from "@/pages/users";
import { UserDetailPage } from "@/pages/user-detail";
import { LowStockPage } from "@/pages/low-stock";
import { DiscountsPage } from "@/pages/discounts";
import { useEffect } from "react";

const queryClient = new QueryClient();

function RtlSetup({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    document.documentElement.dir = "rtl";
    document.documentElement.lang = "fa";
    document.documentElement.classList.add("dark");
  }, []);
  return <>{children}</>;
}

function Router() {
  return (
    <Switch>
      <Route path="/">
        <Redirect to="/admin/dashboard" />
      </Route>
      <Route path="/admin/dashboard">
        <AdminLayout>
          <DashboardPage />
        </AdminLayout>
      </Route>
      <Route path="/admin/products/new">
        <AdminLayout>
          <ProductFormPage />
        </AdminLayout>
      </Route>
      <Route path="/admin/products/:id">
        <AdminLayout>
          <ProductFormPage />
        </AdminLayout>
      </Route>
      <Route path="/admin/products">
        <AdminLayout>
          <ProductsPage />
        </AdminLayout>
      </Route>
      <Route path="/admin/categories">
        <AdminLayout>
          <CategoriesPage />
        </AdminLayout>
      </Route>
      <Route path="/admin/sizes">
        <AdminLayout>
          <SizesPage />
        </AdminLayout>
      </Route>
      <Route path="/admin/orders/:id">
        <AdminLayout>
          <OrderDetailPage />
        </AdminLayout>
      </Route>
      <Route path="/admin/orders">
        <AdminLayout>
          <OrdersPage />
        </AdminLayout>
      </Route>
      <Route path="/admin/users/:id">
        <AdminLayout>
          <UserDetailPage />
        </AdminLayout>
      </Route>
      <Route path="/admin/users">
        <AdminLayout>
          <UsersPage />
        </AdminLayout>
      </Route>
      <Route path="/admin/low-stock">
        <AdminLayout>
          <LowStockPage />
        </AdminLayout>
      </Route>
      <Route path="/admin/discounts">
        <AdminLayout>
          <DiscountsPage />
        </AdminLayout>
      </Route>
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <RtlSetup>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Router />
          </WouterRouter>
        </RtlSetup>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
