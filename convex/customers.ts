import { ConvexError } from "convex/values";
import { query } from "./_generated/server";

// Helper: extract Clerk org permissions from the JWT identity claims.
function getOrgPermissions(identity: Record<string, unknown>): string[] {
  const raw = identity["org_permissions"];
  if (Array.isArray(raw)) return raw as string[];
  if (typeof raw === "string") return raw.split(",").map((p) => p.trim());
  return [];
}

export const getCustomers = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new ConvexError("Not authenticated");

    const orgId = identity.orgId ?? (identity as any)["org_id"];
    if (!orgId) throw new ConvexError("No active organisation");

    return ctx.db
      .query("customers")
      .withIndex("by_org", (q) => q.eq("orgId", orgId as string))
      .collect();
  },
});
