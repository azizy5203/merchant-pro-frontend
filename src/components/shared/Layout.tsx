import React, { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  Package,
  Tags,
  Warehouse,
  Users,
  Truck,
  FileText,
  ShoppingCart,
  DollarSign,
  BarChart3,
  UserCog,
  Shield,
  ClipboardList,
  Ruler,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Globe,
  User,
  ChevronDown,
  Menu,
  X,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { hasPermission } from "@/lib/permissions";

const navItems = [
  { key: "dashboard", path: "/", icon: LayoutDashboard, module: "dashboard" },
  { key: "products", path: "/products", icon: Package, module: "products" },
  {
    key: "categories",
    path: "/categories",
    icon: Tags,
    module: "categories",
  },
  { key: "units", path: "/units", icon: Ruler, module: "units" },
  {
    key: "warehouses",
    path: "/warehouses",
    icon: Warehouse,
    module: "warehouses",
  },
  { key: "clients", path: "/clients", icon: Users, module: "clients" },
  { key: "suppliers", path: "/suppliers", icon: Truck, module: "suppliers" },
  {
    key: "salesInvoices",
    path: "/invoices",
    icon: FileText,
    module: "invoices",
  },
  {
    key: "purchaseInvoices",
    path: "/purchases",
    icon: ShoppingCart,
    module: "purchases",
  },
  {
    key: "cashDisbursements",
    path: "/disbursements",
    icon: DollarSign,
    module: "disbursements",
  },
  { key: "reports", path: "/reports", icon: BarChart3, module: "reports" },
  { key: "users", path: "/users", icon: UserCog, module: "users" },
  { key: "roles", path: "/roles", icon: Shield, module: "roles" },
  { key: "auditLog", path: "/audit-log", icon: ClipboardList, module: "auditLogs" },
];

interface LayoutProps {
  children: React.ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const { t, i18n } = useTranslation();
  const { user, signOut } = useAuth();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const isRTL = i18n.language === "ar";

  const toggleLanguage = () => {
    const newLang = i18n.language === "en" ? "ar" : "en";
    i18n.changeLanguage(newLang);
    document.documentElement.dir = newLang === "ar" ? "rtl" : "ltr";
    document.documentElement.lang = newLang;
    localStorage.setItem("i18nextLng", newLang);
  };

  const sidebarW = collapsed ? "md:w-16" : "md:w-64";
  const mobileTranslate = mobileOpen
    ? "translate-x-0"
    : isRTL
    ? "translate-x-full"
    : "-translate-x-full";

  return (
    <div
      className="flex h-screen overflow-hidden bg-background"
      dir={isRTL ? "rtl" : "ltr"}>
      {mobileOpen && (
        <button
          aria-label="Close menu overlay"
          className="fixed inset-0 bg-black/50 z-40 md:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed md:relative inset-y-0 start-0 z-50 md:z-auto w-64 flex flex-col bg-sidebar border-e border-sidebar-border transition-all duration-300 flex-shrink-0 no-print",
          "md:translate-x-0",
          mobileTranslate,
          sidebarW
        )}>
        {/* Logo */}
        <div className="flex items-center gap-3 p-4 border-b border-sidebar-border h-16">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center flex-shrink-0">
            <Package className="w-5 h-5 text-primary-foreground" />
          </div>
          {(!collapsed || mobileOpen) && (
            <div className="overflow-hidden">
              <p className="font-bold text-sm text-sidebar-foreground leading-tight">
                {t("app.name")}
              </p>
              <p className="text-xs text-muted-foreground">
                {t("app.tagline")}
              </p>
            </div>
          )}
          <Button
            variant="ghost"
            size="icon"
            className="ms-auto md:hidden h-8 w-8"
            onClick={() => setMobileOpen(false)}>
            <X className="w-4 h-4" />
          </Button>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto scrollbar-thin py-2">
          {navItems
            .filter((item) => hasPermission(user as any, item.module, "view"))
            .map(({ key, path, icon: Icon }) => {
            const active =
              location.pathname === path ||
              (path !== "/" && location.pathname.startsWith(path));
            return (
              <Link
                key={key}
                to={path}
                onClick={() => setMobileOpen(false)}
                title={collapsed ? t(`nav.${key}`) : undefined}
                className={cn(
                  "flex items-center gap-3 px-4 py-2.5 mx-2 rounded-md text-sm transition-all duration-150 group",
                  active
                    ? "bg-sidebar-accent text-sidebar-primary font-medium"
                    : "text-sidebar-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground"
                )}>
                <Icon
                  className={cn(
                    "w-5 h-5 flex-shrink-0",
                    active && "text-sidebar-primary"
                  )}
                />
                {(!collapsed || mobileOpen) && (
                  <span className="truncate">{t(`nav.${key}`)}</span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Collapse toggle */}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="hidden md:flex items-center justify-center p-3 border-t border-sidebar-border text-sidebar-foreground hover:text-sidebar-accent-foreground hover:bg-sidebar-accent/50 transition-colors">
          {isRTL ? (
            collapsed ? (
              <ChevronLeft className="w-4 h-4" />
            ) : (
              <ChevronRight className="w-4 h-4" />
            )
          ) : collapsed ? (
            <ChevronRight className="w-4 h-4" />
          ) : (
            <ChevronLeft className="w-4 h-4" />
          )}
        </button>
      </aside>

      {/* Main */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Topbar */}
        <header className="h-16 flex items-center justify-between px-6 border-b border-border bg-card/50 backdrop-blur-sm flex-shrink-0 no-print">
          <div>
            <Button
              variant="outline"
              size="icon"
              className="md:hidden"
              onClick={() => setMobileOpen(true)}>
              <Menu className="w-4 h-4" />
            </Button>
          </div>
          <div className="flex items-center gap-3">
            {/* Language Toggle */}
            <Button
              variant="outline"
              size="sm"
              onClick={toggleLanguage}
              className="gap-2 text-xs"
              id="lang-toggle">
              <Globe className="w-3.5 h-3.5" />
              {i18n.language === "en" ? "العربية" : "English"}
            </Button>

            {/* User menu */}
            <div className="relative">
              <button
                onClick={() => setUserMenuOpen(!userMenuOpen)}
                className="flex items-center gap-2 px-3 py-1.5 rounded-lg hover:bg-secondary transition-colors text-sm"
                id="user-menu-btn">
                <div className="w-7 h-7 rounded-full bg-primary/20 flex items-center justify-center">
                  <User className="w-4 h-4 text-primary" />
                </div>
                <span className="text-sm text-muted-foreground hidden sm:block max-w-[120px] truncate">
                  {user?.email}
                </span>
                <ChevronDown className="w-3 h-3 text-muted-foreground" />
              </button>
              {userMenuOpen && (
                <div className="absolute end-0 top-full mt-1 w-48 bg-card border border-border rounded-lg shadow-lg z-50">
                  <button
                    onClick={() => {
                      signOut();
                      setUserMenuOpen(false);
                    }}
                    className="flex items-center gap-2 w-full px-4 py-2.5 text-sm text-muted-foreground hover:text-foreground hover:bg-secondary/50 rounded-lg transition-colors"
                    id="logout-btn">
                    <LogOut className="w-4 h-4" />
                    {t("auth.logout")}
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto scrollbar-thin p-6 animate-fade-in">
          {children}
        </main>
      </div>
    </div>
  );
}
