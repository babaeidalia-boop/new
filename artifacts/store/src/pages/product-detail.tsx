import { useState, useMemo } from "react";
import { useRoute, Link } from "wouter";
import { useListProducts } from "@workspace/api-client-react";
import { Navbar } from "@/components/navbar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ShoppingCart, ArrowRight, Tag, Star, Check, Minus, Plus } from "lucide-react";
import { useCart } from "@/lib/cart";
import { useToast } from "@/hooks/use-toast";

export function ProductDetailPage() {
  const [, params] = useRoute("/products/:slug");
  const { toast } = useToast();
  const { addItem } = useCart();

  const { data } = useListProducts({ limit: 200 });
  const product = data?.items?.find((p: any) => p.slug === params?.slug);

  const [selectedColor, setSelectedColor] = useState<string | null>(null);
  const [selectedSizeId, setSelectedSizeId] = useState<number | null>(null);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [qty, setQty] = useState(1);

  const colorGroups = useMemo(() => {
    if (!product?.variants) return new Map<string, any[]>();
    const map = new Map<string, any[]>();
    for (const v of product.variants) {
      if (!map.has(v.color)) map.set(v.color, []);
      map.get(v.color)!.push(v);
    }
    return map;
  }, [product]);

  const colors = Array.from(colorGroups.keys());
  const activeColor = selectedColor || colors[0] || null;
  const sizesForColor = activeColor ? colorGroups.get(activeColor) || [] : [];
  const activeVariant = sizesForColor.find((v) => v.sizeId === selectedSizeId) || sizesForColor[0] || null;

  const colorHex = product?.variants?.find((v: any) => v.color === activeColor)?.colorHex || "#ccc";
  const allImages = useMemo(() => {
    if (!product?.variants) return [];
    const imgs: string[] = [];
    for (const v of product.variants) {
      if (v.color === activeColor) imgs.push(...(v.images || []));
    }
    return [...new Set(imgs)];
  }, [product, activeColor]);

  const displayImage = selectedImage || allImages[0] || null;

  const hasDiscount = activeVariant?.discountType && activeVariant?.discountType !== "none";
  const originalPrice = activeVariant?.price ?? product?.basePrice ?? null;
  let finalPrice = originalPrice;
  if (hasDiscount && originalPrice) {
    if (activeVariant.discountType === "percentage") {
      finalPrice = originalPrice * (1 - activeVariant.discountValue / 100);
    } else {
      finalPrice = originalPrice - activeVariant.discountValue;
    }
  }

  function handleAddToCart() {
    if (!product || !activeVariant) return;
    addItem({
      variantId: activeVariant.id,
      productId: product.id,
      productName: product.name,
      color: activeVariant.color,
      colorHex: activeVariant.colorHex || "#ccc",
      sizeName: activeVariant.sizeName || null,
      price: finalPrice || 0,
      image: displayImage,
    });
    toast({ title: "به سبد خرید اضافه شد" });
  }

  if (!data) {
    return (
      <div className="min-h-screen bg-stone-50 font-sans" dir="rtl">
        <Navbar />
        <div className="max-w-5xl mx-auto px-4 py-8">
          <div className="grid md:grid-cols-2 gap-8">
            <Skeleton className="aspect-square rounded-2xl" />
            <div className="space-y-4">
              <Skeleton className="h-8 w-3/4" />
              <Skeleton className="h-6 w-1/2" />
              <Skeleton className="h-20 w-full" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-stone-50 font-sans" dir="rtl">
        <Navbar />
        <div className="flex flex-col items-center justify-center py-20 text-center text-stone-400">
          <ShoppingCart className="h-16 w-16 opacity-30 mb-4" />
          <p>محصول یافت نشد</p>
          <Link href="/products">
            <Button variant="ghost" className="mt-4">بازگشت به فروشگاه</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-stone-50 font-sans" dir="rtl">
      <Navbar />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-sm text-stone-400 mb-6">
          <Link href="/" className="hover:text-amber-600 transition-colors">خانه</Link>
          <span>/</span>
          <Link href="/products" className="hover:text-amber-600 transition-colors">محصولات</Link>
          <span>/</span>
          <span className="text-stone-700">{product.name}</span>
        </nav>

        <div className="grid md:grid-cols-2 gap-8">
          {/* Images */}
          <div className="space-y-3">
            <div className="aspect-square rounded-2xl overflow-hidden bg-stone-100 border border-stone-200">
              {displayImage ? (
                <img src={displayImage} alt={product.name} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <ShoppingCart className="h-20 w-20 text-stone-300" />
                </div>
              )}
            </div>
            {allImages.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-1">
                {allImages.map((img, i) => (
                  <button
                    key={i}
                    className={`w-16 h-16 rounded-xl overflow-hidden border-2 flex-shrink-0 transition-colors ${displayImage === img ? "border-amber-400" : "border-stone-200 hover:border-amber-200"}`}
                    onClick={() => setSelectedImage(img)}
                  >
                    <img src={img} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Info */}
          <div className="space-y-5">
            <div>
              <h1 className="text-2xl font-bold text-stone-900">{product.name}</h1>
              {product.description && (
                <p className="text-stone-500 text-sm mt-2 leading-relaxed">{product.description}</p>
              )}
            </div>

            {/* Price */}
            {finalPrice && (
              <div className="flex items-baseline gap-3">
                <span className="text-3xl font-extrabold text-stone-900">
                  {Math.round(finalPrice).toLocaleString()}
                </span>
                <span className="text-stone-500 text-sm">تومان</span>
                {hasDiscount && originalPrice !== finalPrice && (
                  <span className="text-sm text-stone-400 line-through">
                    {originalPrice?.toLocaleString()}
                  </span>
                )}
                {hasDiscount && (
                  <Badge className="bg-red-100 text-red-600 border-red-200 text-xs">
                    <Tag className="h-2.5 w-2.5 ml-0.5" />
                    تخفیف
                  </Badge>
                )}
              </div>
            )}

            {/* Color Selection */}
            {colors.length > 0 && (
              <div>
                <p className="text-sm font-medium text-stone-700 mb-2">
                  رنگ: <span className="text-amber-600">{activeColor}</span>
                </p>
                <div className="flex gap-2 flex-wrap">
                  {colors.map((color) => {
                    const hex = product.variants?.find((v: any) => v.color === color)?.colorHex || "#ccc";
                    return (
                      <button
                        key={color}
                        title={color}
                        onClick={() => { setSelectedColor(color); setSelectedSizeId(null); setSelectedImage(null); }}
                        className={`w-9 h-9 rounded-full border-2 flex items-center justify-center transition-all ${activeColor === color ? "border-amber-400 scale-110 shadow-md" : "border-stone-200 hover:border-amber-300"}`}
                        style={{ backgroundColor: hex }}
                      >
                        {activeColor === color && (
                          <Check className="h-4 w-4 text-white drop-shadow" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Size Selection */}
            {sizesForColor.filter((v: any) => v.sizeName).length > 0 && (
              <div>
                <p className="text-sm font-medium text-stone-700 mb-2">سایز:</p>
                <div className="flex gap-2 flex-wrap">
                  {sizesForColor.map((v: any) => (
                    v.sizeName && (
                      <button
                        key={v.id}
                        onClick={() => setSelectedSizeId(v.sizeId)}
                        className={`px-4 py-1.5 rounded-xl border text-sm font-medium transition-all ${selectedSizeId === v.sizeId || (!selectedSizeId && sizesForColor[0] === v)
                          ? "border-amber-400 bg-amber-50 text-amber-700"
                          : "border-stone-200 text-stone-600 hover:border-amber-200 hover:bg-stone-50"}`}
                      >
                        {v.sizeName}
                        {v.stock <= 3 && v.stock > 0 && (
                          <span className="text-xs text-red-500 mr-1">(تنها {v.stock} عدد)</span>
                        )}
                      </button>
                    )
                  ))}
                </div>
              </div>
            )}

            {/* Stock status */}
            {activeVariant && (
              <div className="flex items-center gap-2">
                <div className={`w-2 h-2 rounded-full ${activeVariant.stock > 0 ? "bg-green-500" : "bg-red-400"}`} />
                <span className={`text-sm ${activeVariant.stock > 0 ? "text-green-600" : "text-red-500"}`}>
                  {activeVariant.stock > 0 ? `موجود (${activeVariant.stock} عدد)` : "ناموجود"}
                </span>
              </div>
            )}

            {/* Quantity + Add to cart */}
            <div className="flex items-center gap-3 pt-2">
              <div className="flex items-center gap-2 border border-stone-200 rounded-xl overflow-hidden">
                <button className="px-3 py-2.5 hover:bg-stone-100 transition-colors" onClick={() => setQty(Math.max(1, qty - 1))}>
                  <Minus className="h-4 w-4" />
                </button>
                <span className="w-10 text-center font-bold text-stone-900">{qty}</span>
                <button className="px-3 py-2.5 hover:bg-stone-100 transition-colors" onClick={() => setQty(qty + 1)}>
                  <Plus className="h-4 w-4" />
                </button>
              </div>
              <Button
                className="flex-1 bg-amber-500 hover:bg-amber-600 text-white font-bold py-2.5 gap-2 text-base"
                disabled={!activeVariant || activeVariant.stock === 0}
                onClick={handleAddToCart}
              >
                <ShoppingCart className="h-5 w-5" />
                افزودن به سبد خرید
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
