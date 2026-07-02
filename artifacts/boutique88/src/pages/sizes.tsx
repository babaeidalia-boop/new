import { useState } from "react";
import {
  useListSizes,
  useCreateSize,
  useDeleteSize,
  getListSizesQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Plus, Trash2, Ruler } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const QUICK_SIZES = ["XS", "S", "M", "L", "XL", "XXL", "XXXL", "36", "37", "38", "39", "40", "41", "42", "43", "44"];

export function SizesPage() {
  const { toast } = useToast();
  const qc = useQueryClient();
  const { data: sizes, isLoading } = useListSizes();
  const createSize = useCreateSize();
  const deleteSize = useDeleteSize();
  const [newName, setNewName] = useState("");
  const [deleteId, setDeleteId] = useState<{ id: number; name: string } | null>(null);

  const existingNames = new Set((sizes || []).map((s) => s.name));

  function handleAdd(name: string) {
    if (!name.trim() || existingNames.has(name.trim())) return;
    createSize.mutate(
      { data: { name: name.trim() } },
      {
        onSuccess: () => {
          qc.invalidateQueries({ queryKey: getListSizesQueryKey() });
          setNewName("");
          toast({ title: `سایز "${name}" اضافه شد` });
        },
        onError: () => toast({ title: "این سایز قبلاً وجود دارد", variant: "destructive" }),
      }
    );
  }

  function handleDelete() {
    if (!deleteId) return;
    deleteSize.mutate(
      { id: deleteId.id },
      {
        onSuccess: () => {
          qc.invalidateQueries({ queryKey: getListSizesQueryKey() });
          setDeleteId(null);
          toast({ title: "سایز حذف شد" });
        },
      }
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">سایزها</h1>
        <p className="text-muted-foreground text-sm">مدیریت سایزهای موجود برای محصولات</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Add new size */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Plus className="h-4 w-4" />
              افزودن سایز جدید
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-2">
              <Input
                placeholder="نام سایز (مثلاً XL یا 42)"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleAdd(newName)}
              />
              <Button onClick={() => handleAdd(newName)} disabled={!newName.trim()}>
                افزودن
              </Button>
            </div>

            <div>
              <p className="text-xs text-muted-foreground mb-2">سایزهای سریع:</p>
              <div className="flex flex-wrap gap-2">
                {QUICK_SIZES.map((s) => (
                  <button
                    key={s}
                    disabled={existingNames.has(s)}
                    onClick={() => handleAdd(s)}
                    className={`px-3 py-1 rounded text-xs border transition-all ${
                      existingNames.has(s)
                        ? "border-border text-muted-foreground cursor-not-allowed opacity-40"
                        : "border-primary/40 text-primary hover:bg-primary hover:text-primary-foreground cursor-pointer"
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Existing sizes */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Ruler className="h-4 w-4" />
              سایزهای موجود ({sizes?.length || 0})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-2">
                {[...Array(6)].map((_, i) => <div key={i} className="h-8 bg-muted rounded animate-pulse" />)}
              </div>
            ) : sizes?.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">هنوز سایزی تعریف نشده</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {(sizes || []).map((size) => (
                  <div key={size.id} className="flex items-center gap-1 bg-muted rounded-lg px-3 py-1 group">
                    <span className="text-sm font-medium">{size.name}</span>
                    <button
                      onClick={() => setDeleteId({ id: size.id, name: size.name })}
                      className="opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>حذف سایز</AlertDialogTitle>
            <AlertDialogDescription>آیا می‌خواهید سایز "{deleteId?.name}" را حذف کنید؟</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>انصراف</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground">حذف</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
