import { Switch, Route, Router as WouterRouter, Redirect, useLocation } from "wouter";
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
import { LoginPage } from "@/pages/login";
import { AuthProvider, useAuth } from "@/lib/auth";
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

function ProtectedRoute({
  children,
  allowedRoles,
}: {
  children: React.ReactNode;
  allowedRoles?: string[];
}) {
  const { user, loading } = useAuth();
  const [, navigate] = useLocation();

  useEffect(() => {
    if (!loading && !user) navigate("/login");
  }, [user, loading, navigate]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="h-8 w-8 rounded-full border-2 border-amber-400 border-t-transparent animate-spin" />
      </div>
    );
  }

  if (!user) return null;

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 text-muted-foreground">
        <span className="text-4xl">🔒</span>
        <p>دسترسی به این صفحه مجاز نیست</p>
      </div>
    );
  }

  return <>{children}</>;
}

const SUPER = ["super_admin"];
const BOTH = ["super_admin", "order_admin"];

function Router() {
  return (
    <Switch>
      <Route path="/">
        <Redirect to="/admin/dashboard" />
      </Route>
      <Route path="/login">
        <LoginPage />
      </Route>
      <Route path="/admin/dashboard">
        <ProtectedRoute allowedRoles={BOTH}>
          <AdminLayout>
            <DashboardPage />
          </AdminLayout>
        </ProtectedRoute>
      </Route>
      <Route path="/admin/products/new">
        <ProtectedRoute allowedRoles={BOTH}>
          <AdminLayout>
            <ProductFormPage />
          </AdminLayout>
        </ProtectedRoute>
      </Route>
      <Route path="/admin/products/:id">
        <ProtectedRoute allowedRoles={BOTH}>
          <AdminLayout>
            <ProductFormPage />
          </AdminLayout>
        </ProtectedRoute>
      </Route>
      <Route path="/admin/products">
        <ProtectedRoute allowedRoles={BOTH}>
          <AdminLayout>
            <ProductsPage />
          </AdminLayout>
        </ProtectedRoute>
      </Route>
      <Route path="/admin/categories">
        <ProtectedRoute allowedRoles={SUPER}>
          <AdminLayout>
            <CategoriesPage />
          </AdminLayout>
        </ProtectedRoute>
      </Route>
      <Route path="/admin/sizes">
        <ProtectedRoute allowedRoles={SUPER}>
          <AdminLayout>
            <SizesPage />
          </AdminLayout>
        </ProtectedRoute>
      </Route>
      <Route path="/admin/orders/:id">
        <ProtectedRoute allowedRoles={BOTH}>
          <AdminLayout>
            <OrderDetailPage />
          </AdminLayout>
        </ProtectedRoute>
      </Route>
      <Route path="/admin/orders">
        <ProtectedRoute allowedRoles={BOTH}>
          <AdminLayout>
            <OrdersPage />
          </AdminLayout>
        </ProtectedRoute>
      </Route>
      <Route path="/admin/users/:id">
        <ProtectedRoute allowedRoles={SUPER}>
          <AdminLayout>
            <UserDetailPage />
          </AdminLayout>
        </ProtectedRoute>
      </Route>
      <Route path="/admin/users">
        <ProtectedRoute allowedRoles={SUPER}>
          <AdminLayout>
            <UsersPage />
          </AdminLayout>
        </ProtectedRoute>
      </Route>
      <Route path="/admin/low-stock">
        <ProtectedRoute allowedRoles={BOTH}>
          <AdminLayout>
            <LowStockPage />
          </AdminLayout>
        </ProtectedRoute>
      </Route>
      <Route path="/admin/discounts">
        <ProtectedRoute allowedRoles={SUPER}>
          <AdminLayout>
            <DiscountsPage />
          </AdminLayout>
        </ProtectedRoute>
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
          <AuthProvider>
            <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
              <Router />
            </WouterRouter>
          </AuthProvider>
        </RtlSetup>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
