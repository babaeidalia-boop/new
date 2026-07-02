import { Link } from "wouter";
import { useListProducts, useGetCategoryTree } from "@workspace/api-client-react";
import { ProductCard } from "@/components/product-card";
import { Navbar } from "@/components/navbar";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ChevronLeft, Sparkles, TrendingUp, Tag, ArrowLeft } from "lucide-react";

function ProductSlider({ title, icon, products, loading }: { title: string; icon: React.ReactNode; products: any[]; loading: boolean }) {
  return (
    <section className="mb-12">
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2">
          <span className="text-amber-500">{icon}</span>
          <h2 className="text-xl font-bold text-stone-900">{title}</h2>
        </div>
        <Link href="/products">
          <Button variant="ghost" size="sm" className="gap-1 text-stone-500 hover:text-amber-600">
            مشاهده همه
            <ChevronLeft className="h-4 w-4" />
          </Button>
        </Link>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
        {loading
          ? Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="rounded-2xl overflow-hidden">
                <Skeleton className="aspect-[3/4] w-full" />
                <div className="p-3 space-y-2">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
              </div>
            ))
          : products.slice(0, 10).map((p: any) => (
              <ProductCard
                key={p.id}
                id={p.id}
                name={p.name}
                slug={p.slug}
                basePrice={p.basePrice}
                images={p.images}
                variants={p.variants || []}
                categoryName={p.categoryName}
              />
            ))}
      </div>
    </section>
  );
}

export function HomePage() {
  const { data: allData, isLoading } = useListProducts({ limit: 50 });
  const { data: categoryTree } = useGetCategoryTree();

  const products = allData?.items || [];

  const bestSellers = products.slice(0, 10);

  const discounted = products.filter((p: any) =>
    (p.variants || []).some((v: any) => v.discountType && v.discountType !== "none")
  ).slice(0, 10);

  const newest = [...products]
    .sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 10);

  return (
    <div className="min-h-screen bg-stone-50 font-sans" dir="rtl">
      <Navbar />

      {/* Hero */}
      <div className="bg-gradient-to-bl from-amber-50 via-orange-50 to-stone-100 border-b border-stone-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 flex flex-col items-center text-center">
          <div className="inline-flex items-center gap-2 bg-amber-100 text-amber-700 text-sm font-medium px-4 py-1.5 rounded-full mb-6 border border-amber-200">
            <Sparkles className="h-4 w-4" />
            <span>مد روز، سبک ایرانی</span>
          </div>
          <h1 className="text-4xl sm:text-5xl font-extrabold text-stone-900 mb-4 leading-tight">
            بوتیک۸۸
            <span className="text-amber-500"> — </span>
            فشن ایرانی
          </h1>
          <p className="text-lg text-stone-600 max-w-xl mb-8">
            کشف جدیدترین مجموعه پوشاک با کیفیت بالا و طراحی منحصربه‌فرد
          </p>
          <div className="flex items-center gap-3">
            <Link href="/products">
              <Button className="bg-amber-500 hover:bg-amber-600 text-white px-6 py-2.5 rounded-xl font-bold text-sm gap-2">
                مشاهده کالکشن
                <ArrowLeft className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* Category pills */}
      {categoryTree && categoryTree.length > 0 && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
          <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
            <Link href="/products">
              <div className="flex-shrink-0 px-4 py-2 rounded-full border-2 border-amber-400 bg-amber-50 text-amber-700 text-sm font-medium cursor-pointer hover:bg-amber-100 transition-colors">
                همه
              </div>
            </Link>
            {categoryTree.flatMap((cat) => [
              cat,
              ...(cat.children || []),
            ]).map((cat: any) => (
              <Link key={cat.id} href={`/products?categoryId=${cat.id}`}>
                <div className="flex-shrink-0 px-4 py-2 rounded-full border border-stone-200 bg-white text-stone-700 text-sm font-medium cursor-pointer hover:border-amber-300 hover:bg-amber-50 hover:text-amber-700 transition-colors">
                  {cat.name}
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {/* New arrivals */}
        <ProductSlider
          title="جدیدترین‌ها"
          icon={<Sparkles className="h-5 w-5" />}
          products={newest}
          loading={isLoading}
        />

        {/* Best sellers */}
        {(bestSellers.length > 0 || isLoading) && (
          <ProductSlider
            title="پرفروش‌ترین‌ها"
            icon={<TrendingUp className="h-5 w-5" />}
            products={bestSellers}
            loading={isLoading}
          />
        )}

        {/* Discounted */}
        {(discounted.length > 0 || isLoading) && (
          <ProductSlider
            title="آفرهای ویژه"
            icon={<Tag className="h-5 w-5" />}
            products={discounted}
            loading={isLoading}
          />
        )}

        {products.length === 0 && !isLoading && (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="w-20 h-20 rounded-full bg-stone-100 flex items-center justify-center mb-4">
              <Tag className="h-10 w-10 text-stone-300" />
            </div>
            <p className="text-stone-500 text-lg">محصولی یافت نشد</p>
            <p className="text-stone-400 text-sm mt-1">محصولات به زودی اضافه می‌شوند</p>
          </div>
        )}
      </div>

      {/* Footer */}
      <footer className="bg-stone-900 text-stone-400 mt-16 py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 text-center">
          <div className="flex items-center justify-center gap-2 mb-3">
            <div className="w-7 h-7 rounded-lg bg-amber-500 flex items-center justify-center">
              <span className="text-white text-xs font-bold">B</span>
            </div>
            <span className="text-white font-bold text-lg">بوتیک۸۸</span>
          </div>
          <p className="text-sm">فروشگاه آنلاین پوشاک ایرانی</p>
        </div>
      </footer>
    </div>
  );
}
