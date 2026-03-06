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
import { InvoicePrint } from "@/components/shared/PrintLayout";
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
import { Plus, Printer, X, PlusCircle } from "lucide-react";

const lineSchema = z.object({
  productId: z.string().min(1),
  productName: z.string().optional(),
  unit: z.string().optional(),
  qty: z.coerce.number().min(1),
  unitPrice: z.coerce.number().min(0),
  profitPerUnit: z.coerce.number().optional(),
  lineTotal: z.coerce.number().optional(),
});

const invoiceSchema = z.object({
  invoiceNumber: z.string().min(1),
  clientId: z.string().min(1),
  warehouseId: z.string().min(1),
  lines: z.array(lineSchema).min(1),
  discountType: z.enum(["none", "amount", "percentage"]),
  discountValue: z.coerce.number().default(0),
  paidAmount: z.coerce.number().min(0),
  notes: z.string().optional(),
});
type InvoiceForm = z.infer<typeof invoiceSchema>;

interface InvoiceLine {
  productId: string;
  productName?: string;
  unit?: string;
  qty: number;
  unitPrice: number;
  profitPerUnit?: number;
  lineTotal?: number;
}

interface Invoice extends Omit<InvoiceForm, "lines"> {
  id: string;
  lines: InvoiceLine[];
  date: string;
  subtotal: number;
  discountAmount: number;
  grandTotal: number;
  remaining: number;
  status: string;
  clientName?: string;
  warehouseName?: string;
}

function StatusBadge({
  status,
  remaining,
}: {
  status: string;
  remaining?: number;
}) {
  const { t } = useTranslation();
  return (
    <div className="flex items-center gap-1.5">
      <Badge variant={status as any}>
        {t(`invoices.status.${status?.toLowerCase()}`) || status}
      </Badge>
      {status === "pending" && remaining && remaining > 0 && (
        <span className="text-xs text-amber-400">
          ({formatCurrency(remaining)})
        </span>
      )}
    </div>
  );
}

export function InvoicesPage() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Invoice | null>(null);
  const [printInvoice, setPrintInvoice] = useState<Invoice | null>(null);
  const [productSearch, setProductSearch] = useState("");
  const [productSearchIdx, setProductSearchIdx] = useState<number | null>(null);

  const { data: invoices = [], isLoading } = useQuery<Invoice[]>({
    queryKey: ["invoices"],
    queryFn: () => api.get("/invoices").then((r) => r.data),
  });
  const { data: clients = [] } = useQuery({
    queryKey: ["clients"],
    queryFn: () => api.get("/clients").then((r) => r.data),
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
  } = useForm<InvoiceForm>({
    resolver: zodResolver(invoiceSchema) as any,
    defaultValues: {
      invoiceNumber: generateInvoiceNumber(),
      discountType: "none",
      discountValue: 0,
      paidAmount: 0,
      lines: [{ productId: "", qty: 1, unitPrice: 0, lineTotal: 0 }],
    },
  });

  const { fields, append, remove } = useFieldArray({ control, name: "lines" });

  const lines = watch("lines") || [];
  const discountType = watch("discountType");
  const discountValue = watch("discountValue") || 0;
  const paidAmount = watch("paidAmount") || 0;
  const subtotal = lines.reduce(
    (s, l) => s + (l.qty || 0) * (l.unitPrice || 0),
    0
  );
  const discountAmount =
    discountType === "amount"
      ? discountValue
      : discountType === "percentage"
      ? (subtotal * discountValue) / 100
      : 0;
  const grandTotal = subtotal - discountAmount;
  const remaining = grandTotal - paidAmount;

  const invoiceStatus = () => {
    if (paidAmount >= grandTotal && grandTotal > 0) return "completed";
    if (paidAmount > 0) return "pending";
    return "new";
  };

  const mutation = useMutation({
    mutationFn: (data: InvoiceForm) => {
      const payload = {
        ...data,
        subtotal,
        discountAmount,
        grandTotal,
        remaining,
        status: invoiceStatus(),
        lines: data.lines.map((l: any) => ({
          ...l,
          lineTotal: (Number(l.qty) || 0) * (Number(l.unitPrice) || 0),
        })),
      };
      return editing
        ? api.put(`/invoices/${editing.id}`, payload)
        : api.post("/invoices", payload);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["invoices"] });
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
    mutationFn: (id: string) => api.patch(`/invoices/${id}/void`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["invoices"] });
      toast({ title: t("common.success"), variant: "success" });
    },
    onError: (error) =>
      toast({
        title: getApiErrorMessage(error, t("common.error")),
        variant: "destructive",
      }),
  });

  const openAdd = () => {
    setEditing(null);
    reset({
      invoiceNumber: generateInvoiceNumber(),
      discountType: "none",
      discountValue: 0,
      paidAmount: 0,
      lines: [{ productId: "", qty: 1, unitPrice: 0, lineTotal: 0 }],
    });
    setOpen(true);
  };

  const selectProduct = (idx: number, product: any) => {
    // Ensure numeric values are numbers, not Decimal objects or strings
    const price = Number(product.sellingPrice) || 0;
    const cost = Number(product.costPrice) || 0;

    setValue(`lines.${idx}.productId`, product.id);
    setValue(`lines.${idx}.productName`, product.nameEn);
    setValue(`lines.${idx}.unit`, product.unit?.nameEn || "");
    setValue(`lines.${idx}.unitPrice`, price);
    setValue(`lines.${idx}.profitPerUnit`, price - cost);
    setProductSearch("");
    setProductSearchIdx(null);
  };

  const exportXlsx = () => {
    const ws = XLSX.utils.json_to_sheet(
      invoices.map((inv: any) => ({
        InvoiceNumber: inv.invoiceNumber,
        Client: inv.client?.name || inv.client?.companyName || "-",
        Warehouse: inv.warehouse?.nameEn || "-",
        Date: formatDate(inv.date),
        Total: inv.grandTotal,
        Paid: inv.paidAmount,
        Remaining: inv.remaining,
        Status: inv.status,
      }))
    );
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Invoices");
    XLSX.writeFile(wb, "invoices.xlsx");
  };

  const handlePrint = (inv: any) => {
    setPrintInvoice(inv);
    setTimeout(() => window.print(), 500);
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
      key: "client",
      header: t("invoices.client"),
      render: (r: any) => r.client?.name || r.client?.companyName || "-",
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
      key: "paidAmount",
      header: t("common.paid"),
      render: (r: any) => formatCurrency(r.paidAmount),
    },
    {
      key: "status",
      header: t("common.status"),
      render: (r: any) => (
        <StatusBadge
          status={r.status}
          remaining={r.remaining}
        />
      ),
    },
  ];

  const filteredProducts = products
    .filter((p: any) => {
      if (!productSearch) return false;
      const term = productSearch.toLowerCase();
      // Ensure all checks are truly safe, especially if nameAr or sku are null
      const matchesEn = p.nameEn?.toLowerCase().includes(term);
      const matchesAr = p.nameAr?.toLowerCase().includes(term);
      const matchesSku = p.sku?.toLowerCase().includes(term);
      return matchesEn || matchesAr || matchesSku;
    })
    .slice(0, 10);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t("invoices.title")}</h1>
        <Button
          onClick={openAdd}
          className="gap-2"
          id="add-invoice-btn">
          <Plus className="w-4 h-4" /> {t("invoices.addInvoice")}
        </Button>
      </div>

      <DataTable
        data={invoices}
        columns={columns}
        loading={isLoading}
        onExport={exportXlsx}
        onPrint={() => window.print()}
        actions={(row) => (
          <>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => handlePrint(row)}
              className="h-8 w-8 text-primary"
              title={t("invoices.print")}>
              <Printer className="w-3.5 h-3.5" />
            </Button>
            {row.status !== "voided" && (
              <Button
                variant="ghost"
                size="icon"
                onClick={() =>
                  confirm(t("invoices.voidConfirm")) &&
                  voidMutation.mutate(row.id as string)
                }
                className="h-8 w-8 text-red-400"
                title={t("invoices.void")}>
                <X className="w-3.5 h-3.5" />
              </Button>
            )}
          </>
        )}
      />

      {/* Print overlay (hidden, shown on print) */}
      {printInvoice && (
        <div className="hidden print:block">
          <InvoicePrint invoice={printInvoice} />
        </div>
      )}

      {/* Create Invoice Dialog */}
      <Dialog
        open={open}
        onOpenChange={setOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{t("invoices.addInvoice")}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit((d: any) => mutation.mutate(d))}>
            <div className="space-y-4 p-6 pt-0">
              {/* Header */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <Label>{t("invoices.invoiceNumber")}</Label>
                  <Input {...register("invoiceNumber")} />
                </div>
                <div className="space-y-1.5">
                  <Label>{t("invoices.client")} *</Label>
                  <Select onValueChange={(v) => setValue("clientId", v)}>
                    <SelectTrigger>
                      <SelectValue placeholder={t("common.pleaseSelect")} />
                    </SelectTrigger>
                    <SelectContent>
                      {clients.map((c: any) => (
                        <SelectItem
                          key={c.id}
                          value={c.id}>
                          {c.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {errors.clientId && (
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

              {/* Lines */}
              <div className="rounded-lg border border-border">
                <div className="bg-secondary/30 px-4 py-2 flex items-center justify-between">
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
                        unitPrice: 0,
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
                    const lineTotal = (line.qty || 0) * (line.unitPrice || 0);
                    return (
                      <div
                        key={field.id}
                        className={`p-3 grid grid-cols-1 md:grid-cols-12 gap-2 items-center relative ${
                          productSearchIdx === idx ? "z-50" : "z-0"
                        }`}>
                        {/* Product search */}
                        <div className="col-span-1 md:col-span-4 relative">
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
                              // If there is already a product name, use it as initial search
                              // only if productSearch is currently empty.
                              if (!productSearch) {
                                setProductSearch(
                                  lines?.[idx]?.productName || ""
                                );
                              }
                              setProductSearchIdx(idx);
                            }}
                            onBlur={() => {
                              // Small timeout to allow button click to fire
                              setTimeout(() => {
                                if (productSearchIdx === idx) {
                                  // Clear search so it's fresh for the next one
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

                        {/* Unit */}
                        <div className="col-span-1 md:col-span-2">
                          <Input
                            value={lines[idx]?.unit || ""}
                            readOnly
                            className="text-xs bg-secondary/50 cursor-not-allowed"
                            placeholder={t("products.unit")}
                          />
                        </div>

                        {/* Qty */}
                        <div className="col-span-1 md:col-span-1">
                          <Input
                            type="number"
                            min={1}
                            {...register(`lines.${idx}.qty`)}
                            className="text-xs"
                          />
                        </div>

                        {/* Unit Price */}
                        <div className="col-span-1 md:col-span-2">
                          <Input
                            type="number"
                            step="0.01"
                            {...register(`lines.${idx}.unitPrice`)}
                            className="text-xs"
                          />
                        </div>

                        {/* Profit info */}
                        <div className="col-span-1 md:col-span-1 text-xs text-primary text-start md:text-center">
                          {lines[idx]?.profitPerUnit
                            ? `+${formatCurrency(lines[idx].profitPerUnit!)}`
                            : ""}
                        </div>

                        {/* Line total */}
                        <div className="col-span-1 md:col-span-1 text-xs font-medium text-start md:text-end">
                          {formatCurrency(lineTotal)}
                        </div>

                        {/* Remove */}
                        <div className="col-span-1 md:col-span-1 flex justify-start md:justify-end">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => fields.length > 1 && remove(idx)}
                            className="h-7 w-7 text-red-400">
                            <X className="w-3 h-3" />
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Totals */}
              <div className="flex justify-end">
                <div className="w-full md:w-72 space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">
                      {t("invoices.subtotal")}
                    </span>
                    <span>{formatCurrency(subtotal)}</span>
                  </div>

                  {/* Discount */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2 items-center">
                    <Select
                      onValueChange={(v: any) => setValue("discountType", v)}
                      defaultValue="none">
                      <SelectTrigger className="text-xs h-8">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">No Discount</SelectItem>
                        <SelectItem value="amount">EGP</SelectItem>
                        <SelectItem value="percentage">%</SelectItem>
                      </SelectContent>
                    </Select>
                    {discountType !== "none" && (
                      <Input
                        type="number"
                        step="0.01"
                        {...register("discountValue")}
                        className="text-xs h-8 md:col-span-2"
                        placeholder="Discount"
                      />
                    )}
                  </div>
                  {discountAmount > 0 && (
                    <div className="flex justify-between text-sm text-red-400">
                      <span>{t("invoices.discountAmount")}</span>
                      <span>-{formatCurrency(discountAmount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between font-bold border-t border-border pt-2">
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
                      {t("invoices.remainingAmount")}
                    </span>
                    <span
                      className={
                        remaining > 0
                          ? "text-amber-400 font-semibold"
                          : "text-emerald-400"
                      }>
                      {formatCurrency(remaining)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    <span className="text-xs text-muted-foreground">
                      {t("common.status")}:
                    </span>
                    <Badge variant={invoiceStatus() as any}>
                      {t(`invoices.status.${invoiceStatus()}`)}
                    </Badge>
                  </div>
                </div>
              </div>

              {/* Notes */}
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
