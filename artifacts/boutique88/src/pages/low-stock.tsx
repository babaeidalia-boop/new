import { useState } from "react";
import { Link } from "wouter";
import {
  useGetLowStockProducts,
  useUpdateProductVariant,
  getGetLowStockProductsQueryKey,
  getListProductsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertTriangle, Plus, Edit } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export function LowStockPage() {
  const { toast } = useToast();
  const qc = useQueryClient();
  const { data: items, isLoading } = useGetLowStockProducts();
  const updateVariant = useUpdateProductVariant();
  const [editing, setEditing] = useState<Record<number, string>>({});

  function handleStockUpdate(variantId: number, productId: number) {
    const val = Number(editing[variantId]);
    if (!val || val < 0) return;
    updateVariant.mutate(
      { id: productId, variantId, data: { stock: val } },
      {
        onSuccess: () => {
          qc.invalidateQueries({ queryKey: getGetLowStockProductsQueryKey() });
          qc.invalidateQueries({ queryKey: getListProductsQueryKey() });
          const next = { ...editing };
          delete next[variantId];
          setEditing(next);
          toast({ title: "موجودی به‌روزرسانی شد" });
        },
      }
    );
  }

  const criticalCount = (items || []).filter((i) => i.stock === 0).length;
  const lowCount = (items || []).filter((i) => i.stock > 0 && i.stock <= 3).length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">موجودی کم</h1>
        <p className="text-muted-foreground text-sm">محصولاتی که موجودی آن‌ها ۳ یا کمتر است</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="border-destructive/50">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2 bg-destructive/10 rounded-lg">
              <AlertTriangle className="h-5 w-5 text-destructive" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">ناموجود</p>
              <p className="text-2xl font-bold text-destructive">{criticalCount}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-amber-500/50">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2 bg-amber-500/10 rounded-lg">
              <AlertTriangle className="h-5 w-5 text-amber-400" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">موجودی کم (۱-۳)</p>
              <p className="text-2xl font-bold text-amber-400">{lowCount}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">لیست وریانت‌های کم‌موجود</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="space-y-2 p-4">{[...Array(6)].map((_, i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
          ) : items?.length === 0 ? (
            <div className="text-center py-16 text-muted-foreground">
              <p className="text-green-400 font-medium">همه محصولات موجودی کافی دارند ✓</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/50">
                    <th className="px-4 py-3 text-right font-medium text-muted-foreground">محصول</th>
                    <th className="px-4 py-3 text-right font-medium text-muted-foreground">رنگ</th>
                    <th className="px-4 py-3 text-right font-medium text-muted-foreground">سایز</th>
                    <th className="px-4 py-3 text-right font-medium text-muted-foreground">موجودی</th>
                    <th className="px-4 py-3 text-right font-medium text-muted-foreground">افزایش موجودی</th>
                  </tr>
                </thead>
                <tbody>
                  {(items || []).map((item) => (
                    <tr
                      key={`${item.productId}-${item.variantId}`}
                      className={`border-b border-border hover:bg-muted/30 transition-colors ${item.stock === 0 ? "bg-destructive/5" : ""}`}
                    >
                      <td className="px-4 py-3">
                        <Link href={`/admin/products/${item.productId}`}>
                          <span className="font-medium hover:text-primary cursor-pointer transition-colors">{item.productName}</span>
                        </Link>
                      </td>
                      <td className="px-4 py-3">{item.color}</td>
                      <td className="px-4 py-3 text-muted-foreground">{item.sizeName || "—"}</td>
                      <td className="px-4 py-3">
                        <Badge
                          variant="outline"
                          className={item.stock === 0
                            ? "bg-destructive/20 text-destructive border-destructive/30"
                            : "bg-amber-500/20 text-amber-400 border-amber-400/30"}
                        >
                          {item.stock === 0 ? "ناموجود" : `${item.stock} عدد`}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <Input
                            type="number"
                            min="1"
                            placeholder="تعداد جدید"
                            className="h-7 w-28 text-xs"
                            value={editing[item.variantId] || ""}
                            onChange={(e) => setEditing({ ...editing, [item.variantId]: e.target.value })}
                            dir="ltr"
                          />
                          <Button
                            size="sm"
                            className="h-7 text-xs gap-1"
                            disabled={!editing[item.variantId]}
                            onClick={() => handleStockUpdate(item.variantId, item.productId)}
                          >
                            <Plus className="h-3 w-3" />
                            ذخیره
                          </Button>
                        </div>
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
  );
}
