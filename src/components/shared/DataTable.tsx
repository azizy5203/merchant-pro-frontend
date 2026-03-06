import React, { useState, useMemo } from "react";
import { useTranslation } from "react-i18next";
import {
  ChevronLeft,
  ChevronRight,
  Search,
  Printer,
  Download,
  Upload,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface Column<T> {
  key: string;
  header: string;
  render?: (row: T) => React.ReactNode;
  className?: string;
}

interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  keyField?: string;
  searchable?: boolean;
  searchPlaceholder?: string;
  onPrint?: () => void;
  onExport?: () => void;
  onImport?: () => void;
  actions?: (row: T) => React.ReactNode;
  title?: string;
  toolbar?: React.ReactNode;
  pageSize?: number;
  loading?: boolean;
  emptyMessage?: string;
}

export function DataTable<T extends Record<string, unknown>>({
  data,
  columns,
  keyField = "id",
  searchable = true,
  searchPlaceholder,
  onPrint,
  onExport,
  onImport,
  actions,
  title,
  toolbar,
  pageSize = 20,
  loading = false,
  emptyMessage,
}: DataTableProps<T>) {
  const { t, i18n } = useTranslation();
  const isRTL = i18n.language === "ar";
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    if (!search) return data;
    const q = search.toLowerCase();
    return data.filter((row) =>
      columns.some((col) => {
        const val = row[col.key];
        return val != null && String(val).toLowerCase().includes(q);
      })
    );
  }, [data, search, columns]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="flex flex-col gap-4">
      {/* Toolbar */}
      {(searchable || onPrint || onExport || onImport || toolbar) && (
        <div className="flex flex-wrap items-center gap-3 justify-between">
          <div className="flex items-center gap-2 flex-1">
            {searchable && (
              <div className="relative w-full max-w-xs">
                <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder={searchPlaceholder || t("common.search")}
                  className="ps-9"
                  id="table-search"
                />
              </div>
            )}
            {toolbar}
          </div>
          <div className="flex items-center gap-2 no-print">
            {onImport && (
              <Button
                variant="outline"
                size="sm"
                onClick={onImport}
                className="gap-2">
                <Upload className="w-4 h-4" />
                {t("common.import")}
              </Button>
            )}
            {onExport && (
              <Button
                variant="outline"
                size="sm"
                onClick={onExport}
                className="gap-2">
                <Download className="w-4 h-4" />
                {t("common.export")}
              </Button>
            )}
            {onPrint && (
              <Button
                variant="outline"
                size="sm"
                onClick={onPrint}
                className="gap-2">
                <Printer className="w-4 h-4" />
                {t("common.print")}
              </Button>
            )}
          </div>
        </div>
      )}

      {/* Table */}
      <div className="rounded-lg border border-border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-secondary/50">
                {columns.map((col) => (
                  <th
                    key={col.key}
                    className={cn(
                      "px-4 py-3 text-start text-xs font-semibold text-muted-foreground uppercase tracking-wide",
                      col.className
                    )}>
                    {col.header}
                  </th>
                ))}
                {actions && (
                  <th className="px-4 py-3 text-start text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                    {t("common.actions")}
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td
                    colSpan={columns.length + (actions ? 1 : 0)}
                    className="text-center py-12 text-muted-foreground">
                    {t("common.loading")}
                  </td>
                </tr>
              ) : paged.length === 0 ? (
                <tr>
                  <td
                    colSpan={columns.length + (actions ? 1 : 0)}
                    className="text-center py-12 text-muted-foreground">
                    {emptyMessage || t("common.noData")}
                  </td>
                </tr>
              ) : (
                paged.map((row, i) => (
                  <tr
                    key={String(row[keyField]) || i}
                    className="border-b border-border/50 hover:bg-secondary/30 transition-colors">
                    {columns.map((col) => (
                      <td
                        key={col.key}
                        className={cn("px-4 py-3", col.className)}>
                        {col.render
                          ? col.render(row)
                          : String(row[col.key] ?? "")}
                      </td>
                    ))}
                    {actions && (
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1">
                          {actions(row)}
                        </div>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-border bg-secondary/20 no-print">
            <span className="text-xs text-muted-foreground">
              {t("common.page")} {page} {t("common.of")} {totalPages} —{" "}
              {filtered.length} {t("common.rows")}
            </span>
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setPage(page - 1)}
                disabled={page === 1}
                className="h-7 w-7">
                {isRTL ? (
                  <ChevronRight className="h-4 w-4" />
                ) : (
                  <ChevronLeft className="h-4 w-4" />
                )}
              </Button>
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                const p = Math.max(1, Math.min(page - 2, totalPages - 4)) + i;
                return (
                  <Button
                    key={p}
                    variant={p === page ? "default" : "ghost"}
                    size="icon"
                    onClick={() => setPage(p)}
                    className="h-7 w-7 text-xs">
                    {p}
                  </Button>
                );
              })}
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setPage(page + 1)}
                disabled={page === totalPages}
                className="h-7 w-7">
                {isRTL ? (
                  <ChevronLeft className="h-4 w-4" />
                ) : (
                  <ChevronRight className="h-4 w-4" />
                )}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
