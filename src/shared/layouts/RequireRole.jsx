import { ProtectedRoute } from "./ProtectedRoute";
import { RoleRoute } from "./RoleRoute";

export function RequireRole({ allowed, children }) {
  return (
    <ProtectedRoute>
      <RoleRoute allowed={allowed}>{children}</RoleRoute>
    </ProtectedRoute>
  );
}
