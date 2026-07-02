import { ReactNode, useState } from "react";
import { Link, useLocation } from "wouter";
import { useGetCategoryTree } from "@workspace/api-client-react";
import {
  LayoutDashboard,
  Package,
  Tags,
  Ruler,
  ShoppingCart,
  Users,
  AlertTriangle,
  Ticket,
  LogOut,
  ChevronDown
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarProvider,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarGroupContent,
  SidebarMenuSub,
  SidebarMenuSubItem,
  SidebarMenuSubButton,
} from "@/components/ui/sidebar";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

const menuItems = [
  { icon: LayoutDashboard, label: "داشبورد", href: "/admin/dashboard" },
  { icon: Package, label: "محصولات", href: "/admin/products" },
  { icon: Tags, label: "دسته‌بندی‌ها", href: "/admin/categories" },
  { icon: Ruler, label: "سایزها", href: "/admin/sizes" },
  { icon: ShoppingCart, label: "سفارشات", href: "/admin/orders" },
  { icon: Users, label: "کاربران", href: "/admin/users" },
  { icon: AlertTriangle, label: "موجودی کم", href: "/admin/low-stock" },
  { icon: Ticket, label: "تخفیف‌ها", href: "/admin/discounts" },
];

export function AdminLayout({ children }: { children: ReactNode }) {
  const [location, navigate] = useLocation();
  const { data: categoryTree } = useGetCategoryTree();
  const [logoutOpen, setLogoutOpen] = useState(false);

  function handleLogout() {
    localStorage.removeItem("boutique88_session");
    navigate("/admin/dashboard");
    window.location.reload();
  }

  const currentLabel = menuItems.find(
    (i) => location === i.href || (location.startsWith(i.href + "/") && i.href !== "/admin/dashboard")
  )?.label || "داشبورد";

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full bg-background font-sans dark text-foreground dir-rtl">
        {/* Sidebar */}
        <Sidebar side="right" variant="sidebar" className="border-l border-border bg-sidebar h-screen sticky top-0">
          <SidebarHeader className="h-16 flex items-center px-6 border-b border-border">
            <h1 className="text-xl font-bold text-primary tracking-tight">Boutique88</h1>
          </SidebarHeader>
          <SidebarContent>
            <SidebarGroup>
              <SidebarGroupLabel>منوی اصلی</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {menuItems.map((item) => (
                    <SidebarMenuItem key={item.href}>
                      <SidebarMenuButton
                        asChild
                        isActive={location === item.href || (location.startsWith(item.href + "/") && item.href !== "/admin/dashboard")}
                        tooltip={item.label}
                      >
                        <Link href={item.href} className="flex items-center gap-3 w-full">
                          <item.icon className="h-5 w-5" />
                          <span>{item.label}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>

            <SidebarGroup className="mt-auto">
              <SidebarGroupLabel>دسته‌بندی‌های فروشگاه</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {categoryTree?.map((cat) => (
                    <Collapsible key={cat.id} defaultOpen className="group/collapsible">
                      <SidebarMenuItem>
                        <CollapsibleTrigger asChild>
                          <SidebarMenuButton className="flex w-full justify-between items-center">
                            <span>{cat.name}</span>
                            <ChevronDown className="h-4 w-4 transition-transform group-data-[state=open]/collapsible:rotate-180" />
                          </SidebarMenuButton>
                        </CollapsibleTrigger>
                        {cat.children && cat.children.length > 0 && (
                          <CollapsibleContent>
                            <SidebarMenuSub>
                              {cat.children.map((subCat) => (
                                <SidebarMenuSubItem key={subCat.id}>
                                  <SidebarMenuSubButton asChild>
                                    <Link href={`/admin/products?categoryId=${subCat.id}`}>{subCat.name}</Link>
                                  </SidebarMenuSubButton>
                                </SidebarMenuSubItem>
                              ))}
                            </SidebarMenuSub>
                          </CollapsibleContent>
                        )}
                      </SidebarMenuItem>
                    </Collapsible>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>

          <SidebarFooter className="border-t border-border p-4">
            <div className="flex items-center gap-3">
              <Avatar className="h-9 w-9 border border-border">
                <AvatarFallback className="bg-primary/20 text-primary text-xs font-bold">آدمین</AvatarFallback>
              </Avatar>
              <div className="flex flex-col flex-1 min-w-0">
                <span className="text-sm font-medium truncate">مدیر سیستم</span>
                <span className="text-xs text-muted-foreground truncate">admin@boutique88.ir</span>
              </div>
              <button
                className="text-muted-foreground hover:text-destructive transition-colors p-1.5 rounded-md hover:bg-destructive/10"
                onClick={() => setLogoutOpen(true)}
                title="خروج از حساب"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </SidebarFooter>
        </Sidebar>

        {/* Main Content */}
        <div className="flex-1 flex flex-col min-w-0">
          <header className="h-16 flex items-center justify-between px-6 border-b border-border bg-card sticky top-0 z-10">
            <div className="flex items-center gap-4">
              <h2 className="text-lg font-medium hidden sm:block">{currentLabel}</h2>
            </div>
          </header>
          <main className="flex-1 p-6 overflow-auto">
            {children}
          </main>
        </div>
      </div>

      {/* Logout confirmation */}
      <AlertDialog open={logoutOpen} onOpenChange={setLogoutOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>خروج از حساب</AlertDialogTitle>
            <AlertDialogDescription>آیا می‌خواهید از پنل مدیریت خارج شوید؟</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>انصراف</AlertDialogCancel>
            <AlertDialogAction onClick={handleLogout} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              خروج
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </SidebarProvider>
  );
}
