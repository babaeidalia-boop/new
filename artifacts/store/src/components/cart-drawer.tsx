import { X, ShoppingBag, Plus, Minus, Trash2 } from "lucide-react";
import { useCart } from "@/lib/cart";
import { Button } from "@/components/ui/button";

type Props = { open: boolean; onClose: () => void };

export function CartDrawer({ open, onClose }: Props) {
  const { items, removeItem, updateQty, total, count } = useCart();

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative mr-auto w-full max-w-sm bg-white h-full shadow-2xl flex flex-col">
        <div className="flex items-center justify-between px-4 py-4 border-b border-stone-200">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-amber-600" />
            <span className="font-bold text-stone-900">سبد خرید ({count})</span>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-stone-100 transition-colors">
            <X className="h-5 w-5" />
          </button>
        </div>

        {items.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center gap-3 text-stone-400">
            <ShoppingBag className="h-16 w-16 opacity-30" />
            <p className="text-sm">سبد خرید شما خالی است</p>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-auto px-4 py-4 space-y-4">
              {items.map((item) => (
                <div key={item.variantId} className="flex gap-3 p-3 bg-stone-50 rounded-xl">
                  <div className="w-16 h-16 rounded-lg overflow-hidden bg-stone-200 flex-shrink-0">
                    {item.image ? (
                      <img src={item.image} alt={item.productName} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full" style={{ backgroundColor: item.colorHex || "#ccc" }} />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-stone-900 truncate">{item.productName}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <div className="w-3 h-3 rounded-full border border-stone-300" style={{ backgroundColor: item.colorHex }} />
                      <span className="text-xs text-stone-500">{item.color}</span>
                      {item.sizeName && <span className="text-xs text-stone-400">| {item.sizeName}</span>}
                    </div>
                    <p className="text-sm font-bold text-amber-600 mt-1">{(item.price * item.quantity).toLocaleString()} ت</p>
                    <div className="flex items-center gap-2 mt-2">
                      <button
                        className="w-6 h-6 rounded-full border border-stone-300 flex items-center justify-center hover:bg-stone-200 transition-colors"
                        onClick={() => updateQty(item.variantId, item.quantity - 1)}
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="text-sm font-medium w-6 text-center">{item.quantity}</span>
                      <button
                        className="w-6 h-6 rounded-full border border-stone-300 flex items-center justify-center hover:bg-stone-200 transition-colors"
                        onClick={() => updateQty(item.variantId, item.quantity + 1)}
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                      <button
                        className="mr-auto p-1 rounded text-red-400 hover:bg-red-50 transition-colors"
                        onClick={() => removeItem(item.variantId)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div className="px-4 py-4 border-t border-stone-200 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-stone-600">جمع کل:</span>
                <span className="text-lg font-bold text-stone-900">{total.toLocaleString()} تومان</span>
              </div>
              <Button className="w-full bg-amber-500 hover:bg-amber-600 text-white font-bold">
                ادامه خرید
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
