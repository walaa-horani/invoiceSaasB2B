import { v } from "convex/values";
import { internalMutation, query } from "./_generated/server";

// ---------------------------------------------------------------------------
// Internal mutation: save Stripe session ID on invoice.
// ---------------------------------------------------------------------------
export const saveStripeSession = internalMutation({
  args: {
    invoiceId: v.id("invoices"),
    stripeSessionId: v.string(),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.invoiceId, {
      stripeSessionId: args.stripeSessionId,
    });
  },
});

// ---------------------------------------------------------------------------
// Internal mutation: mark invoice as paid + create transaction.
// Called by the Stripe webhook handler.
// ---------------------------------------------------------------------------
export const fulfillPayment = internalMutation({
  args: {
    stripeSessionId: v.string(),
  },
  handler: async (ctx, args) => {
    // Find the invoice by Stripe session ID
    const invoice = await ctx.db
      .query("invoices")
      .withIndex("by_stripeSessionId", (q) =>
        q.eq("stripeSessionId", args.stripeSessionId),
      )
      .unique();

    if (!invoice) {
      console.error(
        `Stripe webhook: no invoice found for session ${args.stripeSessionId}`,
      );
      return;
    }

    // Already paid — idempotency guard
    if (invoice.status === "paid") return;

    // Update invoice status to paid
    await ctx.db.patch(invoice._id, { status: "paid" });

    // Create a credit transaction
    await ctx.db.insert("transactions", {
      amount: invoice.amount,
      type: "credit",
      invoiceId: invoice._id,
      customerId: invoice.customerId,
      date: Date.now(),
      description: `Payment received for invoice #${invoice._id.slice(-6).toUpperCase()}`,
      orgId: invoice.orgId,
    });
  },
});

// ---------------------------------------------------------------------------
// Public query: fetch invoice details for the customer-facing payment page.
// No auth required — customers access this via a link in their email.
// Only exposes the minimum data needed to display the payment page.
// ---------------------------------------------------------------------------
export const getInvoiceForPayment = query({
  args: { invoiceId: v.id("invoices") },
  handler: async (ctx, args) => {
    const invoice = await ctx.db.get(args.invoiceId);
    if (!invoice) return null;

    const customer = await ctx.db.get(invoice.customerId);

    return {
      invoiceId: invoice._id,
      amount: invoice.amount,
      status: invoice.status,
      date: invoice.date,
      dueDate: invoice.dueDate,
      description: invoice.description,
      customerName: customer?.name ?? "Customer",
    };
  },
});
