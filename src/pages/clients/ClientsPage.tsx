import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import * as XLSX from "xlsx";
import api from "@/lib/api";
import { formatCurrency } from "@/lib/utils";
import { DataTable } from "@/components/shared/DataTable";
import { ImportModal } from "@/components/shared/ImportModal";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "@/hooks/use-toast";
import { getApiErrorMessage } from "@/lib/errors";
import { Plus, Pencil, Trash2, Eye } from "lucide-react";

const clientSchema = z.object({
  name: z.string().min(1),
  companyName: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email().optional().or(z.literal("")),
  address: z.string().optional(),
  city: z.string().optional(),
  clientType: z.enum(["market", "supermarket", "wholesale", "retail"]),
  notes: z.string().optional(),
  status: z.boolean().default(true),
});
type ClientForm = z.infer<typeof clientSchema>;

export function ClientsPage() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [statementClient, setStatementClient] = useState<any>(null);

  const { data: clients = [], isLoading } = useQuery({
    queryKey: ["clients"],
    queryFn: () => api.get("/clients").then((r) => r.data),
  });

  const { data: statement = { invoices: [], totalDebt: 0 } } = useQuery({
    queryKey: ["client-statement", statementClient?.id],
    queryFn: () =>
      api.get(`/clients/${statementClient?.id}/statement`).then((r) => r.data),
    enabled: !!statementClient,
  });

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<ClientForm>({
    resolver: zodResolver(clientSchema) as any,
    defaultValues: { clientType: "wholesale", status: true },
  });

  const mutation = useMutation({
    mutationFn: (data: ClientForm) =>
      editing
        ? api.put(`/clients/${editing.id}`, data)
        : api.post("/clients", data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["clients"] });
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
    mutationFn: (id: string) => api.delete(`/clients/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["clients"] }),
    onError: (error) =>
      toast({
        title: getApiErrorMessage(error, t("common.error")),
        variant: "destructive",
      }),
  });

  const openAdd = () => {
    setEditing(null);
    reset({ clientType: "wholesale", status: true });
    setOpen(true);
  };
  const openEdit = (row: any) => {
    setEditing(row);
    reset(row);
    setOpen(true);
  };

  const exportXlsx = () => {
    const ws = XLSX.utils.json_to_sheet(
      clients.map((c: any) => ({
        Name: c.name,
        Company: c.companyName,
        Phone: c.phone,
        Email: c.email,
        City: c.city,
        Type: c.clientType,
        Balance: c.balance,
      }))
    );
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Clients");
    XLSX.writeFile(wb, "clients.xlsx");
  };

  const columns = [
    { key: "name", header: t("common.name") },
    { key: "companyName", header: t("clients.companyName") },
    { key: "phone", header: t("common.phone") },
    {
      key: "clientType",
      header: t("clients.clientType"),
      render: (r: any) => (
        <Badge variant="secondary">{t(`clients.${r.clientType}`)}</Badge>
      ),
    },
    {
      key: "balance",
      header: t("clients.balance"),
      render: (r: any) => (
        <span className={r.balance > 0 ? "text-red-400 font-semibold" : ""}>
          {formatCurrency(r.balance || 0)}
        </span>
      ),
    },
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
        <h1 className="text-2xl font-bold">{t("clients.title")}</h1>
        <Button
          onClick={openAdd}
          className="gap-2"
          id="add-client-btn">
          <Plus className="w-4 h-4" /> {t("clients.addClient")}
        </Button>
      </div>

      <DataTable
        data={clients}
        columns={columns}
        loading={isLoading}
        onExport={exportXlsx}
        onImport={() => setImportOpen(true)}
        onPrint={() => window.print()}
        actions={(row) => (
          <>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setStatementClient(row)}
              className="h-8 w-8 text-primary">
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

      {/* Statement Dialog */}
      <Dialog
        open={!!statementClient}
        onOpenChange={() => setStatementClient(null)}>
        <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {t("clients.statement")} — {statementClient?.name}
            </DialogTitle>
          </DialogHeader>
          <div className="p-6 pt-0 space-y-4">
            <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-lg">
              <p className="text-sm text-muted-foreground">
                {t("clients.totalDebt")}
              </p>
              <p className="text-2xl font-bold text-red-400">
                {formatCurrency(statement.totalDebt)}
              </p>
            </div>
            <DataTable
              data={statement.invoices}
              columns={[
                { key: "invoiceNumber", header: t("invoices.invoiceNumber") },
                { key: "date", header: t("common.date") },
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
                  key: "remaining",
                  header: t("common.remaining"),
                  render: (r: any) => (
                    <span className="text-red-400">
                      {formatCurrency(r.remaining)}
                    </span>
                  ),
                },
                {
                  key: "status",
                  header: t("common.status"),
                  render: (r: any) => (
                    <Badge variant={r.status as any}>{r.status}</Badge>
                  ),
                },
              ]}
            />
          </div>
        </DialogContent>
      </Dialog>

      {/* Add/Edit Dialog */}
      <Dialog
        open={open}
        onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {editing ? t("clients.editClient") : t("clients.addClient")}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit((d: any) => mutation.mutate(d))}>
            <div className="space-y-4 p-6 pt-0">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>{t("common.name")} *</Label>
                  <Input {...register("name")} />
                  {errors.name && (
                    <p className="text-xs text-red-400">
                      {t("common.required")}
                    </p>
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label>{t("clients.companyName")}</Label>
                  <Input {...register("companyName")} />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>{t("common.phone")}</Label>
                  <Input {...register("phone")} />
                </div>
                <div className="space-y-1.5">
                  <Label>{t("common.email")}</Label>
                  <Input
                    {...register("email")}
                    type="email"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>{t("common.address")}</Label>
                  <Input {...register("address")} />
                </div>
                <div className="space-y-1.5">
                  <Label>{t("common.city")}</Label>
                  <Input {...register("city")} />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>{t("clients.clientType")}</Label>
                <Select
                  onValueChange={(v: any) => setValue("clientType", v)}
                  defaultValue={watch("clientType")}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {["market", "supermarket", "wholesale", "retail"].map(
                      (t2) => (
                        <SelectItem
                          key={t2}
                          value={t2}>
                          {t(`clients.${t2}`)}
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
              <div className="flex items-center gap-3">
                <Switch
                  id="client-status"
                  checked={watch("status")}
                  onCheckedChange={(v) => setValue("status", v)}
                />
                <Label htmlFor="client-status">{t("common.active")}</Label>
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

      <ImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        columns={[
          { key: "name", label: "Name", required: true },
          { key: "companyName", label: "CompanyName" },
          { key: "phone", label: "Phone" },
          { key: "email", label: "Email" },
          { key: "city", label: "City" },
          { key: "clientType", label: "ClientType" },
        ]}
        onImport={async (rows) => {
          try {
            const res = await api.post("/clients/import", { rows });
            qc.invalidateQueries({ queryKey: ["clients"] });
            return { errors: res.data?.errors ?? [] };
          } catch (e: any) {
            return { errors: [getApiErrorMessage(e, t("common.error"))] };
          }
        }}
        templateFilename="clients-template"
      />
    </div>
  );
}
