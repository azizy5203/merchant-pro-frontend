import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import api from "@/lib/api";
import { DataTable } from "@/components/shared/DataTable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { toast } from "@/hooks/use-toast";
import { getApiErrorMessage } from "@/lib/errors";
import { Plus, Pencil, Trash2, ShieldCheck, ShieldAlert } from "lucide-react";

const MODULES = [
  "dashboard",
  "products",
  "categories",
  "units",
  "clients",
  "suppliers",
  "invoices",
  "purchases",
  "reports",
  "disbursements",
  "users",
  "warehouses",
  "stockMovements",
  "roles",
  "auditLogs",
];
const ACTIONS = [
  "view",
  "create",
  "edit",
  "delete",
  "export",
  "import",
  "print",
];

export function RolesPage() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [permissions, setPermissions] = useState<
    Record<string, Record<string, boolean>>
  >({});

  const { data: roles = [], isLoading } = useQuery({
    queryKey: ["roles"],
    queryFn: () => api.get("/roles").then((r) => r.data),
  });

  const { register, handleSubmit, reset } = useForm<{ name: string }>();

  const mutation = useMutation({
    mutationFn: (data: { name: string }) => {
      const payload = { name: data.name, permissions };
      return editing
        ? api.put(`/roles/${editing.id}`, payload)
        : api.post("/roles", payload);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["roles"] });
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
    mutationFn: (id: string) => api.delete(`/roles/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["roles"] }),
    onError: (error) =>
      toast({
        title: getApiErrorMessage(error, t("common.error")),
        variant: "destructive",
      }),
  });

  const initPermissions = () => {
    const p: any = {};
    MODULES.forEach((m) => {
      p[m] = {};
      ACTIONS.forEach((a) => (p[m][a] = false));
    });
    setPermissions(p);
  };

  const openAdd = () => {
    setEditing(null);
    reset({ name: "" });
    initPermissions();
    setOpen(true);
  };

  const openEdit = (row: any) => {
    setEditing(row);
    reset({ name: row.name });
    setPermissions(row.permissions || {});
    setOpen(true);
  };

  const togglePermission = (mod: string, act: string) => {
    setPermissions((prev) => {
      const modPerms = prev[mod] || {};
      return {
        ...prev,
        [mod]: { ...modPerms, [act]: !modPerms[act] },
      };
    });
  };

  const columns = [{ key: "name", header: t("roles.roleName") }];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t("roles.title")}</h1>
        <Button
          onClick={openAdd}
          className="gap-2"
          id="add-role-btn">
          <Plus className="w-4 h-4" /> {t("roles.addRole")}
        </Button>
      </div>

      <DataTable
        data={roles}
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
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editing ? t("roles.editRole") : t("roles.addRole")}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit((d) => mutation.mutate(d))}>
            <div className="p-6 pt-0 space-y-6">
              <div className="space-y-1.5">
                <Label>{t("roles.roleName")} *</Label>
                <Input
                  {...register("name")}
                  required
                />
              </div>

              <div className="space-y-4">
                <p className="text-sm font-semibold">
                  {t("roles.permissions")}
                </p>
                <div className="border border-border rounded-lg overflow-hidden">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="bg-secondary/50 border-b border-border">
                        <th className="px-4 py-3 text-start">
                          {t("roles.permissions")}
                        </th>
                        {ACTIONS.map((a) => (
                          <th
                            key={a}
                            className="px-2 py-3 text-center">
                            {t(`roles.actions.${a}`)}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/50">
                      {MODULES.map((m) => (
                        <tr
                          key={m}
                          className="hover:bg-secondary/20">
                          <td className="px-4 py-2 font-medium">
                            {t(`roles.modules.${m}`)}
                          </td>
                          {ACTIONS.map((a) => (
                            <td
                              key={a}
                              className="px-2 py-2 text-center">
                              <Checkbox
                                checked={permissions[m]?.[a] || false}
                                onCheckedChange={() => togglePermission(m, a)}
                                className="mx-auto"
                              />
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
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
