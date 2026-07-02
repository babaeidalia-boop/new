import { ReactNode, useState } from "react";
import { Link, useLocation } from "wouter";
import { useGetCategoryTree } from "@workspace/api-client-react";
import { useAuth } from "@/lib/auth";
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
  ChevronDown,
  ShieldCheck,
  UserCog,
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
import { Badge } from "@/components/ui/badge";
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

const ALL_MENU = [
  { icon: LayoutDashboard, label: "داشبورد", href: "/admin/dashboard", roles: ["super_admin", "order_admin"] },
  { icon: Package, label: "محصولات", href: "/admin/products", roles: ["super_admin", "order_admin"] },
  { icon: Tags, label: "دسته‌بندی‌ها", href: "/admin/categories", roles: ["super_admin"] },
  { icon: Ruler, label: "سایزها", href: "/admin/sizes", roles: ["super_admin"] },
  { icon: ShoppingCart, label: "سفارشات", href: "/admin/orders", roles: ["super_admin", "order_admin"] },
  { icon: Users, label: "کاربران", href: "/admin/users", roles: ["super_admin"] },
  { icon: AlertTriangle, label: "موجودی کم", href: "/admin/low-stock", roles: ["super_admin", "order_admin"] },
  { icon: Ticket, label: "تخفیف‌ها", href: "/admin/discounts", roles: ["super_admin"] },
];

const ROLE_BADGE: Record<string, { label: string; icon: typeof ShieldCheck; color: string }> = {
  super_admin: { label: "سوپر ادمین", icon: ShieldCheck, color: "text-amber-400 border-amber-400/30 bg-amber-400/10" },
  order_admin: { label: "مدیر سفارش", icon: UserCog, color: "text-blue-400 border-blue-400/30 bg-blue-400/10" },
};

export function AdminLayout({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const { data: categoryTree } = useGetCategoryTree();
  const { user, logout } = useAuth();
  const [logoutOpen, setLogoutOpen] = useState(false);

  const menuItems = ALL_MENU.filter((i) => !user || i.roles.includes(user.role));

  const currentLabel = menuItems.find(
    (i) => location === i.href || (location.startsWith(i.href + "/") && i.href !== "/admin/dashboard")
  )?.label || "داشبورد";

  const roleMeta = user ? ROLE_BADGE[user.role] : null;

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full bg-background font-sans dark text-foreground dir-rtl">
        {/* Sidebar */}
        <Sidebar side="right" variant="sidebar" className="border-l border-border bg-sidebar h-screen sticky top-0">
          <SidebarHeader className="h-16 flex items-center px-6 border-b border-border">
            <h1 className="text-xl font-bold text-amber-400 tracking-tight">Boutique88</h1>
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
              <Avatar className="h-9 w-9 border border-border flex-shrink-0">
                <AvatarFallback className="bg-amber-500/20 text-amber-400 text-xs font-bold">
                  {user?.name?.charAt(0) || "؟"}
                </AvatarFallback>
              </Avatar>
              <div className="flex flex-col flex-1 min-w-0">
                <span className="text-sm font-medium truncate">{user?.name || "—"}</span>
                {roleMeta && (
                  <Badge variant="outline" className={`text-xs w-fit mt-0.5 px-1.5 py-0 h-4 ${roleMeta.color}`}>
                    {roleMeta.label}
                  </Badge>
                )}
              </div>
              <button
                className="text-muted-foreground hover:text-destructive transition-colors p-1.5 rounded-md hover:bg-destructive/10 flex-shrink-0"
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
            <AlertDialogAction
              onClick={() => { setLogoutOpen(false); logout(); }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              خروج
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </SidebarProvider>
  );
}
