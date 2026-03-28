// Maps Clerk org roles to BalanceFlow permissions.
// Clerk doesn't resolve {{org.permissions}} in JWT templates, so we derive
// permissions from org_role which DOES resolve correctly.
//
// Keep this in sync with the roles/permissions defined in Clerk dashboard.

const ROLE_PERMISSIONS: Record<string, string[]> = {
  "org:admin": [
    "org:invoices:read",
    "org:invoices:write",
    "org:transactions:read",
    "org:customers:read",
    "org:customers:write",
  ],
  "org:member": [
    "org:invoices:read",
    "org:invoices:write",
    "org:transactions:read",
    "org:customers:read",
  ],
  "org:reader": [
    "org:invoices:read",
    "org:transactions:read",
    "org:customers:read",
  ],
};

/**
 * Derive permissions from the Clerk identity claims.
 * Reads org_role from the JWT and maps it to the permission set above.
 */
export function getPermissions(
  identity: Record<string, unknown>,
): string[] {
  const role = (identity["org_role"] ?? identity["orgRole"]) as
    | string
    | undefined;
  if (!role) return [];
  return ROLE_PERMISSIONS[role] ?? [];
}

/**
 * Extract the org ID from identity claims (handles both field name variants).
 */
export function getOrgId(identity: Record<string, unknown>): string | null {
  return (
    (identity["org_id"] as string) ??
    (identity["orgId"] as string) ??
    null
  );
}
