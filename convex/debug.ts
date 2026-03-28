import { query } from "./_generated/server";

// Temporary: dump the full identity object to see what claims arrive from Clerk.
export const whoAmI = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return { error: "Not authenticated" };
    // Return the full identity as a plain object
    return { ...identity };
  },
});
