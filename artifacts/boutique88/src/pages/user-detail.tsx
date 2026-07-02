import { useState } from "react";
import { useRoute, Link } from "wouter";
import {
  useGetUser,
  useSendDiscountToUser,
  getGetUserQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowRight, User, ShoppingBag, Ticket, Gift } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const STATUS_MAP: Record<string, { label: string; color: string }> = {
  pending_payment: { label: "در انتظار پرداخت", color: "bg-yellow-500/20 text-yellow-400 border-yellow-400/30" },
  preparing: { label: "در حال آماده‌سازی", color: "bg-blue-500/20 text-blue-400 border-blue-400/30" },
  shipped: { label: "ارسال شده", color: "bg-green-500/20 text-green-400 border-green-400/30" },
};

export function UserDetailPage() {
  const [, params] = useRoute("/admin/users/:id");
  const id = Number(params?.id);
  const { toast } = useToast();
  const qc = useQueryClient();
  const { data: user, isLoading } = useGetUser(id, { query: { queryKey: getGetUserQueryKey(id), enabled: !!id } });
  const sendDiscount = useSendDiscountToUser();
  const [discountOpen, setDiscountOpen] = useState(false);
  const [discountForm, setDiscountForm] = useState({ type: "percentage", value: "" });

  function handleSendDiscount() {
    sendDiscount.mutate(
      { id, data: { type: discountForm.type as any, value: Number(discountForm.value) } },
      {
        onSuccess: () => {
          qc.invalidateQueries({ queryKey: getGetUserQueryKey(id) });
          setDiscountOpen(false);
          setDiscountForm({ type: "percentage", value: "" });
          toast({ title: "تخفیف ارسال شد" });
        },
      }
    );
  }

  if (isLoading) return <div className="space-y-4"><Skeleton className="h-8 w-48" /><Skeleton className="h-64 w-full" /></div>;
  if (!user) return <div className="text-center py-20 text-muted-foreground">کاربر یافت نشد</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/admin/users">
          <Button variant="ghost" size="sm" className="gap-1">
            <ArrowRight className="h-4 w-4" />
            بازگشت
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold">{user.name}</h1>
          <p className="text-muted-foreground text-sm" dir="ltr">{user.phone}</p>
        </div>
        <Button className="mr-auto gap-2" onClick={() => setDiscountOpen(true)}>
          <Gift className="h-4 w-4" />
          ارسال تخفیف
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {/* Stats */}
        {[
          { label: "تعداد سفارشات", value: user.totalOrders, icon: ShoppingBag },
          { label: "کل خرید", value: `${(user.totalSpent ?? 0).toLocaleString()} ت`, icon: User },
          { label: "تخفیف‌های دریافتی", value: (user.discounts || []).length, icon: Ticket },
        ].map((stat) => (
          <Card key={stat.label}>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="p-2 bg-primary/10 rounded-lg">
                <stat.icon className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">{stat.label}</p>
                <p className="text-xl font-bold">{stat.value}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {/* User Info */}
        <Card>
          <CardHeader><CardTitle className="text-base">اطلاعات شخصی</CardTitle></CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex justify-between"><span className="text-muted-foreground">نام:</span><span className="font-medium">{user.name}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">تلفن:</span><span className="font-medium" dir="ltr">{user.phone}</span></div>
            {user.email && <div className="flex justify-between"><span className="text-muted-foreground">ایمیل:</span><span className="font-medium">{user.email}</span></div>}
            <div className="flex justify-between"><span className="text-muted-foreground">آخرین سفارش:</span>
              <span className="font-medium">{user.lastOrderDate ? new Date(user.lastOrderDate).toLocaleDateString("fa-IR") : "—"}</span>
            </div>
            <div className="flex justify-between"><span className="text-muted-foreground">تاریخ عضویت:</span>
              <span className="font-medium">{new Date(user.createdAt).toLocaleDateString("fa-IR")}</span>
            </div>
          </CardContent>
        </Card>

        {/* Discounts */}
        <Card>
          <CardHeader><CardTitle className="text-base flex items-center gap-2"><Ticket className="h-4 w-4" />کدهای تخفیف</CardTitle></CardHeader>
          <CardContent>
            {(user.discounts || []).length === 0 ? (
              <p className="text-center text-muted-foreground py-6 text-sm">هیچ کد تخفیفی ندارد</p>
            ) : (
              <div className="space-y-2">
                {(user.discounts || []).map((d) => (
                  <div key={d.id} className="flex items-center justify-between p-2 rounded-lg bg-muted/50">
                    <div>
                      <span className="font-mono font-bold text-primary text-sm">{d.code}</span>
                      <p className="text-xs text-muted-foreground">
                        {d.type === "percentage" ? `${d.value}% تخفیف` : d.type === "fixed" ? `${d.value.toLocaleString()} تومان` : "ارسال رایگان"}
                      </p>
                    </div>
                    <Badge variant={d.usedAt ? "secondary" : "outline"} className="text-xs">
                      {d.usedAt ? "استفاده شده" : "فعال"}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Discount Modal */}
      <Dialog open={discountOpen} onOpenChange={setDiscountOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>ارسال تخفیف به {user.name}</DialogTitle></DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>نوع تخفیف</Label>
              <Select value={discountForm.type} onValueChange={(v) => setDiscountForm({ ...discountForm, type: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="percentage">درصدی</SelectItem>
                  <SelectItem value="fixed">مبلغ ثابت (تومان)</SelectItem>
                  <SelectItem value="free_shipping">ارسال رایگان</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {discountForm.type !== "free_shipping" && (
              <div className="space-y-2">
                <Label>مقدار</Label>
                <Input type="number" placeholder={discountForm.type === "percentage" ? "مثلا 20" : "مثلا 50000"} value={discountForm.value} onChange={(e) => setDiscountForm({ ...discountForm, value: e.target.value })} dir="ltr" />
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDiscountOpen(false)}>انصراف</Button>
            <Button onClick={handleSendDiscount} disabled={discountForm.type !== "free_shipping" && !discountForm.value}>ارسال</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
