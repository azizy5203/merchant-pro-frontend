import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import api from "@/lib/api";
import { DataTable } from "@/components/shared/DataTable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { toast } from "@/hooks/use-toast";
import { getApiErrorMessage } from "@/lib/errors";
import { Plus, Pencil, Trash2 } from "lucide-react";

const unitSchema = z.object({
  nameEn: z.string().min(1),
  nameAr: z.string().min(1),
});
type UnitForm = z.infer<typeof unitSchema>;

const DEFAULT_UNITS = [
  { nameEn: "Piece", nameAr: "قطعة" },
  { nameEn: "Box", nameAr: "علبة" },
  { nameEn: "Carton", nameAr: "كرتون" },
  { nameEn: "Kg", nameAr: "كيلوغرام" },
  { nameEn: "Gram", nameAr: "جرام" },
  { nameEn: "Liter", nameAr: "لتر" },
  { nameEn: "Pack", nameAr: "عبوة" },
  { nameEn: "Bag", nameAr: "كيس" },
  { nameEn: "Dozen", nameAr: "دزينة" },
  { nameEn: "Pallet", nameAr: "بالية" },
];

export function UnitsPage() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);

  const { data: units = [], isLoading } = useQuery({
    queryKey: ["units"],
    queryFn: () => api.get("/units").then((r) => r.data),
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<UnitForm>({
    resolver: zodResolver(unitSchema),
  });

  const mutation = useMutation({
    mutationFn: (data: UnitForm) =>
      editing
        ? api.put(`/units/${editing.id}`, data)
        : api.post("/units", data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["units"] });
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
    mutationFn: (id: string) => api.delete(`/units/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["units"] }),
    onError: (error) =>
      toast({
        title: getApiErrorMessage(error, t("common.error")),
        variant: "destructive",
      }),
  });

  const openAdd = () => {
    setEditing(null);
    reset();
    setOpen(true);
  };
  const openEdit = (row: any) => {
    setEditing(row);
    reset({ nameEn: row.nameEn, nameAr: row.nameAr });
    setOpen(true);
  };

  const columns = [
    { key: "nameEn", header: t("units.nameEn") },
    { key: "nameAr", header: t("units.nameAr") },
  ];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t("units.title")}</h1>
        <Button
          onClick={openAdd}
          className="gap-2"
          id="add-unit-btn">
          <Plus className="w-4 h-4" /> {t("units.addUnit")}
        </Button>
      </div>

      <DataTable
        data={units}
        columns={columns}
        loading={isLoading}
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
              className="h-8 w-8 text-red-400">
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
              {editing ? t("units.editUnit") : t("units.addUnit")}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit((d) => mutation.mutate(d))}>
            <div className="space-y-4 p-6 pt-0">
              <div className="space-y-1.5">
                <Label>{t("units.nameEn")} *</Label>
                <Input {...register("nameEn")} />
                {errors.nameEn && (
                  <p className="text-xs text-red-400">{t("common.required")}</p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label>{t("units.nameAr")} *</Label>
                <Input
                  {...register("nameAr")}
                  dir="rtl"
                />
                {errors.nameAr && (
                  <p className="text-xs text-red-400">{t("common.required")}</p>
                )}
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
                {t("common.save")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
