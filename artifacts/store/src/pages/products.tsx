import { useState } from "react";
import { useListProducts, useGetCategoryTree } from "@workspace/api-client-react";
import { ProductCard } from "@/components/product-card";
import { Navbar } from "@/components/navbar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { useSearch } from "wouter";

const PAGE_SIZE = 20;

export function ProductsPage() {
  const search = useSearch();
  const params = new URLSearchParams(search);
  const initCategory = params.get("categoryId") ? Number(params.get("categoryId")) : null;

  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<number | null>(initCategory);
  const [page, setPage] = useState(1);
  const [filterOpen, setFilterOpen] = useState(false);

  const { data: categoryTree } = useGetCategoryTree();

  const apiParams = {
    page,
    limit: PAGE_SIZE,
    ...(query ? { search: query } : {}),
    ...(selectedCategory ? { categoryId: selectedCategory } : {}),
  };

  const { data, isLoading } = useListProducts(apiParams);
  const products = data?.items || [];
  const totalPages = data?.totalPages || 1;

  const allCategories = categoryTree?.flatMap((c) => [c, ...(c.children || []).flatMap((c2) => [c2, ...(c2.children || [])])]) || [];
  const selectedCatName = selectedCategory ? allCategories.find((c) => c.id === selectedCategory)?.name : null;

  return (
    <div className="min-h-screen bg-stone-50 font-sans" dir="rtl">
      <Navbar />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-stone-900">همه محصولات</h1>
          {selectedCatName && (
            <p className="text-stone-500 text-sm mt-1 flex items-center gap-2">
              دسته: <span className="text-amber-600 font-medium">{selectedCatName}</span>
              <button onClick={() => setSelectedCategory(null)} className="text-stone-400 hover:text-red-500 transition-colors">
                <X className="h-3.5 w-3.5" />
              </button>
            </p>
          )}
        </div>

        <div className="flex gap-6">
          {/* Sidebar filters (desktop) */}
          <aside className="hidden lg:block w-56 flex-shrink-0 space-y-6">
            <div>
              <h3 className="text-sm font-semibold text-stone-700 mb-3">دسته‌بندی</h3>
              <div className="space-y-1">
                <button
                  className={`w-full text-right text-sm px-3 py-1.5 rounded-lg transition-colors ${!selectedCategory ? "bg-amber-100 text-amber-700 font-medium" : "text-stone-600 hover:bg-stone-100"}`}
                  onClick={() => setSelectedCategory(null)}
                >
                  همه
                </button>
                {categoryTree?.map((l1) => (
                  <div key={l1.id}>
                    <button
                      className={`w-full text-right text-sm px-3 py-1.5 rounded-lg transition-colors font-medium ${selectedCategory === l1.id ? "bg-amber-100 text-amber-700" : "text-stone-800 hover:bg-stone-100"}`}
                      onClick={() => { setSelectedCategory(l1.id); setPage(1); }}
                    >
                      {l1.name}
                    </button>
                    {(l1.children || []).map((l2: any) => (
                      <button
                        key={l2.id}
                        className={`w-full text-right text-xs px-5 py-1.5 rounded-lg transition-colors ${selectedCategory === l2.id ? "bg-amber-100 text-amber-600 font-medium" : "text-stone-500 hover:bg-stone-100"}`}
                        onClick={() => { setSelectedCategory(l2.id); setPage(1); }}
                      >
                        {l2.name}
                      </button>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </aside>

          {/* Main content */}
          <div className="flex-1 min-w-0">
            {/* Search + mobile filter toggle */}
            <div className="flex gap-2 mb-6">
              <div className="relative flex-1">
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400" />
                <Input
                  placeholder="جستجوی محصول..."
                  value={query}
                  onChange={(e) => { setQuery(e.target.value); setPage(1); }}
                  className="pr-10 bg-white border-stone-200"
                />
              </div>
              <Button
                variant="outline"
                size="icon"
                className="lg:hidden border-stone-200"
                onClick={() => setFilterOpen(!filterOpen)}
              >
                <SlidersHorizontal className="h-4 w-4" />
              </Button>
            </div>

            {/* Mobile filter drawer */}
            {filterOpen && (
              <div className="lg:hidden mb-4 p-4 bg-white rounded-xl border border-stone-200">
                <div className="flex flex-wrap gap-2">
                  <button
                    className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${!selectedCategory ? "bg-amber-500 text-white" : "border border-stone-200 text-stone-600 hover:border-amber-300"}`}
                    onClick={() => { setSelectedCategory(null); setPage(1); }}
                  >
                    همه
                  </button>
                  {(categoryTree || []).flatMap((c) => [c, ...(c.children || [])]).map((cat: any) => (
                    <button
                      key={cat.id}
                      className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${selectedCategory === cat.id ? "bg-amber-500 text-white" : "border border-stone-200 text-stone-600 hover:border-amber-300"}`}
                      onClick={() => { setSelectedCategory(cat.id); setPage(1); }}
                    >
                      {cat.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Products grid */}
            {isLoading ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {Array.from({ length: 8 }).map((_, i) => (
                  <div key={i} className="rounded-2xl overflow-hidden">
                    <Skeleton className="aspect-[3/4] w-full" />
                    <div className="p-3 space-y-2">
                      <Skeleton className="h-4 w-3/4" />
                      <Skeleton className="h-3 w-1/2" />
                    </div>
                  </div>
                ))}
              </div>
            ) : products.length === 0 ? (
              <div className="text-center py-20 text-stone-400">
                <Search className="h-16 w-16 mx-auto opacity-30 mb-4" />
                <p>محصولی یافت نشد</p>
              </div>
            ) : (
              <>
                <p className="text-sm text-stone-500 mb-4">{data?.total} محصول</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {products.map((p: any) => (
                    <ProductCard
                      key={p.id}
                      id={p.id}
                      name={p.name}
                      slug={p.slug}
                      basePrice={p.basePrice}
                      images={p.images}
                      variants={p.variants || []}
                    />
                  ))}
                </div>
              </>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 mt-8">
                <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)} className="border-stone-200">قبلی</Button>
                {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i + 1).map((p) => (
                  <Button key={p} variant={p === page ? "default" : "outline"} size="sm" className={`w-8 h-8 p-0 ${p === page ? "bg-amber-500 hover:bg-amber-600" : "border-stone-200"}`} onClick={() => setPage(p)}>
                    {p}
                  </Button>
                ))}
                <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)} className="border-stone-200">بعدی</Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
