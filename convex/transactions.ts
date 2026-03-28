import { query } from "./_generated/server";
import { getPermissions, getOrgId } from "./permissions";

export const listTransactions = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;

    const permissions = getPermissions(
      identity as unknown as Record<string, unknown>,
    );
    if (!permissions.includes("org:transactions:read")) {
      return null;
    }

    const orgId = getOrgId(identity as unknown as Record<string, unknown>);
    if (!orgId) return null;

    return ctx.db
      .query("transactions")
      .withIndex("by_org_and_date", (q) => q.eq("orgId", orgId))
      .order("desc")
      .take(100);
  },
});
