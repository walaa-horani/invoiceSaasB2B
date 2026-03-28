import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { internal } from "./_generated/api";
import { getPermissions, getOrgId } from "./permissions";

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
    if (!identity) return null;

    const permissions = getPermissions(
      identity as unknown as Record<string, unknown>,
    );
    if (!permissions.includes("org:invoices:read")) {
      return null;
    }

    const orgId = getOrgId(identity as unknown as Record<string, unknown>);
    if (!orgId) return null;

    if (args.status) {
      return ctx.db
        .query("invoices")
        .withIndex("by_org_and_status", (q) =>
          q.eq("orgId", orgId).eq("status", args.status!),
        )
        .order("desc")
        .collect();
    }

    return ctx.db
      .query("invoices")
      .withIndex("by_org", (q) => q.eq("orgId", orgId))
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
    const permissions = getPermissions(
      identity as unknown as Record<string, unknown>,
    );
    if (!permissions.includes("org:invoices:write")) {
      throw new ConvexError("Missing permission: org:invoices:write");
    }

    const orgId = getOrgId(identity as unknown as Record<string, unknown>);
    if (!orgId) throw new ConvexError("No active organisation");

    // Ensure the customer belongs to the same org
    const customer = await ctx.db.get(args.customerId);
    if (!customer || customer.orgId !== orgId) {
      throw new ConvexError("Customer not found in your organisation");
    }

    const invoiceId = await ctx.db.insert("invoices", {
      ...args,
      orgId,
      createdBy: identity.subject,
    });

    // Auto-send invoice email to the customer
    await ctx.scheduler.runAfter(0, internal.emails.autoSendInvoiceEmail, {
      invoiceId,
      orgId,
      sentBy: identity.subject,
      tokenIdentifier: identity.tokenIdentifier,
    });

    return invoiceId;
  },
});

// ---------------------------------------------------------------------------
// Mutation: update an existing invoice.
// Requires the org:invoices:write permission.
// ---------------------------------------------------------------------------
export const updateInvoice = mutation({
  args: {
    id: v.id("invoices"),
    amount: v.optional(v.number()),
    status: v.optional(v.union(
      v.literal("draft"),
      v.literal("pending"),
      v.literal("paid"),
      v.literal("overdue"),
    )),
    description: v.optional(v.string()),
    dueDate: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const { id, ...patch } = args;
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new ConvexError("Not authenticated");

    const permissions = getPermissions(
      identity as unknown as Record<string, unknown>,
    );
    if (!permissions.includes("org:invoices:write")) {
      throw new ConvexError("Missing permission: org:invoices:write");
    }

    const orgId = getOrgId(identity as unknown as Record<string, unknown>);
    if (!orgId) throw new ConvexError("No active organisation");

    const existing = await ctx.db.get(id);
    if (!existing || existing.orgId !== orgId) {
      throw new ConvexError("Invoice not found in your organisation");
    }

    await ctx.db.patch(id, patch);
  },
});

// ---------------------------------------------------------------------------
// Mutation: delete an existing invoice.
// Requires the org:invoices:write permission.
// ---------------------------------------------------------------------------
export const deleteInvoice = mutation({
  args: { id: v.id("invoices") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new ConvexError("Not authenticated");

    const permissions = getPermissions(
      identity as unknown as Record<string, unknown>,
    );
    if (!permissions.includes("org:invoices:write")) {
      throw new ConvexError("Missing permission: org:invoices:write");
    }

    const orgId = getOrgId(identity as unknown as Record<string, unknown>);
    if (!orgId) throw new ConvexError("No active organisation");

    const existing = await ctx.db.get(args.id);
    if (!existing || existing.orgId !== orgId) {
      throw new ConvexError("Invoice not found in your organisation");
    }

    await ctx.db.delete(args.id);
  },
});
