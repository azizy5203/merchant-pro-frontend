import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import api from "@/lib/api";
import { formatDate } from "@/lib/utils";
import { DataTable } from "@/components/shared/DataTable";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { History, Search, Download } from "lucide-react";
import * as XLSX from "xlsx";

export function AuditLogPage() {
  const { t } = useTranslation();
  const [search, setSearch] = useState("");

  const { data: logs = [], isLoading } = useQuery({
    queryKey: ["audit-logs"],
    queryFn: () => api.get("/audit-logs").then((r) => r.data),
  });

  const exportXlsx = () => {
    if (!logs.length) return;
    const ws = XLSX.utils.json_to_sheet(
      logs.map((l: any) => ({
        Date: formatDate(l.createdAt),
        User: l.user?.name,
        Action: l.action,
        Module: l.module,
        ItemID: l.itemId,
        Details: JSON.stringify(l.details),
      }))
    );
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "AuditLogs");
    XLSX.writeFile(wb, "audit-logs.xlsx");
  };

  const columns = [
    {
      key: "createdAt",
      header: t("common.date"),
      render: (r: any) => (
        <span className="text-xs">{formatDate(r.createdAt)}</span>
      ),
    },
    {
      key: "userName",
      header: t("users.title"),
      render: (r: any) => r.user?.name || t("common.unknown"),
    },
    {
      key: "action",
      header: t("auditLogs.action"),
      render: (r: any) => (
        <Badge variant="secondary">
          {t(`auditLogs.actions.${r.action?.toLowerCase()}`) || r.action}
        </Badge>
      ),
    },
    { key: "module", header: t("auditLogs.module") },
    {
      key: "details",
      header: t("common.notes"),
      render: (r: any) => (
        <span className="text-xs text-muted-foreground line-clamp-1 truncate w-48">
          {JSON.stringify(r.details)}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <History className="w-6 h-6 text-primary" />
          {t("auditLogs.title")}
        </h1>
        <Button
          variant="outline"
          onClick={exportXlsx}
          className="gap-2">
          <Download className="w-4 h-4" /> {t("common.export")}
        </Button>
      </div>

      <DataTable
        data={logs}
        columns={columns}
        loading={isLoading}
        onExport={exportXlsx}
        onPrint={() => window.print()}
        searchPlaceholder={t("auditLogs.searchLogs")}
      />
    </div>
  );
}
