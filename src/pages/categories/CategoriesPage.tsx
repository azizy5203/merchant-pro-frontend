import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import * as XLSX from "xlsx";
import api from "@/lib/api";
import { formatDate } from "@/lib/utils";
import { DataTable } from "@/components/shared/DataTable";
import { ImportModal } from "@/components/shared/ImportModal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";
import { getApiErrorMessage } from "@/lib/errors";
import { Plus, Pencil, Trash2, Eye } from "lucide-react";

// ===================== CATEGORIES =====================
const catSchema = z.object({
  nameEn: z.string().min(1),
  nameAr: z.string().min(1),
  description: z.string().optional(),
  parentId: z.string().optional(),
  status: z.boolean().default(true),
});
type CategoryForm = z.infer<typeof catSchema>;

export function CategoriesPage() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);

  const { data: cats = [], isLoading } = useQuery({
    queryKey: ["categories"],
    queryFn: () => api.get("/categories").then((r) => r.data),
  });

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<CategoryForm>({
    resolver: zodResolver(catSchema) as any,
    defaultValues: { status: true },
  });

  const mutation = useMutation({
    mutationFn: (data: CategoryForm) =>
      editing
        ? api.put(`/categories/${editing.id}`, data).then((r) => r.data)
        : api.post("/categories", data).then((r) => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["categories"] });
      toast({ title: t("common.success"), variant: "success" });
      setOpen(false);
      reset();
    },
    onError: (error) =>
      toast({
        title: getApiErrorMessage(error, t("common.error")),
        variant: "destructive",
      }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/categories/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["categories"] }),
    onError: (error) =>
      toast({
        title: getApiErrorMessage(error, t("common.error")),
        variant: "destructive",
      }),
  });

  const openAdd = () => {
    setEditing(null);
    reset({ status: true });
    setOpen(true);
  };
  const openEdit = (row: any) => {
    setEditing(row);
    reset({
      nameEn: row.nameEn,
      nameAr: row.nameAr,
      description: row.description,
      parentId: row.parentId,
      status: row.status,
    });
    setOpen(true);
  };

  const exportXlsx = () => {
    const ws = XLSX.utils.json_to_sheet(
      cats.map((c: any) => ({
        ID: c.id,
        NameEN: c.nameEn,
        NameAR: c.nameAr,
        Status: c.status ? "Active" : "Inactive",
      }))
    );
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Categories");
    XLSX.writeFile(wb, "categories.xlsx");
  };

  const columns = [
    { key: "nameEn", header: t("categories.nameEn") },
    { key: "nameAr", header: t("categories.nameAr") },
    {
      key: "status",
      header: t("common.status"),
      render: (r: any) => (
        <Badge variant={r.status ? "active" : "inactive"}>
          {r.status ? t("common.active") : t("common.inactive")}
        </Badge>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t("categories.title")}</h1>
        <Button
          onClick={openAdd}
          className="gap-2"
          id="add-category-btn">
          <Plus className="w-4 h-4" /> {t("categories.addCategory")}
        </Button>
      </div>

      <DataTable
        data={cats}
        columns={columns}
        loading={isLoading}
        onExport={exportXlsx}
        onPrint={() => window.print()}
        actions={(row) => (
          <>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => openEdit(row)}
              className="h-8 w-8">
              <Pencil className="w-3.5 h-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() =>
                confirm(t("common.confirmDelete")) &&
                deleteMutation.mutate(row.id as string)
              }
              className="h-8 w-8 text-red-400 hover:text-red-300">
              <Trash2 className="w-3.5 h-3.5" />
            </Button>
          </>
        )}
      />

      <Dialog
        open={open}
        onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editing
                ? t("categories.editCategory")
                : t("categories.addCategory")}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit((d: any) => mutation.mutate(d))}>
            <div className="space-y-4 p-6 pt-0">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>{t("categories.nameEn")} *</Label>
                  <Input {...register("nameEn")} />
                  {errors.nameEn && (
                    <p className="text-xs text-red-400">
                      {t("common.required")}
                    </p>
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label>{t("categories.nameAr")} *</Label>
                  <Input
                    {...register("nameAr")}
                    dir="rtl"
                  />
                  {errors.nameAr && (
                    <p className="text-xs text-red-400">
                      {t("common.required")}
                    </p>
                  )}
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>{t("common.description")}</Label>
                <Textarea
                  {...register("description")}
                  rows={2}
                />
              </div>
              <div className="space-y-1.5">
                <Label>{t("categories.parent")}</Label>
                <Select
                  onValueChange={(v) =>
                    setValue("parentId", v === "none" ? undefined : v)
                  }
                  value={watch("parentId") || "none"}>
                  <SelectTrigger>
                    <SelectValue placeholder={t("categories.noParent")} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">
                      {t("categories.noParent")}
                    </SelectItem>
                    {cats
                      .filter((c: any) => c.id !== editing?.id)
                      .map((c: any) => (
                        <SelectItem
                          key={c.id}
                          value={c.id}>
                          {c.nameEn}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center gap-3">
                <Switch
                  id="cat-status"
                  checked={watch("status")}
                  onCheckedChange={(v) => setValue("status", v)}
                />
                <Label htmlFor="cat-status">{t("common.active")}</Label>
              </div>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpen(false)}>
                {t("common.cancel")}
              </Button>
              <Button
                type="submit"
                disabled={mutation.isPending}>
                {mutation.isPending ? t("common.loading") : t("common.save")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
