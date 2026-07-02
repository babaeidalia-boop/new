import { useState } from "react";
import {
  useListDiscounts,
  useCreateDiscount,
  getListDiscountsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, Ticket, Copy } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const TYPE_LABELS: Record<string, string> = {
  percentage: "درصدی",
  fixed: "مبلغ ثابت",
  free_shipping: "ارسال رایگان",
};

function randomCode() {
  return "DC-" + Math.random().toString(36).substring(2, 8).toUpperCase();
}

export function DiscountsPage() {
  const { toast } = useToast();
  const qc = useQueryClient();
  const { data: discounts, isLoading } = useListDiscounts();
  const createDiscount = useCreateDiscount();
  const [form, setForm] = useState({ code: randomCode(), type: "percentage", value: "" });

  function handleCreate() {
    if (!form.code || (form.type !== "free_shipping" && !form.value)) return;
    createDiscount.mutate(
      {
        data: {
          code: form.code,
          type: form.type as any,
          value: form.type === "free_shipping" ? 0 : Number(form.value),
        },
      },
      {
        onSuccess: () => {
          qc.invalidateQueries({ queryKey: getListDiscountsQueryKey() });
          setForm({ code: randomCode(), type: "percentage", value: "" });
          toast({ title: "کد تخفیف ایجاد شد" });
        },
        onError: () => toast({ title: "این کد تخفیف قبلاً وجود دارد", variant: "destructive" }),
      }
    );
  }

  function copyCode(code: string) {
    navigator.clipboard.writeText(code);
    toast({ title: `کد "${code}" کپی شد` });
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">تخفیف‌ها</h1>
        <p className="text-muted-foreground text-sm">مدیریت کدهای تخفیف فروشگاه</p>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {/* Create Form */}
        <Card className="md:col-span-1">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Plus className="h-4 w-4" />
              ایجاد کد تخفیف
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>کد تخفیف *</Label>
              <div className="flex gap-2">
                <Input
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                  placeholder="DC-XXXXX"
                  dir="ltr"
                  className="font-mono"
                />
                <Button variant="outline" size="sm" onClick={() => setForm({ ...form, code: randomCode() })} title="تولید خودکار">
                  ↻
                </Button>
              </div>
            </div>
            <div className="space-y-2">
              <Label>نوع تخفیف</Label>
              <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v, value: "" })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="percentage">درصدی</SelectItem>
                  <SelectItem value="fixed">مبلغ ثابت (تومان)</SelectItem>
                  <SelectItem value="free_shipping">ارسال رایگان</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {form.type !== "free_shipping" && (
              <div className="space-y-2">
                <Label>مقدار {form.type === "percentage" ? "(%)" : "(تومان)"}</Label>
                <Input
                  type="number"
                  value={form.value}
                  onChange={(e) => setForm({ ...form, value: e.target.value })}
                  placeholder={form.type === "percentage" ? "مثلا 20" : "مثلا 50000"}
                  dir="ltr"
                />
              </div>
            )}
            <Button
              className="w-full"
              onClick={handleCreate}
              disabled={!form.code || (form.type !== "free_shipping" && !form.value) || createDiscount.isPending}
            >
              ایجاد کد تخفیف
            </Button>
          </CardContent>
        </Card>

        {/* Discounts List */}
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Ticket className="h-4 w-4" />
              لیست کدهای تخفیف ({discounts?.length || 0})
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="space-y-2 p-4">{[...Array(5)].map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
            ) : discounts?.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground text-sm">هنوز کد تخفیفی وجود ندارد</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border bg-muted/50">
                      <th className="px-4 py-3 text-right font-medium text-muted-foreground">کد</th>
                      <th className="px-4 py-3 text-right font-medium text-muted-foreground">نوع</th>
                      <th className="px-4 py-3 text-right font-medium text-muted-foreground">مقدار</th>
                      <th className="px-4 py-3 text-right font-medium text-muted-foreground">وضعیت</th>
                      <th className="px-4 py-3 text-right font-medium text-muted-foreground">کاربر</th>
                      <th className="px-4 py-3"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {(discounts || []).map((d) => (
                      <tr key={d.id} className="border-b border-border hover:bg-muted/30 transition-colors">
                        <td className="px-4 py-3">
                          <span className="font-mono font-bold text-primary">{d.code}</span>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">{TYPE_LABELS[d.type]}</td>
                        <td className="px-4 py-3 font-medium">
                          {d.type === "percentage"
                            ? `${d.value}٪`
                            : d.type === "fixed"
                            ? `${d.value.toLocaleString()} ت`
                            : "رایگان"}
                        </td>
                        <td className="px-4 py-3">
                          <Badge
                            variant="outline"
                            className={d.usedAt
                              ? "bg-muted text-muted-foreground"
                              : "bg-green-500/20 text-green-400 border-green-400/30"}
                          >
                            {d.usedAt ? "استفاده شده" : "فعال"}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground text-xs">
                          {d.userId ? `کاربر #${d.userId}` : "عمومی"}
                        </td>
                        <td className="px-4 py-3">
                          <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={() => copyCode(d.code)}>
                            <Copy className="h-3 w-3" />
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
