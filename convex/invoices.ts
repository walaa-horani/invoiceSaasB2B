import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";

// ---------------------------------------------------------------------------
// Helper: extract Clerk org permissions from the JWT identity claims.
// Requires the Clerk JWT template for Convex to include:
//   { "org_permissions": "{{user.org_permissions}}" }
// ---------------------------------------------------------------------------
function getOrgPermissions(identity: Record<string, unknown>): string[] {
  const raw = identity["org_permissions"];
  if (Array.isArray(raw)) return raw as string[];
  if (typeof raw === "string") return raw.split(",").map((p) => p.trim());
  return [];
}

// ---------------------------------------------------------------------------
// Query: list invoices for the caller's organisation.
// Requires the org:invoices:read permission.
// ---------------------------------------------------------------------------
export const listInvoices = query({
  args: {
    status: v.optional(
      v.union(
        v.literal("draft"),
        v.literal("pending"),
        v.literal("paid"),
        v.literal("overdue"),
      ),
    ),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new ConvexError("Not authenticated");

    const permissions = getOrgPermissions(
      identity as unknown as Record<string, unknown>,
    );
    if (!permissions.includes("org:invoices:read")) {
      throw new ConvexError("Missing permission: org:invoices:read");
    }

    const orgId = identity.orgId ?? (identity as any)["org_id"];
    if (!orgId) throw new ConvexError("No active organisation");

    if (args.status) {
      return ctx.db
        .query("invoices")
        .withIndex("by_org_and_status", (q) =>
          q.eq("orgId", orgId as string).eq("status", args.status!),
        )
        .order("desc")
        .collect();
    }

    return ctx.db
      .query("invoices")
      .withIndex("by_org", (q) => q.eq("orgId", orgId as string))
      .order("desc")
      .collect();
  },
});

// ---------------------------------------------------------------------------
// Mutation: create a new invoice.
// Requires the org:invoices:write permission.
// ---------------------------------------------------------------------------
export const createInvoice = mutation({
  args: {
    amount: v.number(),
    status: v.union(
      v.literal("draft"),
      v.literal("pending"),
      v.literal("paid"),
      v.literal("overdue"),
    ),
    customerId: v.id("customers"),
    date: v.number(),
    dueDate: v.optional(v.number()),
    description: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new ConvexError("Not authenticated");

    // ----- Permission check -----
    const permissions = getOrgPermissions(
      identity as unknown as Record<string, unknown>,
    );
    if (!permissions.includes("org:invoices:write")) {
      throw new ConvexError("Missing permission: org:invoices:write");
    }

    const orgId = identity.orgId ?? (identity as any)["org_id"];
    if (!orgId) throw new ConvexError("No active organisation");

    // Ensure the customer belongs to the same org
    const customer = await ctx.db.get(args.customerId);
    if (!customer || customer.orgId !== orgId) {
      throw new ConvexError("Customer not found in your organisation");
    }

    return ctx.db.insert("invoices", {
      ...args,
      orgId: orgId as string,
      createdBy: identity.subject,
    });
  },
});
