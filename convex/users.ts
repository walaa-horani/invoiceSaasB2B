import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

// Upserts the signed-in Clerk user into the users table.
// Called from the client on every sign-in / session resume.
export const syncUser = mutation({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;

    // org_id / org_role come from the custom JWT template claims
    const claims = identity as typeof identity & {
      org_id?: string;
      org_role?: string;
    };

    const existing = await ctx.db
      .query("users")
      .withIndex("by_token", (q) =>
        q.eq("tokenIdentifier", identity.tokenIdentifier),
      )
      .unique();

    if (existing) {
      await ctx.db.patch(existing._id, {
        name: identity.name ?? undefined,
        email: identity.email ?? undefined,
        pictureUrl: identity.pictureUrl ?? undefined,
        orgId: claims.org_id,
        orgRole: claims.org_role,
      });
      return existing._id;
    }

    return ctx.db.insert("users", {
      tokenIdentifier: identity.tokenIdentifier,
      name: identity.name ?? undefined,
      email: identity.email ?? undefined,
      pictureUrl: identity.pictureUrl ?? undefined,
      orgId: claims.org_id,
      orgRole: claims.org_role,
    });
  },
});

// Fetch the current user's record from the users table.
export const getCurrentUser = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;

    return ctx.db
      .query("users")
      .withIndex("by_token", (q) =>
        q.eq("tokenIdentifier", identity.tokenIdentifier),
      )
      .unique();
  },
});
