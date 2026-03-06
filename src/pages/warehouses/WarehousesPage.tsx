import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import * as XLSX from "xlsx";
import api from "@/lib/api";
import { DataTable } from "@/components/shared/DataTable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { toast } from "@/hooks/use-toast";
import { Plus, Pencil, Trash2, Eye } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { getApiErrorMessage } from "@/lib/errors";

const whSchema = z.object({
  nameEn: z.string().min(1),
  nameAr: z.string().min(1),
  location: z.string().optional(),
  manager: z.string().optional(),
  notes: z.string().optional(),
  status: z.boolean().default(true),
});
type WHForm = z.infer<typeof whSchema>;

export function WarehousesPage() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [stockWH, setStockWH] = useState<any>(null);

  const { data: warehouses = [], isLoading } = useQuery({
    queryKey: ["warehouses"],
    queryFn: () => api.get("/warehouses").then((r) => r.data),
  });

  const { data: stockView = [] } = useQuery({
    queryKey: ["warehouse-stock", stockWH?.id],
    queryFn: () =>
      api.get(`/warehouses/${stockWH?.id}/stock`).then((r) => r.data),
    enabled: !!stockWH,
  });

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<WHForm>({
    resolver: zodResolver(whSchema) as any,
    defaultValues: { status: true },
  });

  const mutation = useMutation({
    mutationFn: (data: WHForm) =>
      editing
        ? api.put(`/warehouses/${editing.id}`, data)
        : api.post("/warehouses", data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["warehouses"] });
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
    mutationFn: (id: string) => api.delete(`/warehouses/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["warehouses"] }),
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
    reset(row);
    setOpen(true);
  };

  const exportStock = () => {
    if (!stockView.length) return;
    const ws = XLSX.utils.json_to_sheet(stockView);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Stock");
    XLSX.writeFile(wb, `${stockWH?.nameEn}-stock.xlsx`);
  };

  const columns = [
    { key: "nameEn", header: t("warehouses.nameEn") },
    { key: "nameAr", header: t("warehouses.nameAr") },
    { key: "location", header: t("warehouses.location") },
    { key: "manager", header: t("warehouses.manager") },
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

  const stockColumns = [
    { key: "productName", header: t("dashboard.product") },
    { key: "sku", header: t("products.sku") },
    { key: "quantity", header: t("dashboard.qty") },
  ];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t("warehouses.title")}</h1>
        <Button
          onClick={openAdd}
          className="gap-2"
          id="add-warehouse-btn">
          <Plus className="w-4 h-4" /> {t("warehouses.addWarehouse")}
        </Button>
      </div>

      <DataTable
        data={warehouses}
        columns={columns}
        loading={isLoading}
        onPrint={() => window.print()}
        actions={(row) => (
          <>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setStockWH(row)}
              className="h-8 w-8 text-primary"
              title={t("warehouses.stockView")}>
              <Eye className="w-3.5 h-3.5" />
            </Button>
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

      {/* Stock View Dialog */}
      <Dialog
        open={!!stockWH}
        onOpenChange={() => setStockWH(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {t("warehouses.stockView")} — {stockWH?.nameEn}
            </DialogTitle>
          </DialogHeader>
          <div className="p-6 pt-0">
            <DataTable
              data={stockView}
              columns={stockColumns}
              onExport={exportStock}
              onPrint={() => window.print()}
            />
          </div>
        </DialogContent>
      </Dialog>

      {/* Add/Edit */}
      <Dialog
        open={open}
        onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editing
                ? t("warehouses.editWarehouse")
                : t("warehouses.addWarehouse")}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit((d: any) => mutation.mutate(d))}>
            <div className="space-y-4 p-6 pt-0">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>{t("warehouses.nameEn")} *</Label>
                  <Input {...register("nameEn")} />
                  {errors.nameEn && (
                    <p className="text-xs text-red-400">
                      {t("common.required")}
                    </p>
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label>{t("warehouses.nameAr")} *</Label>
                  <Input
                    {...register("nameAr")}
                    dir="rtl"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>{t("warehouses.location")}</Label>
                <Input {...register("location")} />
              </div>
              <div className="space-y-1.5">
                <Label>{t("warehouses.manager")}</Label>
                <Input {...register("manager")} />
              </div>
              <div className="space-y-1.5">
                <Label>{t("common.notes")}</Label>
                <Textarea
                  {...register("notes")}
                  rows={2}
                />
              </div>
              <div className="flex items-center gap-3">
                <Switch
                  id="wh-status"
                  checked={watch("status")}
                  onCheckedChange={(v) => setValue("status", v)}
                />
                <Label htmlFor="wh-status">{t("common.active")}</Label>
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
