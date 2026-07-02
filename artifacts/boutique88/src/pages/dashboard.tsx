import { useGetDashboardSummary, useGetTopProducts, useGetCategoryBreakdown, useGetDashboardSales } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { Package, ShoppingCart, Users, DollarSign, AlertTriangle } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useState } from "react";

const COLORS = ['hsl(var(--chart-1))', 'hsl(var(--chart-2))', 'hsl(var(--chart-3))', 'hsl(var(--chart-4))', 'hsl(var(--chart-5))'];

export function DashboardPage() {
  const { data: summary, isLoading: isLoadingSummary } = useGetDashboardSummary();
  const { data: topProducts, isLoading: isLoadingTopProducts } = useGetTopProducts();
  const { data: categoryBreakdown, isLoading: isLoadingCategoryBreakdown } = useGetCategoryBreakdown();
  
  const [salesPeriod, setSalesPeriod] = useState<"daily" | "monthly" | "yearly">("monthly");
  const { data: sales, isLoading: isLoadingSales } = useGetDashboardSales({ period: salesPeriod }, { query: { queryKey: ["sales", salesPeriod] } });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">داشبورد</h1>
          <p className="text-muted-foreground mt-1">نمای کلی وضعیت فروشگاه Boutique88</p>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">درآمد کل</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {isLoadingSummary ? <Skeleton className="h-8 w-32" /> : (
              <>
                <div className="text-2xl font-bold">{(summary?.totalRevenue || 0).toLocaleString()} تومان</div>
                <p className="text-xs text-muted-foreground mt-1">
                  {summary?.revenueGrowth ? (
                    <span className={summary.revenueGrowth > 0 ? "text-green-500" : "text-red-500"}>
                      {summary.revenueGrowth > 0 ? "+" : ""}{summary.revenueGrowth}%
                    </span>
                  ) : "0%"} نسبت به دوره قبل
                </p>
              </>
            )}
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">سفارشات</CardTitle>
            <ShoppingCart className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {isLoadingSummary ? <Skeleton className="h-8 w-32" /> : (
              <>
                <div className="text-2xl font-bold">{summary?.totalOrders || 0}</div>
                <p className="text-xs text-muted-foreground mt-1">
                  {summary?.pendingOrders || 0} سفارش در انتظار
                </p>
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">مشتریان</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {isLoadingSummary ? <Skeleton className="h-8 w-32" /> : (
              <div className="text-2xl font-bold">{summary?.totalUsers || 0}</div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-destructive">موجودی کم</CardTitle>
            <AlertTriangle className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            {isLoadingSummary ? <Skeleton className="h-8 w-32" /> : (
              <div className="text-2xl font-bold text-destructive">{summary?.lowStockCount || 0}</div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 grid-cols-1 md:grid-cols-2 lg:grid-cols-7">
        {/* Sales Chart */}
        <Card className="col-span-1 lg:col-span-4">
          <CardHeader>
            <CardTitle>نمودار فروش</CardTitle>
            <CardDescription>روند فروش و سفارشات در دوره‌های زمانی</CardDescription>
          </CardHeader>
          <CardContent className="pl-2">
            <Tabs defaultValue="monthly" onValueChange={(v) => setSalesPeriod(v as any)}>
              <TabsList className="mb-4">
                <TabsTrigger value="daily">روزانه</TabsTrigger>
                <TabsTrigger value="monthly">ماهانه</TabsTrigger>
                <TabsTrigger value="yearly">سالانه</TabsTrigger>
              </TabsList>
              <TabsContent value={salesPeriod} className="h-[300px]">
                {isLoadingSales ? (
                  <Skeleton className="h-full w-full" />
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={sales || []}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                      <XAxis dataKey="label" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} />
                      <YAxis yAxisId="left" stroke="hsl(var(--muted-foreground))" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `${value.toLocaleString()}`} />
                      <YAxis yAxisId="right" orientation="right" stroke="hsl(var(--chart-2))" fontSize={12} tickLine={false} axisLine={false} />
                      <RechartsTooltip 
                        contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', color: 'hsl(var(--foreground))' }}
                        formatter={(value: number, name: string) => [value.toLocaleString(), name === 'revenue' ? 'درآمد (تومان)' : 'سفارشات']}
                      />
                      <Line yAxisId="left" type="monotone" dataKey="revenue" stroke="hsl(var(--chart-1))" strokeWidth={2} activeDot={{ r: 8 }} name="revenue" />
                      <Line yAxisId="right" type="monotone" dataKey="orders" stroke="hsl(var(--chart-2))" strokeWidth={2} name="orders" />
                    </LineChart>
                  </ResponsiveContainer>
                )}
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        {/* Category Breakdown */}
        <Card className="col-span-1 lg:col-span-3">
          <CardHeader>
            <CardTitle>فروش بر اساس دسته‌بندی</CardTitle>
            <CardDescription>سهم هر دسته از کل درآمد</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoadingCategoryBreakdown ? (
              <Skeleton className="h-[300px] w-full" />
            ) : (
              <div className="h-[300px] flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryBreakdown || []}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="revenue"
                      nameKey="categoryName"
                    >
                      {(categoryBreakdown || []).map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <RechartsTooltip 
                      contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', color: 'hsl(var(--foreground))' }}
                      formatter={(value: number) => [`${value.toLocaleString()} تومان`]}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
            <div className="mt-4 flex flex-wrap gap-2 justify-center">
              {(categoryBreakdown || []).map((entry, index) => (
                <div key={entry.categoryName} className="flex items-center gap-1 text-xs">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                  <span>{entry.categoryName} ({entry.percentage}%)</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Top Products */}
        <Card className="col-span-1 md:col-span-2 lg:col-span-7">
          <CardHeader>
            <CardTitle>محصولات پرفروش</CardTitle>
            <CardDescription>محصولاتی که بیشترین درآمد را داشته‌اند</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoadingTopProducts ? (
              <Skeleton className="h-64 w-full" />
            ) : (
              <div className="space-y-4">
                {(topProducts || []).map((product, index) => (
                  <div key={product.productId} className="flex items-center justify-between border-b border-border pb-4 last:border-0 last:pb-0">
                    <div className="flex items-center gap-4">
                      <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">
                        {index + 1}
                      </div>
                      <div>
                        <p className="font-medium text-sm">{product.productName}</p>
                        <p className="text-xs text-muted-foreground">{product.totalSold} عدد فروخته شده</p>
                      </div>
                    </div>
                    <div className="font-bold text-sm">
                      {product.totalRevenue.toLocaleString()} تومان
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

      </div>
    </div>
  );
}
