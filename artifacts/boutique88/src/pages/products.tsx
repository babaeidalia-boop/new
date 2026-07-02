import { useState } from "react";
import { Link } from "wouter";
import {
  useListProducts,
  useDeleteProduct,
  useUpdateProduct,
  useListCategories,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { getListProductsQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Plus, Search, Edit, Trash2, EyeOff, Eye, Package } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const PAGE_SIZE = 12;

export function ProductsPage() {
  const { toast } = useToast();
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState<string>("all");
  const [inStock, setInStock] = useState<string>("all");
  const [page, setPage] = useState(1);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const params = {
    page,
    limit: PAGE_SIZE,
    ...(search ? { search } : {}),
    ...(categoryId !== "all" ? { categoryId: Number(categoryId) } : {}),
    ...(inStock === "in" ? { inStock: true } : inStock === "out" ? { inStock: false } : {}),
  };

  const { data, isLoading } = useListProducts(params, {
    query: { queryKey: getListProductsQueryKey(params) },
  });
  const { data: categories } = useListCategories();
  const deleteProduct = useDeleteProduct();
  const updateProduct = useUpdateProduct();

  function handleSearch(e: React.ChangeEvent<HTMLInputElement>) {
    setSearch(e.target.value);
    setPage(1);
  }

  function handleToggleActive(id: number, isActive: boolean) {
    updateProduct.mutate(
      { id, data: { isActive: !isActive } },
      {
        onSuccess: () => {
          qc.invalidateQueries({ queryKey: getListProductsQueryKey() });
          toast({ title: isActive ? "محصول غیرفعال شد" : "محصول فعال شد" });
        },
      }
    );
  }

  function handleDelete() {
    if (!deleteId) return;
    deleteProduct.mutate(
      { id: deleteId },
      {
        onSuccess: () => {
          qc.invalidateQueries({ queryKey: getListProductsQueryKey() });
          setDeleteId(null);
          toast({ title: "محصول حذف شد" });
        },
      }
    );
  }

  const totalPages = data?.totalPages || 1;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">محصولات</h1>
          <p className="text-muted-foreground text-sm">مدیریت کلیه محصولات فروشگاه</p>
        </div>
        <Link href="/admin/products/new">
          <Button className="gap-2">
            <Plus className="h-4 w-4" />
            محصول جدید
          </Button>
        </Link>
      </div>

      {/* Sticky Filters */}
      <div className="sticky top-[64px] z-20 bg-background/95 backdrop-blur border border-border rounded-lg p-4 shadow-md">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="جستجو بر اساس نام یا کد..."
              value={search}
              onChange={handleSearch}
              className="pr-10"
            />
          </div>
          <Select value={categoryId} onValueChange={(v) => { setCategoryId(v); setPage(1); }}>
            <SelectTrigger className="w-full sm:w-48">
              <SelectValue placeholder="دسته‌بندی" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">همه دسته‌بندی‌ها</SelectItem>
              {(categories || []).map((c) => (
                <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={inStock} onValueChange={(v) => { setInStock(v); setPage(1); }}>
            <SelectTrigger className="w-full sm:w-40">
              <SelectValue placeholder="وضعیت موجودی" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">همه</SelectItem>
              <SelectItem value="in">موجود</SelectItem>
              <SelectItem value="out">ناموجود</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Products Grid - 3 columns always */}
      {isLoading ? (
        <div className="grid grid-cols-3 gap-4">
          {Array.from({ length: PAGE_SIZE }).map((_, i) => (
            <Skeleton key={i} className="h-48 rounded-lg" />
          ))}
        </div>
      ) : data?.items.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <Package className="h-16 w-16 text-muted-foreground/30 mb-4" />
          <p className="text-muted-foreground">محصولی یافت نشد</p>
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-4">
          {(data?.items || []).map((product) => (
            <Card
              key={product.id}
              className={`group relative overflow-hidden transition-all duration-200 hover:shadow-lg hover:border-primary/50 ${!product.isActive ? "opacity-60" : ""}`}
            >
              <CardContent className="p-4">
                {/* Color swatches */}
                <div className="flex gap-1 mb-3">
                  {[...new Set((product.variants || []).map((v) => v.colorHex || "#ccc"))].slice(0, 5).map((hex, i) => (
                    <div
                      key={i}
                      className="w-4 h-4 rounded-full border border-border"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>

                <h3 className="font-semibold text-sm line-clamp-2 mb-1">{product.name}</h3>
                {product.categoryName && (
                  <Badge variant="secondary" className="text-xs mb-2">{product.categoryName}</Badge>
                )}
                <div className="flex items-center justify-between mt-2">
                  <span className="text-xs text-muted-foreground">
                    موجودی: <span className={(product.totalStock ?? 0) <= 3 ? "text-destructive font-bold" : "text-foreground"}>{product.totalStock ?? 0}</span>
                  </span>
                  <span className="text-sm font-bold text-primary">
                    {(product.basePrice || 0).toLocaleString()} ت
                  </span>
                </div>

                {/* Actions */}
                <div className="flex gap-1 mt-3 pt-3 border-t border-border">
                  <Link href={`/admin/products/${product.id}`} className="flex-1">
                    <Button variant="outline" size="sm" className="w-full gap-1 text-xs">
                      <Edit className="h-3 w-3" />
                      ویرایش
                    </Button>
                  </Link>
                  <Button
                    variant="outline"
                    size="sm"
                    className="px-2"
                    onClick={() => handleToggleActive(product.id, product.isActive ?? true)}
                    title={product.isActive ? "غیرفعال کردن" : "فعال کردن"}
                  >
                    {product.isActive ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="px-2 hover:text-destructive hover:border-destructive"
                    onClick={() => setDeleteId(product.id)}
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-4">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>
            قبلی
          </Button>
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
            <Button
              key={p}
              variant={p === page ? "default" : "outline"}
              size="sm"
              onClick={() => setPage(p)}
              className="w-8 h-8 p-0"
            >
              {p}
            </Button>
          ))}
          <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>
            بعدی
          </Button>
          <span className="text-sm text-muted-foreground">
            صفحه {page} از {totalPages} — {data?.total} محصول
          </span>
        </div>
      )}

      {/* Delete confirmation */}
      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>حذف محصول</AlertDialogTitle>
            <AlertDialogDescription>آیا مطمئن هستید که می‌خواهید این محصول را حذف کنید؟ این عمل قابل بازگشت نیست.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>انصراف</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              حذف
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
