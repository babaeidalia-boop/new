import { useState } from "react";
import { Link } from "wouter";
import { useListOrders, getListOrdersQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Search, Eye, ShoppingBag, Download } from "lucide-react";

const PAGE_SIZE = 20;

const STATUS_MAP: Record<string, { label: string; color: string }> = {
  pending_payment: { label: "در انتظار پرداخت", color: "bg-yellow-500/20 text-yellow-400 border-yellow-400/30" },
  processing: { label: "در حال پردازش", color: "bg-blue-500/20 text-blue-400 border-blue-400/30" },
  shipped: { label: "ارسال شده", color: "bg-green-500/20 text-green-400 border-green-400/30" },
  preparing: { label: "در حال آماده‌سازی", color: "bg-blue-500/20 text-blue-400 border-blue-400/30" },
};

export function OrdersPage() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(1);

  const params = {
    page,
    limit: PAGE_SIZE,
    ...(search ? { search } : {}),
    ...(status !== "all" ? { status } : {}),
    ...(dateFrom ? { dateFrom } : {}),
    ...(dateTo ? { dateTo } : {}),
  };

  const { data, isLoading } = useListOrders(params, {
    query: { queryKey: getListOrdersQueryKey(params) },
  });

  const totalPages = data?.totalPages || 1;

  function handleExport() {
    const qs = new URLSearchParams();
    if (status !== "all") qs.set("status", status);
    if (dateFrom) qs.set("dateFrom", dateFrom);
    if (dateTo) qs.set("dateTo", dateTo);
    window.open(`/api/orders/export?${qs.toString()}`, "_blank");
  }

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold">سفارشات</h1>
          <p className="text-muted-foreground text-sm">مدیریت و پیگیری سفارشات</p>
        </div>
        <Button variant="outline" size="sm" className="gap-2" onClick={handleExport}>
          <Download className="h-4 w-4" />
          خروجی CSV
        </Button>
      </div>

      {/* Filters */}
      <div className="sticky top-[64px] z-20 bg-background/95 backdrop-blur border border-border rounded-lg p-4 shadow-md">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="جستجو بر اساس شماره سفارش..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              className="pr-10"
            />
          </div>
          <Select value={status} onValueChange={(v) => { setStatus(v); setPage(1); }}>
            <SelectTrigger className="w-full sm:w-52">
              <SelectValue placeholder="وضعیت" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">همه وضعیت‌ها</SelectItem>
              <SelectItem value="pending_payment">در انتظار پرداخت</SelectItem>
              <SelectItem value="processing">در حال پردازش</SelectItem>
              <SelectItem value="shipped">ارسال شده</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 mt-3">
          <div className="flex items-center gap-2 flex-1">
            <span className="text-xs text-muted-foreground whitespace-nowrap">از تاریخ:</span>
            <Input
              type="date"
              value={dateFrom}
              onChange={(e) => { setDateFrom(e.target.value); setPage(1); }}
              className="h-8 text-sm"
              dir="ltr"
            />
          </div>
          <div className="flex items-center gap-2 flex-1">
            <span className="text-xs text-muted-foreground whitespace-nowrap">تا تاریخ:</span>
            <Input
              type="date"
              value={dateTo}
              onChange={(e) => { setDateTo(e.target.value); setPage(1); }}
              className="h-8 text-sm"
              dir="ltr"
            />
          </div>
          {(dateFrom || dateTo) && (
            <Button variant="ghost" size="sm" className="text-xs" onClick={() => { setDateFrom(""); setDateTo(""); }}>
              پاک کردن تاریخ
            </Button>
          )}
        </div>
      </div>

      {/* Orders Table */}
      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="space-y-2 p-4">
              {[...Array(8)].map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
            </div>
          ) : data?.items.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <ShoppingBag className="h-16 w-16 text-muted-foreground/30 mb-4" />
              <p className="text-muted-foreground">سفارشی یافت نشد</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/50">
                    <th className="px-4 py-3 text-right font-medium text-muted-foreground">شماره سفارش</th>
                    <th className="px-4 py-3 text-right font-medium text-muted-foreground">مشتری</th>
                    <th className="px-4 py-3 text-right font-medium text-muted-foreground">وضعیت</th>
                    <th className="px-4 py-3 text-right font-medium text-muted-foreground">مبلغ کل</th>
                    <th className="px-4 py-3 text-right font-medium text-muted-foreground">تاریخ</th>
                    <th className="px-4 py-3 text-right font-medium text-muted-foreground">عملیات</th>
                  </tr>
                </thead>
                <tbody>
                  {(data?.items || []).map((order) => {
                    const st = STATUS_MAP[order.status] || { label: order.status, color: "" };
                    return (
                      <tr key={order.id} className="border-b border-border hover:bg-muted/30 transition-colors">
                        <td className="px-4 py-3 font-mono font-medium">{order.orderNumber}</td>
                        <td className="px-4 py-3">
                          <div className="font-medium">{order.userName || "—"}</div>
                          <div className="text-xs text-muted-foreground">{order.userPhone}</div>
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant="outline" className={`text-xs ${st.color}`}>{st.label}</Badge>
                        </td>
                        <td className="px-4 py-3 font-bold">{order.total.toLocaleString()} ت</td>
                        <td className="px-4 py-3 text-muted-foreground text-xs">
                          {new Date(order.createdAt).toLocaleDateString("fa-IR")}
                        </td>
                        <td className="px-4 py-3">
                          <Link href={`/admin/orders/${order.id}`}>
                            <Button variant="outline" size="sm" className="gap-1 text-xs">
                              <Eye className="h-3 w-3" />
                              جزئیات
                            </Button>
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-2">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>قبلی</Button>
          {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => i + 1).map((p) => (
            <Button key={p} variant={p === page ? "default" : "outline"} size="sm" className="w-8 h-8 p-0" onClick={() => setPage(p)}>
              {p}
            </Button>
          ))}
          <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>بعدی</Button>
          <span className="text-sm text-muted-foreground">{data?.total} سفارش</span>
        </div>
      )}
    </div>
  );
}
