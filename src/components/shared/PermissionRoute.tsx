import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { firstAccessiblePath, hasPermission } from "@/lib/permissions";

interface PermissionRouteProps {
  module: string;
  children: ReactNode;
}

export function PermissionRoute({ module, children }: PermissionRouteProps) {
  const { user, loading } = useAuth();

  if (loading) return null;
  if (!user) {
    return (
      <Navigate
        to="/login"
        replace
      />
    );
  }

  if (!hasPermission(user, module, "view")) {
    return (
      <Navigate
        to={firstAccessiblePath(user)}
        replace
      />
    );
  }

  return children;
}
