import { query } from "./_generated/server";
import { getOrgId } from "./permissions";

export const getCustomers = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;

    const orgId = getOrgId(identity as unknown as Record<string, unknown>);
    if (!orgId) return null;

    return ctx.db
      .query("customers")
      .withIndex("by_org", (q) => q.eq("orgId", orgId))
      .collect();
  },
});
