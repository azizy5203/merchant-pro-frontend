import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm, useFieldArray } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import * as XLSX from "xlsx";
import api from "@/lib/api";
import { formatCurrency, calculateSellingPrice } from "@/lib/utils";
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
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "@/hooks/use-toast";
import { getApiErrorMessage } from "@/lib/errors";
import { Plus, Pencil, Trash2, Box } from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

const productSchema = z.object({
  nameEn: z.string().min(1),
  nameAr: z.string().min(1),
  sku: z.string().optional(),
  categoryId: z.string().optional(),
  supplierId: z.string().optional(),
  unitId: z.string().min(1),
  costPrice: z.coerce.number().min(0),
  profitType: z.enum(["amount", "percentage"]),
  profitValue: z.coerce.number().min(0),
  sellingPrice: z.coerce.number().min(0),
  status: z.boolean(),
  stocks: z
    .array(
      z.object({
        warehouseId: z.string().min(1),
        quantity: z.coerce.number().min(0),
      })
    )
    .optional(),
});
type ProductForm = z.infer<typeof productSchema>;

interface Product extends Omit<ProductForm, "stocks"> {
  id: string;
  stocks?: { id: string; warehouseId: string; quantity: number }[];
}

export function ProductsPage() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [importOpen, setImportOpen] = useState(false);

  const { data: products = [], isLoading } = useQuery<Product[]>({
    queryKey: ["products"],
    queryFn: () => api.get("/products").then((r) => r.data),
  });
  const { data: categories = [] } = useQuery({
    queryKey: ["categories"],
    queryFn: () => api.get("/categories").then((r) => r.data),
  });
  const { data: suppliers = [] } = useQuery({
    queryKey: ["suppliers"],
    queryFn: () => api.get("/suppliers").then((r) => r.data),
  });
  const { data: units = [] } = useQuery({
    queryKey: ["units"],
    queryFn: () => api.get("/units").then((r) => r.data),
  });
  const { data: warehouses = [] } = useQuery({
    queryKey: ["warehouses"],
    queryFn: () => api.get("/warehouses").then((r) => r.data),
  });

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    control,
    watch,
    formState: { errors },
  } = useForm<ProductForm>({
    resolver: zodResolver(productSchema) as any,
    defaultValues: {
      profitType: "amount",
      status: true,
      profitValue: 0,
      costPrice: 0,
      sellingPrice: 0,
      sku: "",
      categoryId: "",
      supplierId: "",
      stocks: [],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "stocks",
  });

  const costPrice = watch("costPrice") || 0;
  const profitType = watch("profitType");
  const profitValue = watch("profitValue") || 0;
  const sellingPrice = watch("sellingPrice") || 0;

  // Sync pricing fields
  const updateSellingFromProfit = (
    cost: number,
    type: string,
    profit: number
  ) => {
    const val = calculateSellingPrice(cost, type as any, profit);
    setValue("sellingPrice", Number(val.toFixed(2)));
  };

  const updateProfitFromSelling = (
    cost: number,
    type: string,
    selling: number
  ) => {
    if (type === "amount") {
      setValue("profitValue", Number((selling - cost).toFixed(2)));
    } else {
      const p = cost > 0 ? ((selling - cost) / cost) * 100 : 0;
      setValue("profitValue", Number(p.toFixed(2)));
    }
  };

  const mutation = useMutation({
    mutationFn: (data: ProductForm) =>
      editing
        ? api.put(`/products/${editing.id}`, data)
        : api.post("/products", data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["products"] });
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
    mutationFn: (id: string) => api.delete(`/products/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["products"] }),
    onError: (error) =>
      toast({
        title: getApiErrorMessage(error, t("common.error")),
        variant: "destructive",
      }),
  });

  const handleSubmitForm = (data: ProductForm) => {
    mutation.mutate(data);
  };

  const openAdd = () => {
    setEditing(null);
    reset({
      nameEn: "",
      nameAr: "",
      sku: "",
      categoryId: "",
      supplierId: "",
      unitId: "",
      profitType: "amount",
      status: true,
      profitValue: 0,
      costPrice: 0,
      sellingPrice: 0,
      stocks: [],
    });
    setOpen(true);
  };
  const openEdit = (row: Product) => {
    setEditing(row);
    reset({
      nameEn: row.nameEn,
      nameAr: row.nameAr,
      sku: row.sku || "",
      categoryId: row.categoryId || "",
      supplierId: row.supplierId || "",
      unitId: row.unitId,
      profitType: row.profitType,
      status: row.status,
      profitValue: row.profitValue,
      costPrice: row.costPrice,
      sellingPrice: row.sellingPrice,
      stocks:
        row.stocks?.map((s) => ({
          warehouseId: s.warehouseId,
          quantity: s.quantity,
        })) || [],
    });
    setOpen(true);
  };

  const exportXlsx = () => {
    const ws = XLSX.utils.json_to_sheet(
      products.map((p: Product) => ({
        NameEN: p.nameEn,
        NameAR: p.nameAr,
        SKU: p.sku,
        CostPrice: p.costPrice,
        SellingPrice: p.sellingPrice,
        Status: p.status ? "Active" : "Inactive",
      }))
    );
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Products");
    XLSX.writeFile(wb, "products.xlsx");
  };

  const columns = [
    { key: "nameEn", header: t("products.nameEn") },
    { key: "sku", header: t("products.sku") },
    {
      key: "costPrice",
      header: t("products.costPrice"),
      render: (r: Product) => formatCurrency(r.costPrice),
    },
    {
      key: "sellingPrice",
      header: t("products.sellingPrice"),
      render: (r: Product) => (
        <span className="text-emerald-400">
          {formatCurrency(r.sellingPrice)}
        </span>
      ),
    },
    {
      key: "status",
      header: t("common.status"),
      render: (r: Product) => (
        <Badge variant={r.status ? "active" : "inactive"}>
          {r.status ? t("common.active") : t("common.inactive")}
        </Badge>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t("products.title")}</h1>
        <Button
          onClick={openAdd}
          className="gap-2"
          id="add-product-btn">
          <Plus className="w-4 h-4" /> {t("products.addProduct")}
        </Button>
      </div>

      <DataTable
        data={products as any}
        columns={columns as any}
        loading={isLoading}
        searchPlaceholder={t("products.searchProducts")}
        onExport={exportXlsx}
        onImport={() => setImportOpen(true)}
        onPrint={() => window.print()}
        actions={(row: any) => (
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

      {/* Add/Edit Dialog */}
      <Dialog
        open={open}
        onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editing ? t("products.editProduct") : t("products.addProduct")}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit((d: any) => handleSubmitForm(d))}>
            <div className="space-y-4 p-6 pt-0">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>{t("products.nameEn")} *</Label>
                  <Input {...register("nameEn")} />
                  {errors.nameEn && (
                    <p className="text-xs text-red-400">
                      {t("common.required")}
                    </p>
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label>{t("products.nameAr")} *</Label>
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

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>{t("products.sku")}</Label>
                  <Input {...register("sku")} />
                </div>
                <div className="space-y-1.5">
                  <Label>{t("products.unit")} *</Label>
                  <Select
                    onValueChange={(v) => setValue("unitId", v)}
                    defaultValue={editing?.unitId}>
                    <SelectTrigger
                      className={errors.unitId ? "border-red-400" : ""}>
                      <SelectValue placeholder={t("common.pleaseSelect")} />
                    </SelectTrigger>
                    <SelectContent>
                      {units.map((u: any) => (
                        <SelectItem
                          key={u.id}
                          value={u.id}>
                          {u.nameEn}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {errors.unitId && (
                    <p className="text-xs text-red-400">
                      {t("common.required")}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>{t("products.category")}</Label>
                  <Select
                    onValueChange={(v) => setValue("categoryId", v)}
                    defaultValue={editing?.categoryId}>
                    <SelectTrigger>
                      <SelectValue placeholder={t("common.pleaseSelect")} />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map((c: any) => (
                        <SelectItem
                          key={c.id}
                          value={c.id}>
                          {c.nameEn}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>{t("products.supplier")}</Label>
                  <Select
                    onValueChange={(v) => setValue("supplierId", v)}
                    defaultValue={editing?.supplierId}>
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
                </div>
              </div>

              {/* Pricing */}
              <div className="p-4 rounded-lg border border-border bg-secondary/20 space-y-4">
                <p className="text-sm font-semibold">
                  {t("common.price")} & {t("common.profit")}
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label>{t("products.costPrice")} *</Label>
                    <Input
                      type="number"
                      step="0.01"
                      {...register("costPrice", {
                        onChange: (e) =>
                          updateSellingFromProfit(
                            parseFloat(e.target.value) || 0,
                            profitType,
                            profitValue
                          ),
                      })}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>{t("products.profitType")}</Label>
                    <Select
                      onValueChange={(v: any) => {
                        setValue("profitType", v);
                        updateSellingFromProfit(costPrice, v, profitValue);
                      }}
                      value={profitType}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="amount">
                          {t("products.profitAmount")}
                        </SelectItem>
                        <SelectItem value="percentage">
                          {t("products.profitPercentage")}
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label>{t("products.profitValue")} *</Label>
                    <Input
                      type="number"
                      step="0.01"
                      {...register("profitValue", {
                        onChange: (e) =>
                          updateSellingFromProfit(
                            costPrice,
                            profitType,
                            parseFloat(e.target.value) || 0
                          ),
                      })}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>{t("products.sellingPrice")} *</Label>
                    <Input
                      type="number"
                      step="0.01"
                      {...register("sellingPrice", {
                        onChange: (e) =>
                          updateProfitFromSelling(
                            costPrice,
                            profitType,
                            parseFloat(e.target.value) || 0
                          ),
                      })}
                    />
                  </div>
                </div>

                {/* Profit Info Summary */}
                <div className="flex items-center gap-6 pt-1 border-t border-border/50 mt-2">
                  <div>
                    <p className="text-[10px] text-muted-foreground uppercase tracking-wider">
                      {t("products.profitPerUnit")}
                    </p>
                    <p className="text-sm font-semibold text-primary">
                      {formatCurrency(sellingPrice - costPrice)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] text-muted-foreground uppercase tracking-wider">
                      Margin
                    </p>
                    <p className="text-sm font-semibold text-emerald-400">
                      {costPrice > 0
                        ? (
                            ((sellingPrice - costPrice) / costPrice) *
                            100
                          ).toFixed(1)
                        : 0}
                      %
                    </p>
                  </div>
                </div>
              </div>

              {/* Stock Section */}
              <div className="space-y-4 border-t pt-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold flex items-center gap-2">
                    <Box className="w-4 h-4 text-primary" />
                    {t("products.stock")}
                  </h3>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => append({ warehouseId: "", quantity: 0 })}
                    className="h-8">
                    <Plus className="w-3.5 h-3.5 mr-1" />
                    {t("products.addStock")}
                  </Button>
                </div>

                <Accordion
                  type="multiple"
                  className="w-full">
                  {fields.map((field, index) => (
                    <AccordionItem
                      key={field.id}
                      value={field.id}
                      className="border rounded-lg mb-2 px-3 overflow-hidden">
                      <AccordionTrigger className="py-3 hover:no-underline">
                        <div className="flex items-center gap-3 text-sm">
                          <span className="bg-muted px-2 py-0.5 rounded text-xs font-mono">
                            #{index + 1}
                          </span>
                          <span>
                            {warehouses.find(
                              (w: any) =>
                                w.id === watch(`stocks.${index}.warehouseId`)
                            )?.nameEn || t("products.selectWarehouse")}
                          </span>
                          {Number(watch(`stocks.${index}.quantity`) || 0) >
                            0 && (
                            <Badge variant="secondary">
                              {watch(`stocks.${index}.quantity`)}
                            </Badge>
                          )}
                        </div>
                      </AccordionTrigger>
                      <AccordionContent className="pt-2 pb-4 space-y-4 border-t">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="space-y-1.5">
                            <Label>{t("invoices.warehouse")} *</Label>
                            <Select
                              onValueChange={(v) =>
                                setValue(`stocks.${index}.warehouseId`, v)
                              }
                              defaultValue={field.warehouseId}>
                              <SelectTrigger>
                                <SelectValue
                                  placeholder={t("common.pleaseSelect")}
                                />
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
                          </div>
                          <div className="space-y-1.5">
                            <Label>{t("common.quantity")} *</Label>
                            <Input
                              type="number"
                              {...register(`stocks.${index}.quantity`)}
                            />
                          </div>
                        </div>
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          onClick={() => remove(index)}
                          className="w-full h-8">
                          <Trash2 className="w-3.5 h-3.5 mr-1" />
                          {t("common.remove")}
                        </Button>
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>

                {fields.length === 0 && (
                  <div className="text-center py-6 border-2 border-dashed rounded-lg bg-muted/30">
                    <p className="text-sm text-muted-foreground italic">
                      {t("products.noStockAdded")}
                    </p>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-3">
                <Switch
                  id="prod-status"
                  checked={watch("status")}
                  onCheckedChange={(v) => setValue("status", v)}
                />
                <Label htmlFor="prod-status">{t("common.active")}</Label>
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

      <ImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        columns={[
          { key: "nameEn", label: "NameEN", required: true },
          { key: "nameAr", label: "NameAR", required: true },
          { key: "sku", label: "SKU" },
          { key: "costPrice", label: "CostPrice", required: true },
          { key: "profitValue", label: "ProfitValue" },
          { key: "sellingPrice", label: "SellingPrice" },
        ]}
        onImport={async (rows) => {
          try {
            const res = await api.post("/products/import", { rows });
            qc.invalidateQueries({ queryKey: ["products"] });
            return { errors: res.data?.errors ?? [] };
          } catch (e: any) {
            return { errors: [getApiErrorMessage(e, t("common.error"))] };
          }
        }}
        templateFilename="products-template"
      />
    </div>
  );
}
