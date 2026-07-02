import { useState, useEffect, useRef } from "react";
import { useRoute, useLocation, Link } from "wouter";
import {
  useGetProduct,
  useCreateProduct,
  useUpdateProduct,
  useAddProductVariant,
  useUpdateProductVariant,
  useDeleteProductVariant,
  useGetCategoryTree,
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
import { ArrowRight, Plus, Trash2, Upload, X, Check, Palette, ChevronDown } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

type SizeRow = {
  id?: number;
  sizeId: string;
  price: string;
  discountType: string;
  discountValue: string;
  stock: string;
};

type ColorGroup = {
  color: string;
  colorHex: string;
  images: string[];
  uploadingImages: boolean;
  sizes: SizeRow[];
};

function emptySizeRow(): SizeRow {
  return { sizeId: "none", price: "", discountType: "none", discountValue: "", stock: "0" };
}

function emptyColor(): ColorGroup {
  return { color: "", colorHex: "#6B4F3A", images: [], uploadingImages: false, sizes: [emptySizeRow()] };
}

// Flatten a color group into individual variant forms (each color+size = 1 variant)
function flattenGroup(group: ColorGroup): any[] {
  return group.sizes.map((s) => ({
    color: group.color,
    colorHex: group.colorHex,
    sizeId: s.sizeId !== "none" ? Number(s.sizeId) : null,
    price: s.price ? Number(s.price) : null,
    discountType: s.discountType !== "none" ? s.discountType : null,
    discountValue: s.discountValue ? Number(s.discountValue) : null,
    stock: Number(s.stock) || 0,
  }));
}

// Build color groups from flat variant list
function buildGroups(variants: any[]): ColorGroup[] {
  const map = new Map<string, ColorGroup>();
  for (const v of variants) {
    const key = v.color;
    if (!map.has(key)) {
      map.set(key, { color: v.color, colorHex: v.colorHex || "#6B4F3A", images: v.images || [], uploadingImages: false, sizes: [] });
    }
    map.get(key)!.sizes.push({
      id: v.id,
      sizeId: v.sizeId ? String(v.sizeId) : "none",
      price: v.price ? String(v.price) : "",
      discountType: v.discountType || "none",
      discountValue: v.discountValue ? String(v.discountValue) : "",
      stock: String(v.stock),
    });
  }
  return Array.from(map.values());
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
  const { data: categoryTree } = useGetCategoryTree();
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
    catL1: "none",
    catL2: "none",
    catL3: "none",
    basePrice: "",
    isActive: true,
  });
  const [colorGroups, setColorGroups] = useState<ColorGroup[]>([emptyColor()]);
  const [saving, setSaving] = useState(false);
  const fileRefs = useRef<Record<number, HTMLInputElement | null>>({});

  const l1Options = (categoryTree || []);
  const l2Options = form.catL1 !== "none"
    ? (l1Options.find((c) => String(c.id) === form.catL1)?.children || [])
    : [];
  const l3Options = form.catL2 !== "none"
    ? (l2Options.find((c) => String(c.id) === form.catL2)?.children || [])
    : [];

  const finalCategoryId = (): number | null => {
    if (form.catL3 !== "none") return Number(form.catL3);
    if (form.catL2 !== "none") return Number(form.catL2);
    if (form.catL1 !== "none") return Number(form.catL1);
    return null;
  };

  function resolveCategory(catId: number | null | undefined) {
    if (!catId || !categoryTree) return { catL1: "none", catL2: "none", catL3: "none" };
    for (const l1 of categoryTree) {
      if (l1.id === catId) return { catL1: String(l1.id), catL2: "none", catL3: "none" };
      for (const l2 of (l1.children || [])) {
        if (l2.id === catId) return { catL1: String(l1.id), catL2: String(l2.id), catL3: "none" };
        for (const l3 of (l2.children || [])) {
          if (l3.id === catId) return { catL1: String(l1.id), catL2: String(l2.id), catL3: String(l3.id) };
        }
      }
    }
    return { catL1: "none", catL2: "none", catL3: "none" };
  }

  useEffect(() => {
    setIsNew(!productId);
    if (product && categoryTree) {
      const cats = resolveCategory(product.categoryId);
      setForm({
        name: product.name,
        slug: product.slug,
        description: product.description || "",
        ...cats,
        basePrice: product.basePrice ? String(product.basePrice) : "",
        isActive: product.isActive ?? true,
      });
      if (product.variants && product.variants.length > 0) {
        setColorGroups(buildGroups(product.variants));
      }
    }
  }, [product, productId, categoryTree]);

  function slugify(name: string) {
    return name.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "");
  }

  async function handleUpload(colorIndex: number, files: FileList) {
    if (!productId) {
      toast({ title: "ابتدا محصول را ذخیره کنید", variant: "destructive" });
      return;
    }
    const color = colorGroups[colorIndex].color || "default";
    const updated = [...colorGroups];
    updated[colorIndex] = { ...updated[colorIndex], uploadingImages: true };
    setColorGroups(updated);

    for (const file of Array.from(files)) {
      try {
        const fd = new FormData();
        fd.append("file", file);
        fd.append("color", color);
        const resp = await fetch(`/api/products/${productId}/images`, { method: "POST", body: fd });
        if (resp.ok) {
          const img = await resp.json();
          updated[colorIndex].images = [...updated[colorIndex].images, img.url];
        }
      } catch {}
    }
    updated[colorIndex].uploadingImages = false;
    setColorGroups([...updated]);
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
        categoryId: finalCategoryId(),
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
        toast({ title: "محصول ایجاد شد — حالا وریانت‌ها را اضافه کنید" });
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

  async function handleSaveColorGroup(ci: number) {
    if (!productId) {
      toast({ title: "ابتدا محصول اصلی را ذخیره کنید", variant: "destructive" });
      return;
    }
    const group = colorGroups[ci];
    if (!group.color) {
      toast({ title: "نام رنگ الزامی است", variant: "destructive" });
      return;
    }

    for (const sizeRow of group.sizes) {
      const data = {
        color: group.color,
        colorHex: group.colorHex,
        sizeId: sizeRow.sizeId !== "none" ? Number(sizeRow.sizeId) : null,
        price: sizeRow.price ? Number(sizeRow.price) : null,
        discountType: sizeRow.discountType !== "none" ? sizeRow.discountType : null,
        discountValue: sizeRow.discountValue ? Number(sizeRow.discountValue) : null,
        stock: Number(sizeRow.stock) || 0,
      };
      if (sizeRow.id) {
        await new Promise<void>((resolve) =>
          updateVariant.mutate({ id: productId, variantId: sizeRow.id!, data }, { onSuccess: () => resolve(), onError: () => resolve() })
        );
      } else {
        await new Promise<void>((resolve) =>
          addVariant.mutate({ id: productId, data }, {
            onSuccess: (newV: any) => {
              const updated = [...colorGroups];
              const sIdx = updated[ci].sizes.indexOf(sizeRow);
              if (sIdx >= 0) updated[ci].sizes[sIdx] = { ...sizeRow, id: newV.id };
              setColorGroups(updated);
              resolve();
            },
            onError: () => resolve(),
          })
        );
      }
    }
    qc.invalidateQueries({ queryKey: getGetProductQueryKey(productId) });
    toast({ title: `رنگ "${group.color}" ذخیره شد` });
  }

  async function handleDeleteSizeRow(ci: number, si: number) {
    const sizeRow = colorGroups[ci].sizes[si];
    if (sizeRow.id && productId) {
      await new Promise<void>((resolve) =>
        deleteVariant.mutate({ id: productId, variantId: sizeRow.id! }, { onSuccess: () => { qc.invalidateQueries({ queryKey: getGetProductQueryKey(productId) }); resolve(); }, onError: () => resolve() })
      );
      toast({ title: "سایز حذف شد" });
    }
    const updated = [...colorGroups];
    updated[ci].sizes = updated[ci].sizes.filter((_, i) => i !== si);
    setColorGroups(updated);
  }

  async function handleDeleteColor(ci: number) {
    const group = colorGroups[ci];
    if (productId) {
      for (const sizeRow of group.sizes) {
        if (sizeRow.id) {
          await new Promise<void>((resolve) =>
            deleteVariant.mutate({ id: productId, variantId: sizeRow.id! }, { onSuccess: () => resolve(), onError: () => resolve() })
          );
        }
      }
      qc.invalidateQueries({ queryKey: getGetProductQueryKey(productId) });
    }
    setColorGroups(colorGroups.filter((_, i) => i !== ci));
    toast({ title: "رنگ حذف شد" });
  }

  function updateGroup(ci: number, updates: Partial<ColorGroup>) {
    const updated = [...colorGroups];
    updated[ci] = { ...updated[ci], ...updates };
    setColorGroups(updated);
  }

  function updateSizeRow(ci: number, si: number, updates: Partial<SizeRow>) {
    const updated = [...colorGroups];
    updated[ci].sizes[si] = { ...updated[ci].sizes[si], ...updates };
    setColorGroups(updated);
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

          {/* Cascading Category Selectors */}
          <div className="space-y-2">
            <Label>دسته‌بندی</Label>
            <div className="grid gap-3 md:grid-cols-3">
              <div>
                <p className="text-xs text-muted-foreground mb-1">سطح اول</p>
                <Select
                  value={form.catL1}
                  onValueChange={(v) => setForm({ ...form, catL1: v, catL2: "none", catL3: "none" })}
                >
                  <SelectTrigger className="h-9">
                    <SelectValue placeholder="انتخاب کنید" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">بدون دسته‌بندی</SelectItem>
                    {l1Options.map((c) => (
                      <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-1">سطح دوم</p>
                <Select
                  value={form.catL2}
                  onValueChange={(v) => setForm({ ...form, catL2: v, catL3: "none" })}
                  disabled={l2Options.length === 0}
                >
                  <SelectTrigger className="h-9">
                    <SelectValue placeholder={l2Options.length === 0 ? "—" : "انتخاب کنید"} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">—</SelectItem>
                    {l2Options.map((c) => (
                      <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-1">سطح سوم</p>
                <Select
                  value={form.catL3}
                  onValueChange={(v) => setForm({ ...form, catL3: v })}
                  disabled={l3Options.length === 0}
                >
                  <SelectTrigger className="h-9">
                    <SelectValue placeholder={l3Options.length === 0 ? "—" : "انتخاب کنید"} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">—</SelectItem>
                    {l3Options.map((c) => (
                      <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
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
            <div className="flex items-center gap-3 pt-6">
              <Switch checked={form.isActive} onCheckedChange={(v) => setForm({ ...form, isActive: v })} id="isActive" />
              <Label htmlFor="isActive">محصول فعال است</Label>
            </div>
          </div>
          <Button onClick={handleSave} disabled={saving} className="w-full sm:w-auto bg-amber-500 hover:bg-amber-600 text-white">
            {saving ? "در حال ذخیره..." : isNew ? "ایجاد محصول" : "ذخیره تغییرات"}
          </Button>
        </CardContent>
      </Card>

      {/* Color Groups with multi-size rows */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-base flex items-center gap-2">
              <Palette className="h-4 w-4" />
              رنگ‌ها و سایزها ({colorGroups.length} رنگ)
            </CardTitle>
            <Button size="sm" variant="outline" className="gap-1" onClick={() => setColorGroups([...colorGroups, emptyColor()])}>
              <Plus className="h-3 w-3" />
              افزودن رنگ جدید
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {!productId && (
            <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-3 text-sm text-amber-400">
              ابتدا محصول را ذخیره کنید، سپس وریانت‌ها را اضافه کنید
            </div>
          )}
          {colorGroups.map((group, ci) => (
            <div key={ci} className="border border-border rounded-xl overflow-hidden">
              {/* Color Header */}
              <div className="bg-muted/30 px-4 py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 flex-1">
                  <input
                    type="color"
                    value={group.colorHex}
                    onChange={(e) => updateGroup(ci, { colorHex: e.target.value })}
                    className="h-8 w-10 rounded border border-border bg-transparent cursor-pointer p-0.5"
                  />
                  <Input
                    value={group.color}
                    onChange={(e) => updateGroup(ci, { color: e.target.value })}
                    placeholder="نام رنگ (مثلا: مشکی)"
                    className="h-8 text-sm max-w-[180px]"
                  />
                  <Input
                    value={group.colorHex}
                    onChange={(e) => updateGroup(ci, { colorHex: e.target.value })}
                    className="h-8 text-xs font-mono max-w-[100px]"
                    dir="ltr"
                  />
                  {group.sizes.some((s) => s.id) && (
                    <Badge variant="outline" className="text-xs bg-green-500/10 text-green-400 border-green-400/30">ذخیره شده</Badge>
                  )}
                </div>
                <div className="flex gap-2">
                  <Button size="sm" className="gap-1 text-xs h-7 bg-amber-500 hover:bg-amber-600 text-white" onClick={() => handleSaveColorGroup(ci)} disabled={!productId}>
                    <Check className="h-3 w-3" />
                    ذخیره رنگ
                  </Button>
                  <Button size="sm" variant="ghost" className="h-7 w-7 p-0 hover:text-destructive" onClick={() => handleDeleteColor(ci)}>
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              </div>

              {/* Size Rows */}
              <div className="p-4 space-y-3">
                <div className="grid grid-cols-5 gap-2 text-xs text-muted-foreground font-medium px-1">
                  <span>سایز</span>
                  <span>قیمت (تومان)</span>
                  <span>نوع تخفیف</span>
                  <span>مقدار تخفیف</span>
                  <span>موجودی</span>
                </div>
                {group.sizes.map((sizeRow, si) => (
                  <div key={si} className="grid grid-cols-5 gap-2 items-center">
                    <Select
                      value={sizeRow.sizeId}
                      onValueChange={(v) => updateSizeRow(ci, si, { sizeId: v })}
                    >
                      <SelectTrigger className="h-8 text-sm">
                        <SelectValue placeholder="سایز" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">بدون سایز</SelectItem>
                        {(sizes || []).map((s) => <SelectItem key={s.id} value={String(s.id)}>{s.name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <Input
                      type="number"
                      value={sizeRow.price}
                      onChange={(e) => updateSizeRow(ci, si, { price: e.target.value })}
                      placeholder="450000"
                      className="h-8 text-sm"
                      dir="ltr"
                    />
                    <Select
                      value={sizeRow.discountType}
                      onValueChange={(v) => updateSizeRow(ci, si, { discountType: v })}
                    >
                      <SelectTrigger className="h-8 text-sm">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">بدون تخفیف</SelectItem>
                        <SelectItem value="percentage">درصدی</SelectItem>
                        <SelectItem value="fixed">مبلغ ثابت</SelectItem>
                      </SelectContent>
                    </Select>
                    <Input
                      type="number"
                      value={sizeRow.discountValue}
                      onChange={(e) => updateSizeRow(ci, si, { discountValue: e.target.value })}
                      placeholder={sizeRow.discountType === "percentage" ? "10" : "50000"}
                      className="h-8 text-sm"
                      dir="ltr"
                      disabled={sizeRow.discountType === "none"}
                    />
                    <div className="flex items-center gap-1">
                      <Input
                        type="number"
                        value={sizeRow.stock}
                        onChange={(e) => updateSizeRow(ci, si, { stock: e.target.value })}
                        className="h-8 text-sm"
                        dir="ltr"
                        min="0"
                      />
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 w-7 p-0 hover:text-destructive flex-shrink-0"
                        onClick={() => handleDeleteSizeRow(ci, si)}
                        disabled={group.sizes.length === 1}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                ))}
                <Button
                  size="sm"
                  variant="ghost"
                  className="gap-1 text-xs h-7 text-muted-foreground hover:text-foreground"
                  onClick={() => updateGroup(ci, { sizes: [...group.sizes, emptySizeRow()] })}
                >
                  <Plus className="h-3 w-3" />
                  افزودن سایز دیگر برای این رنگ
                </Button>

                {/* Image Upload per color */}
                {productId && (
                  <div className="space-y-2 mt-3 pt-3 border-t border-border">
                    <Label className="text-xs">تصاویر رنگ "{group.color}"</Label>
                    <div
                      className={`border-2 border-dashed rounded-lg p-3 text-center cursor-pointer transition-all
                        ${group.uploadingImages ? "border-amber-400/50 bg-amber-400/5" : "border-border hover:border-amber-400/50 hover:bg-amber-400/5"}`}
                      onClick={() => fileRefs.current[ci]?.click()}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => { e.preventDefault(); if (e.dataTransfer.files.length) handleUpload(ci, e.dataTransfer.files); }}
                    >
                      <input
                        style={{ display: "none" }}
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={(e) => e.target.files && handleUpload(ci, e.target.files)}
                        ref={(el) => { fileRefs.current[ci] = el; }}
                      />
                      {group.uploadingImages ? (
                        <div className="flex items-center justify-center gap-2 text-amber-400">
                          <div className="animate-spin rounded-full h-3 w-3 border-2 border-amber-400 border-t-transparent" />
                          <span className="text-xs">آپلود...</span>
                        </div>
                      ) : (
                        <div className="flex items-center justify-center gap-2 text-muted-foreground">
                          <Upload className="h-4 w-4" />
                          <span className="text-xs">کلیک یا کشیدن فایل</span>
                        </div>
                      )}
                    </div>
                    {group.images.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {group.images.map((url, imgIdx) => (
                          <div key={imgIdx} className="relative w-14 h-14 rounded border border-border overflow-hidden group/img">
                            <img src={url} alt="" className="w-full h-full object-cover" />
                            <div className="absolute inset-0 bg-black/50 opacity-0 group-hover/img:opacity-100 transition-opacity flex items-center justify-center">
                              <X className="h-3 w-3 text-white" />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
