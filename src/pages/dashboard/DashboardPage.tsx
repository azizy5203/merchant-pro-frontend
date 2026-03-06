import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { formatCurrency, formatDate } from "@/lib/utils";
import { formatDistanceToNow } from "date-fns";
import api from "@/lib/api";
import {
  TrendingUp,
  TrendingDown,
  Users,
  AlertCircle,
  ShoppingCart,
  DollarSign,
  BarChart3,
  Clock,
} from "lucide-react";

function KPICard({
  title,
  value,
  icon: Icon,
  variant = "default",
}: {
  title: string;
  value: string;
  icon: React.ElementType;
  variant?: "default" | "success" | "danger" | "warning";
}) {
  const colorMap = {
    default: "text-primary",
    success: "text-emerald-400",
    danger: "text-red-400",
    warning: "text-amber-400",
  };
  return (
    <Card className="gradient-border">
      <CardContent className="p-5">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs text-muted-foreground mb-1">{title}</p>
            <p className="text-2xl font-bold">{value}</p>
          </div>
          <div className={`p-2 rounded-lg bg-secondary ${colorMap[variant]}`}>
            <Icon className="w-5 h-5" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export function DashboardPage() {
  const { t } = useTranslation();

  const { data: kpi } = useQuery({
    queryKey: ["dashboard-kpi"],
    queryFn: () => api.get("/dashboard/kpi").then((r) => r.data),
    initialData: {
      totalSales: 0,
      totalPurchases: 0,
      totalProfit: 0,
      activeClients: 0,
      clientDebt: 0,
      supplierDebt: 0,
      pendingDisbursements: 0,
    },
  });

  const { data: salesChart = [] } = useQuery({
    queryKey: ["dashboard-sales-chart"],
    queryFn: () => api.get("/dashboard/sales-chart").then((r) => r.data),
  });

  const { data: topProducts = [] } = useQuery({
    queryKey: ["dashboard-top-products"],
    queryFn: () => api.get("/dashboard/top-products").then((r) => r.data),
  });

  const { data: topClients = [] } = useQuery({
    queryKey: ["dashboard-top-clients"],
    queryFn: () => api.get("/dashboard/top-clients").then((r) => r.data),
  });

  const { data: pendingInvoices = [] } = useQuery({
    queryKey: ["dashboard-pending-invoices"],
    queryFn: () => api.get("/dashboard/pending-invoices").then((r) => r.data),
  });

  const { data: lowStock = [] } = useQuery({
    queryKey: ["dashboard-low-stock"],
    queryFn: () => api.get("/dashboard/low-stock").then((r) => r.data),
  });

  const { data: recentSales = [] } = useQuery({
    queryKey: ["dashboard-recent-sales"],
    queryFn: () => api.get("/dashboard/recent-sales").then((r) => r.data),
  });

  const statusBadgeVariant = (s: string) => {
    const map: Record<string, string> = {
      new: "new",
      pending: "pending",
      completed: "completed",
      voided: "voided",
    };
    return (map[s?.toLowerCase()] || "default") as any;
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">{t("dashboard.title")}</h1>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard
          title={t("dashboard.totalSalesMonth")}
          value={formatCurrency(kpi.totalSales)}
          icon={TrendingUp}
          variant="success"
        />
        <KPICard
          title={t("dashboard.totalPurchasesMonth")}
          value={formatCurrency(kpi.totalPurchases)}
          icon={ShoppingCart}
        />
        <KPICard
          title={t("dashboard.totalProfitMonth")}
          value={formatCurrency(kpi.totalProfit)}
          icon={BarChart3}
          variant="success"
        />
        <KPICard
          title={t("dashboard.activeClients")}
          value={String(kpi.activeClients)}
          icon={Users}
        />
        <KPICard
          title={t("dashboard.clientDebt")}
          value={formatCurrency(kpi.clientDebt)}
          icon={AlertCircle}
          variant="danger"
        />
        <KPICard
          title={t("dashboard.supplierDebt")}
          value={formatCurrency(kpi.supplierDebt)}
          icon={TrendingDown}
          variant="warning"
        />
        <KPICard
          title={t("dashboard.pendingDisbursements")}
          value={String(kpi.pendingDisbursements)}
          icon={DollarSign}
          variant="warning"
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Sales Over Time */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              {t("dashboard.salesOverTime")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer
              width="100%"
              height={200}>
              <LineChart data={salesChart}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="hsl(var(--border))"
                />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                />
                <Tooltip
                  contentStyle={{
                    background: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "8px",
                  }}
                  labelStyle={{ color: "hsl(var(--foreground))" }}
                />
                <Line
                  type="monotone"
                  dataKey="sales"
                  stroke="hsl(var(--primary))"
                  strokeWidth={2}
                  dot={false}
                  name={t("dashboard.revenue")}
                />
                <Line
                  type="monotone"
                  dataKey="profit"
                  stroke="#10b981"
                  strokeWidth={2}
                  dot={false}
                  name={t("common.profit")}
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Top 5 Sold Products */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              {t("dashboard.topProducts")}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer
              width="100%"
              height={200}>
              <BarChart
                data={topProducts}
                layout="vertical">
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="hsl(var(--border))"
                  horizontal={false}
                />
                <XAxis
                  type="number"
                  tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                />
                <YAxis
                  dataKey="name"
                  type="category"
                  width={100}
                  tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
                />
                <Tooltip
                  contentStyle={{
                    background: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "8px",
                  }}
                />
                <Bar
                  dataKey="unitsSold"
                  fill="hsl(var(--primary))"
                  radius={[0, 4, 4, 0]}
                  name={t("dashboard.unitsSold")}
                />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Tables Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Clients with Longest Pending Invoices */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-400" />
              {t("dashboard.pendingInvoices")}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-secondary/30">
                    <th className="px-4 py-2 text-start text-xs text-muted-foreground">
                      {t("dashboard.clientName")}
                    </th>
                    <th className="px-4 py-2 text-start text-xs text-muted-foreground">
                      {t("dashboard.totalPending")}
                    </th>
                    <th className="px-4 py-2 text-start text-xs text-muted-foreground">
                      {t("dashboard.daysOverdue")}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {pendingInvoices.length === 0 ? (
                    <tr>
                      <td
                        colSpan={3}
                        className="text-center py-6 text-muted-foreground text-xs">
                        {t("common.noData")}
                      </td>
                    </tr>
                  ) : (
                    pendingInvoices.map((inv: any, i: number) => (
                      <tr
                        key={i}
                        className="border-b border-border/50">
                        <td className="px-4 py-2 font-medium">
                          {inv.clientName}
                        </td>
                        <td className="px-4 py-2 text-amber-400">
                          {formatCurrency(inv.totalPending)}
                        </td>
                        <td className="px-4 py-2">
                          <Badge
                            variant={
                              inv.daysOverdue > 30 ? "destructive" : "pending"
                            }>
                            {inv.daysOverdue}d
                          </Badge>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* Low Stock */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-400" />
              {t("dashboard.lowStock")}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-secondary/30">
                    <th className="px-4 py-2 text-start text-xs text-muted-foreground">
                      {t("dashboard.product")}
                    </th>
                    <th className="px-4 py-2 text-start text-xs text-muted-foreground">
                      {t("dashboard.warehouse")}
                    </th>
                    <th className="px-4 py-2 text-start text-xs text-muted-foreground">
                      {t("dashboard.qty")}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {lowStock.length === 0 ? (
                    <tr>
                      <td
                        colSpan={3}
                        className="text-center py-6 text-muted-foreground text-xs">
                        {t("common.noData")}
                      </td>
                    </tr>
                  ) : (
                    lowStock.map((s: any, i: number) => (
                      <tr
                        key={i}
                        className="border-b border-border/50">
                        <td className="px-4 py-2 font-medium">
                          {s.productName}
                        </td>
                        <td className="px-4 py-2 text-muted-foreground">
                          {s.warehouseName}
                        </td>
                        <td className="px-4 py-2 text-red-400 font-semibold">
                          {s.qty}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Sales Invoices */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            {t("dashboard.recentSales")}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-secondary/30">
                  <th className="px-4 py-2 text-start text-xs text-muted-foreground">
                    {t("dashboard.invoice")}
                  </th>
                  <th className="px-4 py-2 text-start text-xs text-muted-foreground">
                    {t("invoices.client")}
                  </th>
                  <th className="px-4 py-2 text-start text-xs text-muted-foreground">
                    {t("common.date")}
                  </th>
                  <th className="px-4 py-2 text-start text-xs text-muted-foreground">
                    {t("common.total")}
                  </th>
                  <th className="px-4 py-2 text-start text-xs text-muted-foreground">
                    {t("common.status")}
                  </th>
                </tr>
              </thead>
              <tbody>
                {recentSales.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="text-center py-6 text-muted-foreground">
                      {t("common.noData")}
                    </td>
                  </tr>
                ) : (
                  recentSales.map((inv: any, i: number) => (
                    <tr
                      key={i}
                      className="border-b border-border/50 hover:bg-secondary/20 transition-colors">
                      <td className="px-4 py-2 font-mono text-xs text-primary">
                        {inv.invoiceNumber}
                      </td>
                      <td className="px-4 py-2">{inv.clientName}</td>
                      <td className="px-4 py-2 text-muted-foreground text-xs">
                        {formatDate(inv.date)}
                      </td>
                      <td className="px-4 py-2 font-medium">
                        {formatCurrency(inv.grandTotal)}
                      </td>
                      <td className="px-4 py-2">
                        <Badge variant={statusBadgeVariant(inv.status)}>
                          {t(`invoices.status.${inv.status?.toLowerCase()}`)}
                          {inv.status === "pending" && inv.remaining > 0 && (
                            <span className="ms-1 text-amber-300 text-xs">
                              ({formatCurrency(inv.remaining)})
                            </span>
                          )}
                        </Badge>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
