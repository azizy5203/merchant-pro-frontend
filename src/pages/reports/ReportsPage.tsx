import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import * as XLSX from "xlsx";
import api from "@/lib/api";
import { formatCurrency, formatDate } from "@/lib/utils";
import { DataTable } from "@/components/shared/DataTable";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Calendar,
  Download,
  Printer,
  BarChart3,
  PieChart,
  TrendingUp,
  Users,
  Package,
  AlertCircle,
  ShoppingCart,
} from "lucide-react";

export function ReportsPage() {
  const { t } = useTranslation();
  const [reportType, setReportType] = useState<string>("sales");
  const [dateFrom, setDateFrom] = useState<string>(
    new Date(new Date().setDate(new Date().getDate() - 30))
      .toISOString()
      .split("T")[0]
  );
  const [dateTo, setDateTo] = useState<string>(
    new Date().toISOString().split("T")[0]
  );

  const { data: reportData = [], isLoading } = useQuery({
    queryKey: ["report", reportType, dateFrom, dateTo],
    queryFn: () =>
      api
        .get(`/reports/${reportType}`, {
          params: { from: dateFrom, to: dateTo },
        })
        .then((r) => r.data),
    enabled: !!reportType,
  });

  // Sales Report Columns
  const salesColumns = [
    { key: "invoiceNumber", header: t("invoices.invoiceNumber") },
    {
      key: "date",
      header: t("common.date"),
      render: (r: any) => formatDate(r.date),
    },
    { key: "clientName", header: t("invoices.client") },
    {
      key: "total",
      header: t("common.total"),
      render: (r: any) => formatCurrency(r.total),
    },
    {
      key: "paid",
      header: t("common.paid"),
      render: (r: any) => formatCurrency(r.paid),
    },
    {
      key: "remaining",
      header: t("common.remaining"),
      render: (r: any) => formatCurrency(r.remaining),
    },
    { key: "status", header: t("common.status") },
  ];

  // Products Report Columns
  const productsColumns = [
    { key: "productName", header: t("dashboard.product") },
    { key: "category", header: t("products.category") },
    { key: "warehouse", header: t("warehouses.title") },
    { key: "qty", header: t("dashboard.qty") },
    {
      key: "costPrice",
      header: t("products.costPrice"),
      render: (r: any) => formatCurrency(r.costPrice),
    },
    {
      key: "sellingPrice",
      header: t("products.sellingPrice"),
      render: (r: any) => formatCurrency(r.sellingPrice),
    },
  ];

  // Profit Report Columns
  const profitColumns = [
    { key: "productName", header: t("dashboard.product") },
    { key: "qtySold", header: t("dashboard.unitsSold") },
    {
      key: "revenue",
      header: t("dashboard.revenue"),
      render: (r: any) => formatCurrency(r.revenue),
    },
    {
      key: "cost",
      header: t("reports.totalCost"),
      render: (r: any) => formatCurrency(r.cost),
    },
    {
      key: "profit",
      header: t("common.profit"),
      render: (r: any) => formatCurrency(r.profit),
    },
  ];

  // Debt Report Columns
  const debtColumns = [
    { key: "name", header: t("common.name") },
    {
      key: "totalInvoiced",
      header: t("common.total"),
      render: (r: any) => formatCurrency(r.totalInvoiced),
    },
    {
      key: "totalPaid",
      header: t("common.paid"),
      render: (r: any) => formatCurrency(r.totalPaid),
    },
    {
      key: "debt",
      header: t("common.remaining"),
      render: (r: any) => (
        <span className="text-red-400">{formatCurrency(r.debt)}</span>
      ),
    },
  ];

  const getColumns = () => {
    switch (reportType) {
      case "sales":
        return salesColumns;
      case "products":
        return productsColumns;
      case "profit":
        return profitColumns;
      case "client-debt":
      case "supplier-debt":
        return debtColumns;
      default:
        return salesColumns;
    }
  };

  const exportReport = () => {
    if (!reportData.length) return;
    const ws = XLSX.utils.json_to_sheet(reportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Report");
    XLSX.writeFile(wb, `${reportType}-report-${dateFrom}-to-${dateTo}.xlsx`);
  };

  const quickInterval = (days: number) => {
    const to = new Date();
    const from = new Date();
    from.setDate(to.getDate() - days);
    setDateTo(to.toISOString().split("T")[0]);
    setDateFrom(from.toISOString().split("T")[0]);
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">{t("reports.title")}</h1>

      <Card className="gradient-border">
        <CardContent className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="space-y-2">
              <Label>{t("reports.title")}</Label>
              <Select
                value={reportType}
                onValueChange={setReportType}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="sales">{t("reports.sales")}</SelectItem>
                  <SelectItem value="products">
                    {t("reports.products")}
                  </SelectItem>
                  <SelectItem value="profit">{t("reports.profit")}</SelectItem>
                  <SelectItem value="client-debt">
                    {t("reports.clientDebt")}
                  </SelectItem>
                  <SelectItem value="supplier-debt">
                    {t("reports.supplierDebt")}
                  </SelectItem>
                  <SelectItem value="inventory">
                    {t("reports.stock")}
                  </SelectItem>
                  <SelectItem value="top-selling">
                    {t("reports.topProducts")}
                  </SelectItem>
                  <SelectItem value="disbursements">
                    {t("reports.cashDisbursements")}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>{t("common.from")}</Label>
              <Input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label>{t("common.to")}</Label>
              <Input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
              />
            </div>

            <div className="flex items-end gap-2">
              <Button
                onClick={() => quickInterval(7)}
                variant="outline"
                size="sm"
                className="text-xs h-9">
                7d
              </Button>
              <Button
                onClick={() => quickInterval(30)}
                variant="outline"
                size="sm"
                className="text-xs h-9">
                30d
              </Button>
              <Button
                onClick={() => quickInterval(90)}
                variant="outline"
                size="sm"
                className="text-xs h-9">
                90d
              </Button>
              <Button
                onClick={() => quickInterval(365)}
                variant="outline"
                size="sm"
                className="text-xs h-9">
                1y
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end gap-3 no-print">
        <Button
          variant="outline"
          onClick={exportReport}
          className="gap-2">
          <Download className="w-4 h-4" /> {t("common.export")}
        </Button>
        <Button
          onClick={() => window.print()}
          className="gap-2">
          <Printer className="w-4 h-4" /> {t("common.print")}
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-primary" />
            {t(
              `reports.${
                reportType?.replace("-", "").charAt(0).toUpperCase() +
                reportType?.replace("-", "").slice(1)
              }` as any
            ) || t("reports.title")}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <DataTable
            data={reportData}
            columns={getColumns()}
            loading={isLoading}
            searchable={false}
          />
        </CardContent>
      </Card>
    </div>
  );
}
