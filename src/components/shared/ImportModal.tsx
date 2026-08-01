import React, { useState, useRef } from "react";
import { useTranslation } from "react-i18next";
import * as XLSX from "xlsx";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { toast } from "@/hooks/use-toast";
import { getApiErrorMessage } from "@/lib/errors";
import { Upload, AlertCircle, CheckCircle } from "lucide-react";

interface ImportModalProps {
  open: boolean;
  onClose: () => void;
  onImport: (rows: Record<string, unknown>[]) => Promise<{ errors: string[] }>;
  columns: { key: string; label: string; required?: boolean }[];
  templateFilename?: string;
}

export function ImportModal({
  open,
  onClose,
  onImport,
  columns,
  templateFilename = "template",
}: ImportModalProps) {
  const { t } = useTranslation();
  const fileRef = useRef<HTMLInputElement>(null);
  const [rows, setRows] = useState<Record<string, unknown>[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [importing, setImporting] = useState(false);
  const [imported, setImported] = useState(false);

  const preview = rows.slice(0, 5);

  const mapRow = (row: Record<string, unknown>) => {
    const out: Record<string, unknown> = {};
    for (const c of columns) {
      const value = row[c.label] ?? row[c.key];
      if (value !== undefined) out[c.key] = value;
    }
    return out;
  };

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const wb = XLSX.read(ev.target?.result, { type: "binary" });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const parsed = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws);
      setRows(parsed.map((r) => mapRow(r)));
      setErrors([]);
      setImported(false);
    };
    reader.readAsBinaryString(file);
  };

  const handleImport = async () => {
    if (!rows.length) return;
    setImporting(true);
    try {
      const result = await onImport(rows);
      if (result.errors.length) {
        setErrors(result.errors);
      } else {
        setImported(true);
        toast({ title: t("common.success"), variant: "success" });
      }
    } catch (e) {
      setErrors([getApiErrorMessage(e, t("common.error"))]);
    } finally {
      setImporting(false);
    }
  };

  const downloadTemplate = () => {
    const ws = XLSX.utils.json_to_sheet([
      Object.fromEntries(columns.map((c) => [c.label, ""])),
    ]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Template");
    XLSX.writeFile(wb, `${templateFilename}.xlsx`);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={onClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t("common.import")}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 p-6 pt-0">
          <div className="flex gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={downloadTemplate}
              className="gap-2">
              <Upload className="w-4 h-4" />
              {t("common.download")} Template
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => fileRef.current?.click()}
              className="gap-2">
              <Upload className="w-4 h-4" />
              {t("common.upload")} Excel
            </Button>
            <input
              ref={fileRef}
              type="file"
              accept=".xlsx,.xls"
              onChange={handleFile}
              className="hidden"
            />
          </div>

          {/* Column guide */}
          <div className="text-xs text-muted-foreground">
            <strong>Columns:</strong>{" "}
            {columns.map((c) => (
              <span
                key={c.key}
                className="me-2">
                {c.label}
                {c.required ? " *" : ""}
              </span>
            ))}
          </div>

          {/* Preview */}
          {preview.length > 0 && (
            <div className="rounded-lg border border-border overflow-auto max-h-48">
              <table className="text-xs w-full">
                <thead>
                  <tr className="bg-secondary/50">
                    {Object.keys(preview[0]).map((k) => (
                      <th
                        key={k}
                        className="px-3 py-2 text-start text-muted-foreground">
                        {k}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {preview.map((row, i) => (
                    <tr
                      key={i}
                      className="border-t border-border/50">
                      {Object.values(row).map((v, j) => (
                        <td
                          key={j}
                          className="px-3 py-2">
                          {String(v ?? "")}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Errors */}
          {errors.length > 0 && (
            <div className="space-y-1">
              {errors.map((err, i) => (
                <div
                  key={i}
                  className="flex items-start gap-2 text-red-400 text-xs">
                  <AlertCircle className="w-3 h-3 mt-0.5 flex-shrink-0" />
                  {err}
                </div>
              ))}
            </div>
          )}

          {/* Success */}
          {imported && (
            <div className="flex items-center gap-2 text-emerald-400 text-sm">
              <CheckCircle className="w-4 h-4" />
              {t("common.success")}
            </div>
          )}
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={onClose}>
            {t("common.cancel")}
          </Button>
          <Button
            onClick={handleImport}
            disabled={!rows.length || importing}>
            {importing ? t("common.loading") : t("common.import")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
