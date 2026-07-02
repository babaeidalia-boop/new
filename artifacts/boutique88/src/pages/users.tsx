import { useState } from "react";
import { Link } from "wouter";
import {
  useListUsers,
  useSendDiscountToUser,
  getListUsersQueryKey,
  getGetUserQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Search, Eye, Users, Gift, Download, Send } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const PAGE_SIZE = 20;

export function UsersPage() {
  const { toast } = useToast();
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [inactiveDays, setInactiveDays] = useState("all");
  const [page, setPage] = useState(1);
  const [discountModal, setDiscountModal] = useState<{ id: number; name: string } | null>(null);
  const [discountForm, setDiscountForm] = useState({ type: "percentage", value: "" });
  const [bulkModal, setBulkModal] = useState(false);
  const [bulkForm, setBulkForm] = useState({ type: "percentage", value: "", inactiveDays: "30", percent: "100" });
  const [bulkSending, setBulkSending] = useState(false);

  const params = {
    page,
    limit: PAGE_SIZE,
    ...(search ? { search } : {}),
    ...(inactiveDays !== "all" ? { inactiveDays: Number(inactiveDays) } : {}),
  };

  const { data, isLoading } = useListUsers(params, {
    query: { queryKey: getListUsersQueryKey(params) },
  });

  const sendDiscount = useSendDiscountToUser();

  function handleSendDiscount() {
    if (!discountModal || !discountForm.value) return;
    sendDiscount.mutate(
      {
        id: discountModal.id,
        data: { type: discountForm.type as any, value: Number(discountForm.value) },
      },
      {
        onSuccess: () => {
          qc.invalidateQueries({ queryKey: getGetUserQueryKey(discountModal.id) });
          setDiscountModal(null);
          setDiscountForm({ type: "percentage", value: "" });
          toast({ title: `تخفیف برای ${discountModal.name} ارسال شد` });
        },
      }
    );
  }

  async function handleBulkDiscount() {
    if (!bulkForm.value) return;
    setBulkSending(true);
    try {
      const body: any = {
        type: bulkForm.type,
        value: Number(bulkForm.value),
        inactiveDays: bulkForm.inactiveDays ? Number(bulkForm.inactiveDays) : undefined,
        percent: Number(bulkForm.percent),
      };
      const r = await fetch("/api/users/bulk-discount", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(body),
      });
      const data = await r.json();
      if (r.ok) {
        toast({ title: `تخفیف برای ${data.sent} کاربر ارسال شد` });
        setBulkModal(false);
        setBulkForm({ type: "percentage", value: "", inactiveDays: "30", percent: "100" });
      } else {
        toast({ title: data.error || "خطا در ارسال", variant: "destructive" });
      }
    } catch {
      toast({ title: "خطا در ارسال", variant: "destructive" });
    } finally {
      setBulkSending(false);
    }
  }

  function handleExport() {
    const qs = new URLSearchParams();
    if (inactiveDays !== "all") qs.set("inactiveDays", inactiveDays);
    window.open(`/api/users/export?${qs.toString()}`, "_blank");
  }

  const totalPages = data?.totalPages || 1;

  const roleMap: Record<string, { label: string; color: string }> = {
    super_admin: { label: "سوپر ادمین", color: "bg-amber-500/20 text-amber-400 border-amber-400/30" },
    order_admin: { label: "مدیر سفارش", color: "bg-blue-500/20 text-blue-400 border-blue-400/30" },
    customer: { label: "مشتری", color: "bg-muted text-muted-foreground border-border" },
  };

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold">کاربران</h1>
          <p className="text-muted-foreground text-sm">مدیریت و مشاهده کاربران فروشگاه</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" className="gap-2" onClick={handleExport}>
            <Download className="h-4 w-4" />
            خروجی CSV
          </Button>
          <Button size="sm" className="gap-2 bg-amber-500 hover:bg-amber-600 text-white" onClick={() => setBulkModal(true)}>
            <Send className="h-4 w-4" />
            تخفیف انبوه
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="sticky top-[64px] z-20 bg-background/95 backdrop-blur border border-border rounded-lg p-4 shadow-md">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="جستجو با نام یا شماره موبایل..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              className="pr-10"
            />
          </div>
          <Select value={inactiveDays} onValueChange={(v) => { setInactiveDays(v); setPage(1); }}>
            <SelectTrigger className="w-full sm:w-60">
              <SelectValue placeholder="فیلتر کاربران غیرفعال" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">همه کاربران</SelectItem>
              <SelectItem value="30">غیرفعال ۳۰ روز اخیر</SelectItem>
              <SelectItem value="90">غیرفعال ۳ ماه اخیر</SelectItem>
              <SelectItem value="365">غیرفعال ۱ سال اخیر</SelectItem>
            </SelectContent>
          </Select>
        </div>
        {inactiveDays !== "all" && (
          <p className="text-xs text-amber-400 mt-2">
            نمایش کاربرانی که در {inactiveDays} روز گذشته سفارشی نداشته‌اند
          </p>
        )}
      </div>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="space-y-2 p-4">{[...Array(8)].map((_, i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
          ) : data?.items.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <Users className="h-16 w-16 text-muted-foreground/30 mb-4" />
              <p className="text-muted-foreground">کاربری یافت نشد</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/50">
                    <th className="px-4 py-3 text-right font-medium text-muted-foreground">نام</th>
                    <th className="px-4 py-3 text-right font-medium text-muted-foreground">تلفن</th>
                    <th className="px-4 py-3 text-right font-medium text-muted-foreground">نقش</th>
                    <th className="px-4 py-3 text-right font-medium text-muted-foreground">سفارشات</th>
                    <th className="px-4 py-3 text-right font-medium text-muted-foreground">خرید کل</th>
                    <th className="px-4 py-3 text-right font-medium text-muted-foreground">آخرین سفارش</th>
                    <th className="px-4 py-3 text-right font-medium text-muted-foreground">عملیات</th>
                  </tr>
                </thead>
                <tbody>
                  {(data?.items || []).map((user: any) => {
                    const r = roleMap[user.role] || { label: user.role, color: "" };
                    return (
                      <tr key={user.id} className="border-b border-border hover:bg-muted/30 transition-colors">
                        <td className="px-4 py-3">
                          <div className="font-medium">{user.name}</div>
                          {user.email && <div className="text-xs text-muted-foreground">{user.email}</div>}
                        </td>
                        <td className="px-4 py-3 font-mono text-sm" dir="ltr">{user.phone}</td>
                        <td className="px-4 py-3">
                          <Badge variant="outline" className={`text-xs ${r.color}`}>{r.label}</Badge>
                        </td>
                        <td className="px-4 py-3">{user.totalOrders}</td>
                        <td className="px-4 py-3 font-bold">{(user.totalSpent ?? 0).toLocaleString()} ت</td>
                        <td className="px-4 py-3 text-muted-foreground text-xs">
                          {user.lastOrderDate
                            ? new Date(user.lastOrderDate).toLocaleDateString("fa-IR")
                            : "—"}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex gap-1">
                            <Link href={`/admin/users/${user.id}`}>
                              <Button variant="outline" size="sm" className="gap-1 text-xs h-7">
                                <Eye className="h-3 w-3" />
                                پروفایل
                              </Button>
                            </Link>
                            <Button
                              variant="outline"
                              size="sm"
                              className="gap-1 text-xs h-7 hover:text-amber-400 hover:border-amber-400"
                              onClick={() => setDiscountModal({ id: user.id, name: user.name })}
                            >
                              <Gift className="h-3 w-3" />
                              تخفیف
                            </Button>
                          </div>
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
        <div className="flex items-center justify-center gap-2">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>قبلی</Button>
          {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => i + 1).map((p) => (
            <Button key={p} variant={p === page ? "default" : "outline"} size="sm" className="w-8 h-8 p-0" onClick={() => setPage(p)}>{p}</Button>
          ))}
          <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>بعدی</Button>
        </div>
      )}

      {/* Individual Discount Modal */}
      <Dialog open={!!discountModal} onOpenChange={() => setDiscountModal(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>ارسال تخفیف به {discountModal?.name}</DialogTitle>
          </DialogHeader>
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
                <Label>مقدار {discountForm.type === "percentage" ? "(%)" : "(تومان)"}</Label>
                <Input
                  type="number"
                  placeholder={discountForm.type === "percentage" ? "مثلا 20" : "مثلا 50000"}
                  value={discountForm.value}
                  onChange={(e) => setDiscountForm({ ...discountForm, value: e.target.value })}
                  dir="ltr"
                />
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDiscountModal(null)}>انصراف</Button>
            <Button
              className="bg-amber-500 hover:bg-amber-600 text-white"
              onClick={handleSendDiscount}
              disabled={discountForm.type !== "free_shipping" && !discountForm.value}
            >
              ارسال تخفیف
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Bulk Discount Modal */}
      <Dialog open={bulkModal} onOpenChange={setBulkModal}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>ارسال تخفیف انبوه</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-3 text-sm text-amber-400">
              کد تخفیف اختصاصی برای گروهی از کاربران غیرفعال ایجاد می‌شود
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>فیلتر غیرفعال</Label>
                <Select value={bulkForm.inactiveDays} onValueChange={(v) => setBulkForm({ ...bulkForm, inactiveDays: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">همه کاربران</SelectItem>
                    <SelectItem value="30">غیرفعال ۳۰ روز</SelectItem>
                    <SelectItem value="90">غیرفعال ۳ ماه</SelectItem>
                    <SelectItem value="365">غیرفعال ۱ سال</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>درصد کاربران هدف</Label>
                <Select value={bulkForm.percent} onValueChange={(v) => setBulkForm({ ...bulkForm, percent: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="100">همه (%۱۰۰)</SelectItem>
                    <SelectItem value="50">نصف (%۵۰)</SelectItem>
                    <SelectItem value="25">ربع (%۲۵)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>نوع تخفیف</Label>
                <Select value={bulkForm.type} onValueChange={(v) => setBulkForm({ ...bulkForm, type: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="percentage">درصدی</SelectItem>
                    <SelectItem value="fixed">مبلغ ثابت</SelectItem>
                    <SelectItem value="free_shipping">ارسال رایگان</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {bulkForm.type !== "free_shipping" && (
                <div className="space-y-2">
                  <Label>مقدار {bulkForm.type === "percentage" ? "(%)" : "(تومان)"}</Label>
                  <Input
                    type="number"
                    placeholder={bulkForm.type === "percentage" ? "مثلا 20" : "مثلا 50000"}
                    value={bulkForm.value}
                    onChange={(e) => setBulkForm({ ...bulkForm, value: e.target.value })}
                    dir="ltr"
                  />
                </div>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setBulkModal(false)}>انصراف</Button>
            <Button
              className="bg-amber-500 hover:bg-amber-600 text-white gap-2"
              onClick={handleBulkDiscount}
              disabled={bulkSending || (bulkForm.type !== "free_shipping" && !bulkForm.value)}
            >
              {bulkSending && <div className="h-3 w-3 rounded-full border-2 border-white border-t-transparent animate-spin" />}
              ارسال تخفیف انبوه
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
