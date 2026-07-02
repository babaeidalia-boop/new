import { Link } from "wouter";
import { ShoppingCart, Tag } from "lucide-react";
import { Badge } from "@/components/ui/badge";

type ProductCardProps = {
  id: number;
  name: string;
  slug: string;
  basePrice?: number | null;
  images?: string[];
  variants?: any[];
  categoryName?: string;
};

export function ProductCard({ id, name, slug, basePrice, images, variants = [], categoryName }: ProductCardProps) {
  const firstImage = images?.[0] || variants?.flatMap((v: any) => v.images || [])[0] || null;

  const prices = variants?.filter((v: any) => v.price).map((v: any) => Number(v.price));
  const minPrice = prices?.length ? Math.min(...prices) : basePrice;
  const maxPrice = prices?.length ? Math.max(...prices) : basePrice;

  const hasDiscount = variants?.some((v: any) => v.discountType && v.discountType !== "none");

  const colors = [...new Set(variants?.map((v: any) => ({ color: v.color, hex: v.colorHex || "#ccc" }))
    .filter(c => c.color)
    .map(c => JSON.stringify(c)))].map(c => JSON.parse(c)).slice(0, 5);

  return (
    <Link href={`/products/${slug}`}>
      <div className="group cursor-pointer rounded-2xl overflow-hidden bg-white border border-stone-200 hover:border-amber-300 hover:shadow-lg transition-all duration-200">
        <div className="relative aspect-[3/4] overflow-hidden bg-stone-100">
          {firstImage ? (
            <img
              src={firstImage}
              alt={name}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <ShoppingCart className="h-12 w-12 text-stone-300" />
            </div>
          )}
          {hasDiscount && (
            <Badge className="absolute top-2 right-2 bg-red-500 text-white border-0 text-xs font-bold">
              <Tag className="h-2.5 w-2.5 mr-0.5" />
              تخفیف
            </Badge>
          )}
        </div>
        <div className="p-3">
          {categoryName && (
            <p className="text-xs text-stone-400 mb-1 truncate">{categoryName}</p>
          )}
          <h3 className="text-sm font-semibold text-stone-900 truncate group-hover:text-amber-700 transition-colors">
            {name}
          </h3>
          {colors.length > 0 && (
            <div className="flex gap-1 mt-2">
              {colors.map((c: any, i: number) => (
                <div
                  key={i}
                  className="w-4 h-4 rounded-full border border-stone-200"
                  style={{ backgroundColor: c.hex }}
                  title={c.color}
                />
              ))}
              {variants.length > colors.length && (
                <span className="text-xs text-stone-400 self-center">+{variants.length - colors.length}</span>
              )}
            </div>
          )}
          {minPrice && (
            <div className="mt-2 flex items-baseline gap-1">
              <span className="text-sm font-bold text-stone-900">{minPrice.toLocaleString()}</span>
              {maxPrice && maxPrice !== minPrice && (
                <span className="text-xs text-stone-400">— {maxPrice.toLocaleString()}</span>
              )}
              <span className="text-xs text-stone-500">تومان</span>
            </div>
          )}
        </div>
      </div>
    </Link>
  );
}
