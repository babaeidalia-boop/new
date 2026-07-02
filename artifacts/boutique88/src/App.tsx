import { Switch, Route, Router as WouterRouter, Redirect } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import { AdminLayout } from "@/components/layout";
import { DashboardPage } from "@/pages/dashboard";
import { useEffect } from "react";

const queryClient = new QueryClient();

// Add dir="rtl" to document root
function RtlSetup({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    document.documentElement.dir = "rtl";
    document.documentElement.lang = "fa";
    document.documentElement.classList.add("dark"); // Force dark mode for this theme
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
      {/* Fallback for unbuilt pages */}
      <Route path="/admin/:page*">
        <AdminLayout>
          <div className="flex flex-col items-center justify-center h-[50vh] text-center">
            <h2 className="text-2xl font-bold mb-2">در حال ساخت</h2>
            <p className="text-muted-foreground">این صفحه به زودی آماده می‌شود.</p>
          </div>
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
