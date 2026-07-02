import { useState } from "react";
import {
  useGetCategoryTree,
  useCreateCategory,
  useUpdateCategory,
  useDeleteCategory,
  getGetCategoryTreeQueryKey,
  useListCategories,
  getListCategoriesQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Plus, Edit, Trash2, ChevronDown, ChevronLeft, FolderOpen, Folder } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

type CategoryNode = {
  id: number;
  name: string;
  slug?: string | null;
  level: number;
  children?: CategoryNode[];
};

function CategoryRow({
  cat,
  depth = 0,
  onEdit,
  onDelete,
  onAddChild,
}: {
  cat: CategoryNode;
  depth?: number;
  onEdit: (cat: CategoryNode) => void;
  onDelete: (id: number, name: string) => void;
  onAddChild: (parentId: number, level: number) => void;
}) {
  const [open, setOpen] = useState(true);
  const hasChildren = cat.children && cat.children.length > 0;

  const levelColors: Record<number, string> = {
    1: "bg-primary/20 text-primary border-primary/30",
    2: "bg-blue-500/20 text-blue-400 border-blue-400/30",
    3: "bg-purple-500/20 text-purple-400 border-purple-400/30",
  };
  const levelLabels: Record<number, string> = { 1: "اصلی", 2: "سطح ۲", 3: "سطح ۳" };

  return (
    <div>
      <div
        className="flex items-center gap-3 py-2 px-3 rounded-lg hover:bg-muted/50 transition-colors group"
        style={{ paddingRight: `${depth * 24 + 12}px` }}
      >
        <button
          className="text-muted-foreground hover:text-foreground"
          onClick={() => setOpen(!open)}
          disabled={!hasChildren}
        >
          {hasChildren ? (
            open ? <ChevronDown className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4 rotate-180" />
          ) : (
            <span className="w-4 h-4 block" />
          )}
        </button>
        {hasChildren ? (
          <FolderOpen className="h-4 w-4 text-amber-400 shrink-0" />
        ) : (
          <Folder className="h-4 w-4 text-muted-foreground shrink-0" />
        )}
        <span className="font-medium text-sm flex-1">{cat.name}</span>
        {cat.slug && <span className="text-xs text-muted-foreground hidden sm:block">{cat.slug}</span>}
        <Badge variant="outline" className={`text-xs ${levelColors[cat.level] || ""}`}>
          {levelLabels[cat.level] || `سطح ${cat.level}`}
        </Badge>
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          {cat.level < 3 && (
            <Button
              variant="ghost"
              size="sm"
              className="h-7 px-2 text-xs"
              onClick={() => onAddChild(cat.id, cat.level + 1)}
            >
              <Plus className="h-3 w-3 ml-1" />
              زیرمجموعه
            </Button>
          )}
          <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={() => onEdit(cat)}>
            <Edit className="h-3 w-3" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="h-7 w-7 p-0 hover:text-destructive"
            onClick={() => onDelete(cat.id, cat.name)}
          >
            <Trash2 className="h-3 w-3" />
          </Button>
        </div>
      </div>
      {hasChildren && open && (
        <div>
          {cat.children!.map((child) => (
            <CategoryRow
              key={child.id}
              cat={child}
              depth={depth + 1}
              onEdit={onEdit}
              onDelete={onDelete}
              onAddChild={onAddChild}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function CategoriesPage() {
  const { toast } = useToast();
  const qc = useQueryClient();
  const { data: tree, isLoading } = useGetCategoryTree();
  const { data: flatList } = useListCategories();
  const createCategory = useCreateCategory();
  const updateCategory = useUpdateCategory();
  const deleteCategory = useDeleteCategory();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<{ id: number; name: string } | null>(null);
  const [editCat, setEditCat] = useState<CategoryNode | null>(null);
  const [form, setForm] = useState({ name: "", slug: "", parentId: "" });

  function invalidate() {
    qc.invalidateQueries({ queryKey: getGetCategoryTreeQueryKey() });
    qc.invalidateQueries({ queryKey: getListCategoriesQueryKey() });
  }

  function openCreate(parentId?: number, level?: number) {
    setEditCat(null);
    setForm({ name: "", slug: "", parentId: parentId ? String(parentId) : "" });
    setDialogOpen(true);
  }

  function openEdit(cat: CategoryNode) {
    setEditCat(cat);
    setForm({ name: cat.name, slug: cat.slug || "", parentId: "" });
    setDialogOpen(true);
  }

  function handleSubmit() {
    if (!form.name.trim()) return;
    if (editCat) {
      updateCategory.mutate(
        { id: editCat.id, data: { name: form.name, slug: form.slug || undefined } },
        {
          onSuccess: () => { invalidate(); setDialogOpen(false); toast({ title: "دسته‌بندی ویرایش شد" }); },
        }
      );
    } else {
      createCategory.mutate(
        { data: { name: form.name, slug: form.slug || undefined, parentId: form.parentId ? Number(form.parentId) : null } },
        {
          onSuccess: () => { invalidate(); setDialogOpen(false); toast({ title: "دسته‌بندی اضافه شد" }); },
        }
      );
    }
  }

  function handleDelete() {
    if (!deleteId) return;
    deleteCategory.mutate(
      { id: deleteId.id },
      {
        onSuccess: () => { invalidate(); setDeleteId(null); toast({ title: "دسته‌بندی حذف شد" }); },
      }
    );
  }

  const level1 = (flatList || []).filter((c) => c.level === 1);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">دسته‌بندی‌ها</h1>
          <p className="text-muted-foreground text-sm">ساختار سه سطحی دسته‌بندی محصولات</p>
        </div>
        <Button className="gap-2" onClick={() => openCreate()}>
          <Plus className="h-4 w-4" />
          دسته‌بندی جدید
        </Button>
      </div>

      <div className="grid gap-4 grid-cols-1 md:grid-cols-3 mb-2">
        {[
          { level: 1, label: "دسته‌های اصلی", color: "text-primary" },
          { level: 2, label: "زیردسته‌ها", color: "text-blue-400" },
          { level: 3, label: "زیرزیردسته‌ها", color: "text-purple-400" },
        ].map((l) => (
          <Card key={l.level}>
            <CardContent className="p-4 flex items-center justify-between">
              <span className="text-sm text-muted-foreground">{l.label}</span>
              <span className={`text-2xl font-bold ${l.color}`}>
                {(flatList || []).filter((c) => c.level === l.level).length}
              </span>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">درخت دسته‌بندی‌ها</CardTitle>
        </CardHeader>
        <CardContent className="p-2">
          {isLoading ? (
            <div className="space-y-2 p-4">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="h-8 bg-muted rounded animate-pulse" />
              ))}
            </div>
          ) : !tree?.length ? (
            <div className="text-center py-12 text-muted-foreground">هیچ دسته‌بندی‌ای وجود ندارد</div>
          ) : (
            <div className="space-y-1">
              {tree.map((cat) => (
                <CategoryRow
                  key={cat.id}
                  cat={cat}
                  onEdit={openEdit}
                  onDelete={(id, name) => setDeleteId({ id, name })}
                  onAddChild={(parentId, level) => openCreate(parentId, level)}
                />
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Create / Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editCat ? "ویرایش دسته‌بندی" : "دسته‌بندی جدید"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>نام دسته‌بندی *</Label>
              <Input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="مثلا: مردانه"
              />
            </div>
            <div className="space-y-2">
              <Label>Slug (اختیاری)</Label>
              <Input
                value={form.slug}
                onChange={(e) => setForm({ ...form, slug: e.target.value })}
                placeholder="men"
                dir="ltr"
              />
            </div>
            {!editCat && (
              <div className="space-y-2">
                <Label>دسته‌بندی والد (اختیاری)</Label>
                <Select value={form.parentId || "none"} onValueChange={(v) => setForm({ ...form, parentId: v === "none" ? "" : v })}>
                  <SelectTrigger>
                    <SelectValue placeholder="بدون والد (سطح ۱)" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">بدون والد (سطح ۱)</SelectItem>
                    {(flatList || []).filter(c => c.level < 3).map((c) => (
                      <SelectItem key={c.id} value={String(c.id)}>
                        {"—".repeat(c.level - 1)} {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>انصراف</Button>
            <Button onClick={handleSubmit} disabled={!form.name.trim()}>
              {editCat ? "ذخیره" : "ایجاد"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete confirmation */}
      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>حذف دسته‌بندی</AlertDialogTitle>
            <AlertDialogDescription>
              آیا می‌خواهید دسته‌بندی "{deleteId?.name}" را حذف کنید؟
            </AlertDialogDescription>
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
