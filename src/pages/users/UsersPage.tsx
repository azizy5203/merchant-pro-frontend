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
import { Plus, Pencil, Trash2, UserCog, Shield } from "lucide-react";

const userSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  phone: z.string().optional(),
  roleId: z.string().min(1),
  status: z.boolean().default(true),
  password: z.string().min(6).optional(),
});
type UserForm = z.infer<typeof userSchema>;

export function UsersPage() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);

  const { data: users = [], isLoading } = useQuery({
    queryKey: ["users"],
    queryFn: () => api.get("/users").then((r) => r.data),
  });

  const { data: roles = [] } = useQuery({
    queryKey: ["roles"],
    queryFn: () => api.get("/roles").then((r) => r.data),
  });

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<UserForm>({
    resolver: zodResolver(userSchema) as any,
    defaultValues: { status: true },
  });

  const mutation = useMutation({
    mutationFn: (data: UserForm) =>
      editing
        ? api.put(`/users/${editing.id}`, data)
        : api.post("/users", data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["users"] });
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
    mutationFn: (id: string) => api.delete(`/users/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["users"] }),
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

  const columns = [
    { key: "name", header: t("common.name") },
    { key: "email", header: t("common.email") },
    { key: "phone", header: t("common.phone") },
    {
      key: "roleName",
      header: t("users.role"),
      render: (r: any) => (
        <Badge variant="secondary">{r.roleName || r.role?.name}</Badge>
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
        <h1 className="text-2xl font-bold">{t("users.title")}</h1>
        <Button
          onClick={openAdd}
          className="gap-2"
          id="add-user-btn">
          <Plus className="w-4 h-4" /> {t("users.addUser")}
        </Button>
      </div>

      <DataTable
        data={users}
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
              {editing ? t("users.editUser") : t("users.addUser")}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit((d: any) => mutation.mutate(d))}>
            <div className="space-y-4 p-6 pt-0">
              <div className="space-y-1.5">
                <Label>{t("common.name")} *</Label>
                <Input {...register("name")} />
              </div>
              <div className="space-y-1.5">
                <Label>{t("common.email")} *</Label>
                <Input
                  {...register("email")}
                  type="email"
                />
              </div>
              <div className="space-y-1.5">
                <Label>{t("common.phone")}</Label>
                <Input {...register("phone")} />
              </div>
              {!editing && (
                <div className="space-y-1.5">
                  <Label>{t("auth.password")} *</Label>
                  <Input
                    {...register("password")}
                    type="password"
                  />
                </div>
              )}
              <div className="space-y-1.5">
                <Label>{t("users.role")} *</Label>
                <Select
                  onValueChange={(v) => setValue("roleId", v)}
                  defaultValue={editing?.roleId}>
                  <SelectTrigger>
                    <SelectValue placeholder={t("users.assignRole")} />
                  </SelectTrigger>
                  <SelectContent>
                    {roles.map((r: any) => (
                      <SelectItem
                        key={r.id}
                        value={r.id}>
                        {r.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center gap-3">
                <Switch
                  id="user-status"
                  checked={watch("status")}
                  onCheckedChange={(v) => setValue("status", v)}
                />
                <Label htmlFor="user-status">{t("common.active")}</Label>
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
