import { useState, useEffect, useRef } from "react";
import { useRoute, useLocation, Link } from "wouter";
import {
  useGetProduct,
  useCreateProduct,
  useUpdateProduct,
  useAddProductVariant,
  useUpdateProductVariant,
  useDeleteProductVariant,
  useListCategories,
  useListSizes,
  getGetProductQueryKey,
  getListProductsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowRight, Plus, Trash2, Upload, X, Check, Palette } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

type VariantForm = {
  id?: number;
  color: string;
  colorHex: string;
  sizeId: string;
  price: string;
  discountType: string;
  discountValue: string;
  stock: string;
  images: string[];
  uploadingImages: boolean;
};

function emptyVariant(): VariantForm {
  return { color: "", colorHex: "#000000", sizeId: "none", price: "", discountType: "none", discountValue: "", stock: "0", images: [], uploadingImages: false };
}

export function ProductFormPage() {
  const [isNew, setIsNew] = useState(true);
  const [, params] = useRoute("/admin/products/:id");
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const qc = useQueryClient();

  const productId = params?.id && params.id !== "new" ? Number(params.id) : null;

  const { data: product, isLoading: isLoadingProduct } = useGetProduct(productId!, {
    query: { queryKey: getGetProductQueryKey(productId!), enabled: !!productId },
  });
  const { data: categories } = useListCategories();
  const { data: sizes } = useListSizes();

  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct();
  const addVariant = useAddProductVariant();
  const updateVariant = useUpdateProductVariant();
  const deleteVariant = useDeleteProductVariant();

  const [form, setForm] = useState({
    name: "",
    slug: "",
    description: "",
    categoryId: "none",
    basePrice: "",
    isActive: true,
  });
  const [variants, setVariants] = useState<VariantForm[]>([emptyVariant()]);
  const [saving, setSaving] = useState(false);
  const fileRefs = useRef<Record<number, HTMLInputElement | null>>({});

  useEffect(() => {
    setIsNew(!productId);
    if (product) {
      setForm({
        name: product.name,
        slug: product.slug,
        description: product.description || "",
        categoryId: product.categoryId ? String(product.categoryId) : "none",
        basePrice: product.basePrice ? String(product.basePrice) : "",
        isActive: product.isActive ?? true,
      });
      if (product.variants && product.variants.length > 0) {
        setVariants(product.variants.map((v) => ({
          id: v.id,
          color: v.color,
          colorHex: v.colorHex || "#000000",
          sizeId: v.sizeId ? String(v.sizeId) : "none",
          price: v.price ? String(v.price) : "",
          discountType: v.discountType || "none",
          discountValue: v.discountValue ? String(v.discountValue) : "",
          stock: String(v.stock),
          images: v.images || [],
          uploadingImages: false,
        })));
      }
    }
  }, [product, productId]);

  function slugify(name: string) {
    return name.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "");
  }

  async function handleUpload(variantIndex: number, files: FileList) {
    if (!productId) {
      toast({ title: "ابتدا محصول را ذخیره کنید", variant: "destructive" });
      return;
    }
    const color = variants[variantIndex].color || "default";
    const updated = [...variants];
    updated[variantIndex] = { ...updated[variantIndex], uploadingImages: true };
    setVariants(updated);

    for (const file of Array.from(files)) {
      try {
        const fd = new FormData();
        fd.append("file", file);
        fd.append("color", color);
        const resp = await fetch(`/api/products/${productId}/images`, { method: "POST", body: fd });
        if (resp.ok) {
          const img = await resp.json();
          updated[variantIndex].images = [...updated[variantIndex].images, img.url];
        }
      } catch {}
    }
    updated[variantIndex].uploadingImages = false;
    setVariants([...updated]);
  }

  async function handleSave() {
    if (!form.name || !form.slug) {
      toast({ title: "نام و slug الزامی هستند", variant: "destructive" });
      return;
    }
    setSaving(true);
    try {
      const productData = {
        name: form.name,
        slug: form.slug,
        description: form.description || undefined,
        categoryId: form.categoryId !== "none" ? Number(form.categoryId) : null,
        basePrice: form.basePrice ? Number(form.basePrice) : null,
        isActive: form.isActive,
      };

      let savedId = productId;
      if (isNew) {
        const created = await new Promise<any>((resolve, reject) =>
          createProduct.mutate({ data: productData }, { onSuccess: resolve, onError: reject })
        );
        savedId = created.id;
        qc.invalidateQueries({ queryKey: getListProductsQueryKey() });
        navigate(`/admin/products/${savedId}`);
        toast({ title: "محصول ایجاد شد — حالا وریانت‌ها را ذخیره کنید" });
      } else {
        await new Promise<void>((resolve, reject) =>
          updateProduct.mutate({ id: productId!, data: productData }, { onSuccess: () => resolve(), onError: reject })
        );
        qc.invalidateQueries({ queryKey: getGetProductQueryKey(productId!) });
        qc.invalidateQueries({ queryKey: getListProductsQueryKey() });
        toast({ title: "محصول به‌روزرسانی شد" });
      }
    } catch {
      toast({ title: "خطا در ذخیره", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveVariant(index: number) {
    if (!productId) {
      toast({ title: "ابتدا محصول اصلی را ذخیره کنید", variant: "destructive" });
      return;
    }
    const v = variants[index];
    if (!v.color) {
      toast({ title: "رنگ الزامی است", variant: "destructive" });
      return;
    }
    const data = {
      color: v.color,
      colorHex: v.colorHex,
      sizeId: v.sizeId !== "none" ? Number(v.sizeId) : null,
      price: v.price ? Number(v.price) : null,
      discountType: v.discountType !== "none" ? v.discountType : null,
      discountValue: v.discountValue ? Number(v.discountValue) : null,
      stock: Number(v.stock) || 0,
    };
    if (v.id) {
      updateVariant.mutate({ id: productId, variantId: v.id, data }, {
        onSuccess: () => { qc.invalidateQueries({ queryKey: getGetProductQueryKey(productId) }); toast({ title: "وریانت به‌روزرسانی شد" }); },
      });
    } else {
      addVariant.mutate({ id: productId, data }, {
        onSuccess: (newV: any) => {
          const updated = [...variants];
          updated[index] = { ...updated[index], id: newV.id };
          setVariants(updated);
          qc.invalidateQueries({ queryKey: getGetProductQueryKey(productId) });
          toast({ title: "وریانت اضافه شد" });
        },
      });
    }
  }

  function handleDeleteVariant(index: number) {
    const v = variants[index];
    if (v.id && productId) {
      deleteVariant.mutate({ id: productId, variantId: v.id }, {
        onSuccess: () => { qc.invalidateQueries({ queryKey: getGetProductQueryKey(productId) }); toast({ title: "وریانت حذف شد" }); },
      });
    }
    setVariants(variants.filter((_, i) => i !== index));
  }

  if (productId && isLoadingProduct) {
    return <div className="space-y-4"><Skeleton className="h-8 w-48" /><Skeleton className="h-96 w-full" /></div>;
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex items-center gap-3">
        <Link href="/admin/products">
          <Button variant="ghost" size="sm" className="gap-1">
            <ArrowRight className="h-4 w-4" />
            بازگشت
          </Button>
        </Link>
        <h1 className="text-2xl font-bold">{isNew ? "محصول جدید" : `ویرایش: ${product?.name}`}</h1>
      </div>

      {/* Basic Info */}
      <Card>
        <CardHeader><CardTitle className="text-base">اطلاعات پایه</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label>نام محصول *</Label>
              <Input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value, slug: slugify(e.target.value) })}
                placeholder="مثلا: تیشرت بیسیک کلاسیک"
              />
            </div>
            <div className="space-y-2">
              <Label>Slug (URL) *</Label>
              <Input
                value={form.slug}
                onChange={(e) => setForm({ ...form, slug: e.target.value })}
                placeholder="basic-tshirt"
                dir="ltr"
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label>توضیحات</Label>
            <Textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="توضیحات محصول..."
              rows={3}
            />
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label>دسته‌بندی</Label>
              <Select value={form.categoryId} onValueChange={(v) => setForm({ ...form, categoryId: v })}>
                <SelectTrigger><SelectValue placeholder="دسته‌بندی را انتخاب کنید" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">بدون دسته‌بندی</SelectItem>
                  {(categories || []).map((c) => (
                    <SelectItem key={c.id} value={String(c.id)}>
                      {"—".repeat(c.level - 1)} {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>قیمت پایه (تومان)</Label>
              <Input
                type="number"
                value={form.basePrice}
                onChange={(e) => setForm({ ...form, basePrice: e.target.value })}
                placeholder="450000"
                dir="ltr"
              />
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Switch checked={form.isActive} onCheckedChange={(v) => setForm({ ...form, isActive: v })} id="isActive" />
            <Label htmlFor="isActive">محصول فعال است</Label>
          </div>
          <Button onClick={handleSave} disabled={saving} className="w-full sm:w-auto">
            {saving ? "در حال ذخیره..." : isNew ? "ایجاد محصول" : "ذخیره تغییرات"}
          </Button>
        </CardContent>
      </Card>

      {/* Variants */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-base flex items-center gap-2">
              <Palette className="h-4 w-4" />
              وریانت‌های رنگ و سایز ({variants.length})
            </CardTitle>
            <Button size="sm" variant="outline" className="gap-1" onClick={() => setVariants([...variants, emptyVariant()])}>
              <Plus className="h-3 w-3" />
              افزودن وریانت
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {!productId && (
            <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-3 text-sm text-amber-400">
              ابتدا محصول را ذخیره کنید، سپس وریانت‌ها و تصاویر را اضافه کنید
            </div>
          )}
          {variants.map((v, i) => (
            <div key={i} className="border border-border rounded-lg p-4 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 rounded-full border border-border" style={{ backgroundColor: v.colorHex }} />
                  <span className="font-medium text-sm">{v.color || `وریانت ${i + 1}`}</span>
                  {v.id && <Badge variant="outline" className="text-xs bg-green-500/10 text-green-400 border-green-400/30">ذخیره شده</Badge>}
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" className="gap-1 text-xs h-7" onClick={() => handleSaveVariant(i)}>
                    <Check className="h-3 w-3" />
                    ذخیره
                  </Button>
                  <Button size="sm" variant="ghost" className="h-7 w-7 p-0 hover:text-destructive" onClick={() => handleDeleteVariant(i)}>
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <div className="space-y-1">
                  <Label className="text-xs">رنگ *</Label>
                  <Input
                    value={v.color}
                    onChange={(e) => { const u = [...variants]; u[i] = { ...u[i], color: e.target.value }; setVariants(u); }}
                    placeholder="مثلا: مشکی"
                    className="h-8 text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">کد رنگ (hex)</Label>
                  <div className="flex gap-2">
                    <input
                      type="color"
                      value={v.colorHex}
                      onChange={(e) => { const u = [...variants]; u[i] = { ...u[i], colorHex: e.target.value }; setVariants(u); }}
                      className="h-8 w-10 rounded border border-border bg-transparent cursor-pointer p-0.5"
                    />
                    <Input
                      value={v.colorHex}
                      onChange={(e) => { const u = [...variants]; u[i] = { ...u[i], colorHex: e.target.value }; setVariants(u); }}
                      className="h-8 text-xs font-mono flex-1"
                      dir="ltr"
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">سایز</Label>
                  <Select value={v.sizeId} onValueChange={(val) => { const u = [...variants]; u[i] = { ...u[i], sizeId: val }; setVariants(u); }}>
                    <SelectTrigger className="h-8 text-sm"><SelectValue placeholder="بدون سایز" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">بدون سایز</SelectItem>
                      {(sizes || []).map((s) => <SelectItem key={s.id} value={String(s.id)}>{s.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">قیمت (تومان)</Label>
                  <Input
                    type="number"
                    value={v.price}
                    onChange={(e) => { const u = [...variants]; u[i] = { ...u[i], price: e.target.value }; setVariants(u); }}
                    placeholder="450000"
                    className="h-8 text-sm"
                    dir="ltr"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">نوع تخفیف</Label>
                  <Select value={v.discountType} onValueChange={(val) => { const u = [...variants]; u[i] = { ...u[i], discountType: val }; setVariants(u); }}>
                    <SelectTrigger className="h-8 text-sm"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">بدون تخفیف</SelectItem>
                      <SelectItem value="percentage">درصدی</SelectItem>
                      <SelectItem value="fixed">مبلغ ثابت</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {v.discountType !== "none" && (
                  <div className="space-y-1">
                    <Label className="text-xs">مقدار تخفیف</Label>
                    <Input
                      type="number"
                      value={v.discountValue}
                      onChange={(e) => { const u = [...variants]; u[i] = { ...u[i], discountValue: e.target.value }; setVariants(u); }}
                      placeholder={v.discountType === "percentage" ? "مثلا 10" : "مثلا 50000"}
                      className="h-8 text-sm"
                      dir="ltr"
                    />
                  </div>
                )}
                <div className="space-y-1">
                  <Label className="text-xs">موجودی</Label>
                  <Input
                    type="number"
                    value={v.stock}
                    onChange={(e) => { const u = [...variants]; u[i] = { ...u[i], stock: e.target.value }; setVariants(u); }}
                    className="h-8 text-sm"
                    dir="ltr"
                    min="0"
                  />
                </div>
              </div>

              {/* Image Upload */}
              {productId && (
                <div className="space-y-2">
                  <Label className="text-xs">تصاویر این رنگ</Label>
                  <div
                    className={`border-2 border-dashed rounded-lg p-4 text-center cursor-pointer transition-all
                      ${v.uploadingImages ? "border-primary/50 bg-primary/5" : "border-border hover:border-primary/50 hover:bg-primary/5"}`}
                    onClick={() => fileRefs.current[i]?.click()}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => { e.preventDefault(); if (e.dataTransfer.files.length) handleUpload(i, e.dataTransfer.files); }}
                  >
                    <input
                      style={{ display: "none" }}
                      type="file"
                      accept="image/*"
                      multiple
                      className="hidden"
                      onChange={(e) => e.target.files && handleUpload(i, e.target.files)}
                      ref={(el) => { fileRefs.current[i] = el; }}
                    />
                    {v.uploadingImages ? (
                      <div className="flex items-center justify-center gap-2 text-primary">
                        <div className="animate-spin rounded-full h-4 w-4 border-2 border-primary border-t-transparent" />
                        <span className="text-sm">در حال آپلود...</span>
                      </div>
                    ) : (
                      <>
                        <Upload className="h-6 w-6 mx-auto text-muted-foreground mb-1" />
                        <p className="text-xs text-muted-foreground">کلیک کنید یا فایل را اینجا بکشید</p>
                      </>
                    )}
                  </div>
                  {v.images.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {v.images.map((url, imgIdx) => (
                        <div key={imgIdx} className="relative w-16 h-16 rounded border border-border overflow-hidden group">
                          <img src={url} alt="" className="w-full h-full object-cover" />
                          <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                            <X className="h-4 w-4 text-white" />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
