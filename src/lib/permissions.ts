type PermissionAction =
  | "view"
  | "create"
  | "edit"
  | "delete"
  | "export"
  | "import"
  | "print";

type UserLike = {
  role?: { name?: string; permissions?: Record<string, any> };
  permissions?: Record<string, any>;
} | null;

export function hasPermission(
  user: UserLike,
  module: string,
  action: PermissionAction = "view"
): boolean {
  if (!user) return false;
  if (user.role?.name?.toLowerCase() === "admin") return true;

  const permissions = user.permissions || user.role?.permissions || {};
  return permissions?.[module]?.[action] === true;
}

export function firstAccessiblePath(user: UserLike): string {
  const ordered: Array<{ path: string; module: string }> = [
    { path: "/", module: "dashboard" },
    { path: "/products", module: "products" },
    { path: "/categories", module: "categories" },
    { path: "/units", module: "units" },
    { path: "/warehouses", module: "warehouses" },
    { path: "/clients", module: "clients" },
    { path: "/suppliers", module: "suppliers" },
    { path: "/invoices", module: "invoices" },
    { path: "/purchases", module: "purchases" },
    { path: "/disbursements", module: "disbursements" },
    { path: "/reports", module: "reports" },
    { path: "/users", module: "users" },
    { path: "/roles", module: "roles" },
    { path: "/audit-log", module: "auditLogs" },
  ];

  const hit = ordered.find((item) => hasPermission(user, item.module, "view"));
  return hit?.path || "/login";
}

