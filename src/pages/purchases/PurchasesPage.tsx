import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm, useFieldArray } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import * as XLSX from "xlsx";
import api from "@/lib/api";
import { formatCurrency, formatDate, generateInvoiceNumber } from "@/lib/utils";
import { DataTable } from "@/components/shared/DataTable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "@/hooks/use-toast";
import { getApiErrorMessage } from "@/lib/errors";
import { Plus, X, PlusCircle } from "lucide-react";

const lineSchema = z.object({
  productId: z.string().min(1),
  productName: z.string().optional(),
  unit: z.string().optional(),
  qty: z.coerce.number().min(1),
  unitCost: z.coerce.number().min(0),
  lineTotal: z.coerce.number().optional(),
});

const purchaseSchema = z.object({
  invoiceNumber: z.string().min(1),
  supplierId: z.string().min(1),
  warehouseId: z.string().min(1),
  lines: z.array(lineSchema).min(1),
  paidAmount: z.coerce.number().min(0),
  notes: z.string().optional(),
});
type PurchaseForm = z.infer<typeof purchaseSchema>;

interface PurchaseLine {
  productId: string;
  productName?: string;
  unit?: string;
  qty: number;
  unitCost: number;
  lineTotal?: number;
}

interface Purchase extends Omit<PurchaseForm, "lines"> {
  id: string;
  lines: PurchaseLine[];
  date: string;
  grandTotal: number;
  remaining: number;
  status: string;
  supplierName?: string;
  warehouseName?: string;
}

export function PurchasesPage() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [productSearch, setProductSearch] = useState("");
  const [productSearchIdx, setProductSearchIdx] = useState<number | null>(null);

  const { data: purchases = [], isLoading } = useQuery<Purchase[]>({
    queryKey: ["purchases"],
    queryFn: () => api.get("/purchases").then((r) => r.data),
  });
  const { data: suppliers = [] } = useQuery({
    queryKey: ["suppliers"],
    queryFn: () => api.get("/suppliers").then((r) => r.data),
  });
  const { data: warehouses = [] } = useQuery({
    queryKey: ["warehouses"],
    queryFn: () => api.get("/warehouses").then((r) => r.data),
  });
  const { data: products = [] } = useQuery({
    queryKey: ["products"],
    queryFn: () => api.get("/products").then((r) => r.data),
  });

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    control,
    formState: { errors },
  } = useForm<PurchaseForm>({
    resolver: zodResolver(purchaseSchema) as any,
    defaultValues: {
      invoiceNumber: generateInvoiceNumber("PO"),
      paidAmount: 0,
      lines: [{ productId: "", qty: 1, unitCost: 0, lineTotal: 0 }],
    },
  });

  const { fields, append, remove } = useFieldArray({ control, name: "lines" });

  const lines = watch("lines") || [];
  const paidAmount = watch("paidAmount") || 0;
  const grandTotal = lines.reduce(
    (s, l) => s + (l.qty || 0) * (l.unitCost || 0),
    0
  );
  const remaining = grandTotal - paidAmount;
  const status =
    paidAmount >= grandTotal && grandTotal > 0
      ? "completed"
      : paidAmount > 0
      ? "pending"
      : "new";

  const mutation = useMutation({
    mutationFn: (data: PurchaseForm) => {
      const payload = {
        ...data,
        grandTotal,
        remaining,
        status,
        lines: data.lines.map((l: any) => ({
          ...l,
          lineTotal: (Number(l.qty) || 0) * (Number(l.unitCost) || 0),
        })),
      };
      return api.post("/purchases", payload);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["purchases"] });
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

  const voidMutation = useMutation({
    mutationFn: (id: string) => api.patch(`/purchases/${id}/void`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["purchases"] });
      toast({ title: t("common.success"), variant: "success" });
    },
    onError: (error) =>
      toast({
        title: getApiErrorMessage(error, t("common.error")),
        variant: "destructive",
      }),
  });

  const filteredProducts = products
    .filter((p: any) => {
      if (!productSearch) return false;
      const term = productSearch.toLowerCase();
      const matchesEn = p.nameEn?.toLowerCase().includes(term);
      const matchesAr = p.nameAr?.toLowerCase().includes(term);
      const matchesSku = p.sku?.toLowerCase().includes(term);
      return matchesEn || matchesAr || matchesSku;
    })
    .slice(0, 10);

  const selectProduct = (idx: number, product: any) => {
    const cost = Number(product.costPrice) || 0;
    setValue(`lines.${idx}.productId`, product.id);
    setValue(`lines.${idx}.productName`, product.nameEn);
    setValue(`lines.${idx}.unit`, product.unit?.nameEn || "");
    setValue(`lines.${idx}.unitCost`, cost);
    setProductSearch("");
    setProductSearchIdx(null);
  };

  const exportXlsx = () => {
    const ws = XLSX.utils.json_to_sheet(
      purchases.map((p: any) => ({
        Ref: p.invoiceNumber,
        Supplier: p.supplier?.name || "-",
        Warehouse: p.warehouse?.nameEn || "-",
        Date: formatDate(p.date),
        Total: p.grandTotal,
        Paid: p.paidAmount,
        Remaining: p.remaining,
        Status: p.status,
      }))
    );
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Purchases");
    XLSX.writeFile(wb, "purchases.xlsx");
  };

  const columns = [
    {
      key: "invoiceNumber",
      header: t("invoices.invoiceNumber"),
      render: (r: any) => (
        <span className="font-mono text-primary text-xs">
          {r.invoiceNumber}
        </span>
      ),
    },
    {
      key: "supplier",
      header: t("purchases.supplier"),
      render: (r: any) => r.supplier?.name || "-",
    },
    {
      key: "warehouse",
      header: t("invoices.warehouse"),
      render: (r: any) => r.warehouse?.nameEn || "-",
    },
    {
      key: "date",
      header: t("common.date"),
      render: (r: any) => <span className="text-xs">{formatDate(r.date)}</span>,
    },
    {
      key: "grandTotal",
      header: t("common.total"),
      render: (r: any) => formatCurrency(r.grandTotal),
    },
    {
      key: "remaining",
      header: t("purchases.debtToSupplier"),
      render: (r: any) => (
        <span className={r.remaining > 0 ? "text-amber-400 font-semibold" : ""}>
          {formatCurrency(r.remaining || 0)}
        </span>
      ),
    },
    {
      key: "status",
      header: t("common.status"),
      render: (r: any) => (
        <div className="flex items-center gap-1.5">
          <Badge variant={r.status as any}>
            {t(`invoices.status.${r.status?.toLowerCase()}`)}
          </Badge>
          {r.status === "pending" && r.remaining > 0 && (
            <span className="text-xs text-amber-400">
              ({formatCurrency(r.remaining)})
            </span>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t("purchases.title")}</h1>
        <Button
          onClick={() => {
            reset({
              invoiceNumber: generateInvoiceNumber("PO"),
              paidAmount: 0,
              lines: [{ productId: "", qty: 1, unitCost: 0, lineTotal: 0 }],
            });
            setOpen(true);
          }}
          className="gap-2"
          id="add-purchase-btn">
          <Plus className="w-4 h-4" /> {t("purchases.addInvoice")}
        </Button>
      </div>

      <DataTable
        data={purchases}
        columns={columns}
        loading={isLoading}
        onExport={exportXlsx}
        onPrint={() => window.print()}
        actions={(row) => (
          <>
            {row.status !== "voided" && (
              <Button
                variant="ghost"
                size="icon"
                onClick={() =>
                  confirm(t("invoices.voidConfirm")) &&
                  voidMutation.mutate(row.id as string)
                }
                className="h-8 w-8 text-red-400">
                <X className="w-3.5 h-3.5" />
              </Button>
            )}
          </>
        )}
      />

      <Dialog
        open={open}
        onOpenChange={setOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{t("purchases.addInvoice")}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit((d: any) => mutation.mutate(d))}>
            <div className="space-y-4 p-6 pt-0">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <Label>{t("purchases.invoiceRef")}</Label>
                  <Input {...register("invoiceNumber")} />
                </div>
                <div className="space-y-1.5">
                  <Label>{t("purchases.supplier")} *</Label>
                  <Select onValueChange={(v) => setValue("supplierId", v)}>
                    <SelectTrigger>
                      <SelectValue placeholder={t("common.pleaseSelect")} />
                    </SelectTrigger>
                    <SelectContent>
                      {suppliers.map((s: any) => (
                        <SelectItem
                          key={s.id}
                          value={s.id}>
                          {s.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {errors.supplierId && (
                    <p className="text-xs text-red-400">
                      {t("common.required")}
                    </p>
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label>{t("invoices.warehouse")} *</Label>
                  <Select onValueChange={(v) => setValue("warehouseId", v)}>
                    <SelectTrigger>
                      <SelectValue placeholder={t("common.pleaseSelect")} />
                    </SelectTrigger>
                    <SelectContent>
                      {warehouses.map((w: any) => (
                        <SelectItem
                          key={w.id}
                          value={w.id}>
                          {w.nameEn}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {errors.warehouseId && (
                    <p className="text-xs text-red-400">
                      {t("common.required")}
                    </p>
                  )}
                </div>
              </div>

              <div className="rounded-lg border border-border">
                <div className="bg-secondary/30 px-4 py-2 flex justify-between">
                  <p className="text-sm font-medium">
                    {t("invoices.products")}
                  </p>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="gap-1 text-xs"
                    onClick={() =>
                      append({
                        productId: "",
                        qty: 1,
                        unitCost: 0,
                        lineTotal: 0,
                      })
                    }>
                    <PlusCircle className="w-3.5 h-3.5" />{" "}
                    {t("invoices.addLine")}
                  </Button>
                </div>
                <div className="divide-y divide-border/50 pb-32">
                  {fields.map((field, idx) => {
                    const line = lines[idx] || {};
                    const lineTotal = (line.qty || 0) * (line.unitCost || 0);
                    return (
                      <div
                        key={field.id}
                        className={`p-3 grid grid-cols-1 md:grid-cols-12 gap-2 items-center relative ${
                          productSearchIdx === idx ? "z-50" : "z-0"
                        }`}>
                        <div className="col-span-1 md:col-span-5 relative">
                          <Input
                            placeholder={t("invoices.searchProduct")}
                            value={
                              productSearchIdx === idx
                                ? productSearch
                                : lines?.[idx]?.productName || ""
                            }
                            onChange={(e) => {
                              setProductSearch(e.target.value);
                              setProductSearchIdx(idx);
                            }}
                            onFocus={() => {
                              if (!productSearch) {
                                setProductSearch(
                                  lines?.[idx]?.productName || ""
                                );
                              }
                              setProductSearchIdx(idx);
                            }}
                            onBlur={() => {
                              setTimeout(() => {
                                if (productSearchIdx === idx) {
                                  setProductSearch("");
                                  setProductSearchIdx(null);
                                }
                              }, 250);
                            }}
                            className="text-xs"
                          />
                          {productSearchIdx === idx && productSearch && (
                            <div className="absolute top-full start-0 end-0 z-50 bg-card border border-border rounded-md shadow-lg mt-1 max-h-52 overflow-y-auto">
                              {filteredProducts.length > 0 ? (
                                filteredProducts.map((p: any) => (
                                  <button
                                    key={p.id}
                                    type="button"
                                    className="w-full text-start px-3 py-2 text-xs hover:bg-secondary transition-colors border-b border-border/50 last:border-0"
                                    onClick={() => selectProduct(idx, p)}>
                                    <div className="font-medium flex items-center justify-between">
                                      <span>{p.nameEn}</span>
                                      <span className="text-muted-foreground text-[10px] font-mono">
                                        {p.sku || ""}
                                      </span>
                                    </div>
                                    {p.nameAr && (
                                      <div
                                        className="text-muted-foreground text-[10px]"
                                        dir="rtl">
                                        {p.nameAr}
                                      </div>
                                    )}
                                  </button>
                                ))
                              ) : (
                                <div className="px-3 py-4 text-xs text-center text-muted-foreground italic">
                                  {t("common.noData")}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                        <div className="col-span-1 md:col-span-2">
                          <Input
                            value={lines[idx]?.unit || ""}
                            readOnly
                            className="text-xs bg-secondary/50"
                          />
                        </div>
                        <div className="col-span-1 md:col-span-2">
                          <Input
                            type="number"
                            min={1}
                            {...register(`lines.${idx}.qty`)}
                            className="text-xs"
                          />
                        </div>
                        <div className="col-span-1 md:col-span-2">
                          <Input
                            type="number"
                            step="0.01"
                            {...register(`lines.${idx}.unitCost`)}
                            className="text-xs"
                          />
                        </div>
                        <div className="col-span-1 md:col-span-1 text-xs text-start md:text-end">
                          {formatCurrency(lineTotal)}
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => fields.length > 1 && remove(idx)}
                          className="h-7 w-7 text-red-400">
                          <X className="w-3 h-3" />
                        </Button>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-end">
                <div className="w-full md:w-72 space-y-2">
                  <div className="flex justify-between font-bold text-sm border-t border-border pt-2">
                    <span>{t("invoices.grandTotal")}</span>
                    <span>{formatCurrency(grandTotal)}</span>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">
                      {t("invoices.paidAmount")}
                    </Label>
                    <Input
                      type="number"
                      step="0.01"
                      {...register("paidAmount")}
                      className="h-8"
                    />
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">
                      {t("purchases.debtToSupplier")}
                    </span>
                    <span
                      className={
                        remaining > 0 ? "text-amber-400 font-semibold" : ""
                      }>
                      {formatCurrency(remaining)}
                    </span>
                  </div>
                  <Badge variant={status as any}>
                    {t(`invoices.status.${status}`)}
                  </Badge>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>{t("common.notes")}</Label>
                <Textarea
                  {...register("notes")}
                  rows={2}
                />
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
