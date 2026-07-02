import { useState } from "react";
import { useRoute, Link } from "wouter";
import {
  useGetOrder,
  useUpdateOrderStatus,
  getGetOrderQueryKey,
  getListOrdersQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowRight, Package, User, Truck, Clock } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const STATUS_MAP: Record<string, { label: string; color: string; icon: typeof Clock }> = {
  pending_payment: { label: "در انتظار پرداخت", color: "bg-yellow-500/20 text-yellow-400 border-yellow-400/30", icon: Clock },
  preparing: { label: "در حال آماده‌سازی", color: "bg-blue-500/20 text-blue-400 border-blue-400/30", icon: Package },
  shipped: { label: "ارسال شده", color: "bg-green-500/20 text-green-400 border-green-400/30", icon: Truck },
};

const NEXT_STATUS: Record<string, string> = {
  pending_payment: "preparing",
  preparing: "shipped",
};

export function OrderDetailPage() {
  const [, params] = useRoute("/admin/orders/:id");
  const id = Number(params?.id);
  const { toast } = useToast();
  const qc = useQueryClient();
  const { data: order, isLoading } = useGetOrder(id, { query: { queryKey: getGetOrderQueryKey(id), enabled: !!id } });
  const updateStatus = useUpdateOrderStatus();
  const [trackingCode, setTrackingCode] = useState("");
  const [newStatus, setNewStatus] = useState("");

  function handleStatusUpdate() {
    const statusToSet = newStatus || NEXT_STATUS[order?.status || ""];
    if (!statusToSet) return;
    if (statusToSet === "shipped" && !trackingCode.trim()) {
      toast({ title: "کد رهگیری الزامی است", variant: "destructive" });
      return;
    }
    updateStatus.mutate(
      {
        id,
        data: {
          status: statusToSet as any,
          trackingCode: statusToSet === "shipped" ? trackingCode : null,
        },
      },
      {
        onSuccess: () => {
          qc.invalidateQueries({ queryKey: getGetOrderQueryKey(id) });
          qc.invalidateQueries({ queryKey: getListOrdersQueryKey() });
          toast({ title: "وضعیت سفارش به‌روزرسانی شد" });
          setTrackingCode("");
          setNewStatus("");
        },
      }
    );
  }

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!order) return <div className="text-center py-20 text-muted-foreground">سفارش یافت نشد</div>;

  const st = STATUS_MAP[order.status] || { label: order.status, color: "", icon: Clock };
  const nextStatus = NEXT_STATUS[order.status];
  const nextStatusInfo = nextStatus ? STATUS_MAP[nextStatus] : null;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/admin/orders">
          <Button variant="ghost" size="sm" className="gap-1">
            <ArrowRight className="h-4 w-4" />
            بازگشت
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold">{order.orderNumber}</h1>
          <p className="text-muted-foreground text-sm">{new Date(order.createdAt).toLocaleDateString("fa-IR")}</p>
        </div>
        <Badge variant="outline" className={`mr-auto text-sm px-3 py-1 ${st.color}`}>{st.label}</Badge>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {/* Order Info */}
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Package className="h-4 w-4" />
              اقلام سفارش
            </CardTitle>
          </CardHeader>
          <CardContent>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="pb-2 text-right text-muted-foreground font-medium">محصول</th>
                  <th className="pb-2 text-right text-muted-foreground font-medium">رنگ/سایز</th>
                  <th className="pb-2 text-right text-muted-foreground font-medium">تعداد</th>
                  <th className="pb-2 text-right text-muted-foreground font-medium">قیمت</th>
                </tr>
              </thead>
              <tbody>
                {(order.items || []).map((item) => (
                  <tr key={item.id} className="border-b border-border/50 last:border-0">
                    <td className="py-3 font-medium">{item.productName}</td>
                    <td className="py-3 text-muted-foreground text-xs">
                      {[item.color, item.sizeName].filter(Boolean).join(" / ")}
                    </td>
                    <td className="py-3">{item.quantity}</td>
                    <td className="py-3 font-bold">{item.price.toLocaleString()} ت</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-border">
                  <td colSpan={3} className="pt-3 font-bold text-left text-muted-foreground">جمع کل</td>
                  <td className="pt-3 font-bold text-primary text-lg">{order.total.toLocaleString()} ت</td>
                </tr>
              </tfoot>
            </table>
          </CardContent>
        </Card>

        {/* Sidebar */}
        <div className="space-y-4">
          {/* Customer */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <User className="h-4 w-4" />
                اطلاعات مشتری
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div><span className="text-muted-foreground">نام: </span><span className="font-medium">{order.userName || "—"}</span></div>
              <div><span className="text-muted-foreground">تلفن: </span><span className="font-medium" dir="ltr">{order.userPhone || "—"}</span></div>
              {order.userId && (
                <Link href={`/admin/users/${order.userId}`}>
                  <Button variant="outline" size="sm" className="w-full mt-2 text-xs">مشاهده پروفایل</Button>
                </Link>
              )}
            </CardContent>
          </Card>

          {/* Tracking */}
          {order.trackingCode && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Truck className="h-4 w-4" />
                  کد رهگیری
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="font-mono font-bold text-primary text-lg">{order.trackingCode}</p>
              </CardContent>
            </Card>
          )}

          {/* Status Update */}
          {order.status !== "shipped" && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">تغییر وضعیت</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="space-y-2">
                  <Label>وضعیت جدید</Label>
                  <Select value={newStatus || (nextStatus || "")} onValueChange={setNewStatus}>
                    <SelectTrigger>
                      <SelectValue placeholder="انتخاب وضعیت" />
                    </SelectTrigger>
                    <SelectContent>
                      {nextStatus && (
                        <SelectItem value={nextStatus}>{STATUS_MAP[nextStatus]?.label}</SelectItem>
                      )}
                      {order.status === "pending_payment" && (
                        <SelectItem value="shipped">ارسال شده (مستقیم)</SelectItem>
                      )}
                    </SelectContent>
                  </Select>
                </div>
                {(newStatus === "shipped" || (!newStatus && nextStatus === "shipped")) && (
                  <div className="space-y-2">
                    <Label>کد رهگیری *</Label>
                    <Input
                      placeholder="کد رهگیری پست"
                      value={trackingCode}
                      onChange={(e) => setTrackingCode(e.target.value)}
                      dir="ltr"
                    />
                  </div>
                )}
                <Button className="w-full" onClick={handleStatusUpdate} disabled={updateStatus.isPending}>
                  {nextStatusInfo ? `انتقال به "${nextStatusInfo.label}"` : "به‌روزرسانی وضعیت"}
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
