import { Link, useLocation } from "wouter";
import { ShoppingBag, Search, Menu, X, Store } from "lucide-react";
import { useState } from "react";
import { useCart } from "@/lib/cart";
import { CartDrawer } from "@/components/cart-drawer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export function Navbar() {
  const { count } = useCart();
  const [cartOpen, setCartOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [, navigate] = useLocation();

  return (
    <>
      <nav className="sticky top-0 z-50 bg-white/95 backdrop-blur border-b border-stone-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <button className="sm:hidden p-1.5" onClick={() => setMobileOpen(!mobileOpen)}>
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <Link href="/" className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-amber-500 flex items-center justify-center">
                <Store className="h-4 w-4 text-white" />
              </div>
              <span className="text-xl font-bold text-stone-900">بوتیک۸۸</span>
            </Link>
          </div>

          <div className="hidden sm:flex items-center gap-6">
            <Link href="/" className="text-sm font-medium text-stone-700 hover:text-amber-600 transition-colors">
              خانه
            </Link>
            <Link href="/products" className="text-sm font-medium text-stone-700 hover:text-amber-600 transition-colors">
              همه محصولات
            </Link>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              className="relative p-2"
              onClick={() => setCartOpen(true)}
            >
              <ShoppingBag className="h-5 w-5 text-stone-700" />
              {count > 0 && (
                <Badge className="absolute -top-1 -left-1 h-5 w-5 p-0 text-xs flex items-center justify-center bg-amber-500 text-white border-0">
                  {count}
                </Badge>
              )}
            </Button>
          </div>
        </div>

        {/* Mobile menu */}
        {mobileOpen && (
          <div className="sm:hidden border-t border-stone-200 bg-white px-4 py-3 space-y-2">
            <Link href="/" className="block text-sm font-medium text-stone-700 py-2" onClick={() => setMobileOpen(false)}>
              خانه
            </Link>
            <Link href="/products" className="block text-sm font-medium text-stone-700 py-2" onClick={() => setMobileOpen(false)}>
              همه محصولات
            </Link>
          </div>
        )}
      </nav>

      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
    </>
  );
}
