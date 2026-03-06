import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import * as XLSX from "xlsx";
import api from "@/lib/api";
import { formatCurrency, formatDate } from "@/lib/utils";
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
import { Plus, CheckCircle, XCircle, Printer } from "lucide-react";

const disbSchema = z.object({
  amount: z.coerce.number().min(0.01),
  reason: z.string().min(1),
  category: z.enum(["operational", "salary", "logistics", "other"]),
  requester: z.string().min(1),
  notes: z.string().optional(),
});
type DisbForm = z.infer<typeof disbSchema>;

export function DisbursementsPage() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);

  const { data: disbursements = [], isLoading } = useQuery({
    queryKey: ["disbursements"],
    queryFn: () => api.get("/disbursements").then((r) => r.data),
  });

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<DisbForm>({
    resolver: zodResolver(disbSchema) as any,
    defaultValues: { category: "operational" },
  });

  const mutation = useMutation({
    mutationFn: (data: DisbForm) =>
      api.post("/disbursements", { ...data, status: "pending" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["disbursements"] });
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

  const approveMutation = useMutation({
    mutationFn: ({
      id,
      action,
    }: {
      id: string;
      action: "approve" | "reject";
    }) => api.patch(`/disbursements/${id}/${action}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["disbursements"] }),
    onError: (error) =>
      toast({
        title: getApiErrorMessage(error, t("common.error")),
        variant: "destructive",
      }),
  });

  const exportXlsx = () => {
    const ws = XLSX.utils.json_to_sheet(
      disbursements.map((d: any) => ({
        Date: formatDate(d.createdAt),
        Requester: d.requester,
        Reason: d.reason,
        Category: d.category,
        Amount: d.amount,
        Status: d.status,
      }))
    );
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Disbursements");
    XLSX.writeFile(wb, "disbursements.xlsx");
  };

  const columns = [
    {
      key: "createdAt",
      header: t("common.date"),
      render: (r: any) => (
        <span className="text-xs">{formatDate(r.createdAt)}</span>
      ),
    },
    { key: "requester", header: t("disbursements.requester") },
    { key: "reason", header: t("disbursements.reason") },
    {
      key: "category",
      header: t("disbursements.category"),
      render: (r: any) => (
        <Badge variant="secondary">
          {t(`disbursements.categories.${r.category}`)}
        </Badge>
      ),
    },
    {
      key: "amount",
      header: t("common.amount"),
      render: (r: any) => (
        <span className="font-semibold">{formatCurrency(r.amount)}</span>
      ),
    },
    {
      key: "status",
      header: t("common.status"),
      render: (r: any) => (
        <Badge variant={r.status as any}>{t(`common.${r.status}`)}</Badge>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t("disbursements.title")}</h1>
        <Button
          onClick={() => {
            reset({ category: "operational" });
            setOpen(true);
          }}
          className="gap-2"
          id="add-disbursement-btn">
          <Plus className="w-4 h-4" /> {t("disbursements.addRequest")}
        </Button>
      </div>

      <DataTable
        data={disbursements}
        columns={columns}
        loading={isLoading}
        onExport={exportXlsx}
        onPrint={() => window.print()}
        actions={(row) => (
          <>
            {row.status === "pending" && (
              <>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() =>
                    approveMutation.mutate({
                      id: row.id as string,
                      action: "approve",
                    })
                  }
                  className="h-8 w-8 text-emerald-400"
                  title={t("disbursements.approve")}>
                  <CheckCircle className="w-4 h-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() =>
                    approveMutation.mutate({
                      id: row.id as string,
                      action: "reject",
                    })
                  }
                  className="h-8 w-8 text-red-400"
                  title={t("disbursements.reject")}>
                  <XCircle className="w-4 h-4" />
                </Button>
              </>
            )}
            <Button
              variant="ghost"
              size="icon"
              onClick={() => window.print()}
              className="h-8 w-8">
              <Printer className="w-3.5 h-3.5" />
            </Button>
          </>
        )}
      />

      <Dialog
        open={open}
        onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("disbursements.addRequest")}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit((d: any) => mutation.mutate(d))}>
            <div className="space-y-4 p-6 pt-0">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>{t("common.amount")} (EGP) *</Label>
                  <Input
                    type="number"
                    step="0.01"
                    {...register("amount")}
                  />
                  {errors.amount && (
                    <p className="text-xs text-red-400">
                      {t("common.required")}
                    </p>
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label>{t("disbursements.requester")} *</Label>
                  <Input {...register("requester")} />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>{t("disbursements.reason")} *</Label>
                <Input {...register("reason")} />
                {errors.reason && (
                  <p className="text-xs text-red-400">{t("common.required")}</p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label>{t("disbursements.category")}</Label>
                <Select
                  onValueChange={(v: any) => setValue("category", v)}
                  defaultValue="operational">
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {["operational", "salary", "logistics", "other"].map(
                      (c) => (
                        <SelectItem
                          key={c}
                          value={c}>
                          {t(`disbursements.categories.${c}`)}
                        </SelectItem>
                      )
                    )}
                  </SelectContent>
                </Select>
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
                {t("common.save")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
