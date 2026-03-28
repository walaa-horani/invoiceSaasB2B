"use node";

import { ConvexError, v } from "convex/values";
import { action } from "./_generated/server";
import { api, internal } from "./_generated/api";
import { Id } from "./_generated/dataModel";
import { getPermissions, getOrgId } from "./permissions";
import Stripe from "stripe";

// ---------------------------------------------------------------------------
// Action: create a Stripe Checkout session for an invoice.
// Requires org:invoices:write permission.
// ---------------------------------------------------------------------------
export const createCheckoutSession = action({
  args: {
    invoiceId: v.id("invoices"),
  },
  handler: async (ctx, args): Promise<string> => {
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

    // Fetch invoice + customer
    const invoice: {
      invoiceId: Id<"invoices">;
      amount: number;
      status: string;
      customerId: Id<"customers">;
      customerName: string;
      customerEmail: string;
      description?: string;
    } | null = await ctx.runQuery(api.emails.getInvoiceWithCustomer, {
      invoiceId: args.invoiceId,
    });

    if (!invoice) {
      throw new ConvexError("Invoice not found in your organisation");
    }

    if (invoice.status === "paid") {
      throw new ConvexError("This invoice is already paid");
    }

    const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY;
    if (!STRIPE_SECRET_KEY) {
      throw new ConvexError(
        "STRIPE_SECRET_KEY not configured. Set it with: npx convex env set STRIPE_SECRET_KEY sk_test_...",
      );
    }

    const SITE_URL = process.env.SITE_URL ?? "http://localhost:3000";

    const stripe = new Stripe(STRIPE_SECRET_KEY);

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      line_items: [
        {
          price_data: {
            currency: "usd",
            product_data: {
              name: `Invoice for ${invoice.customerName}`,
              description: invoice.description || `Invoice #${invoice.invoiceId.slice(-6).toUpperCase()}`,
            },
            unit_amount: Math.round(invoice.amount * 100), // Stripe uses cents
          },
          quantity: 1,
        },
      ],
      mode: "payment",
      success_url: `${SITE_URL}/invoices?paid=true`,
      cancel_url: `${SITE_URL}/invoices?cancelled=true`,
      metadata: {
        invoiceId: invoice.invoiceId,
        orgId,
      },
    });

    // Store the session ID on the invoice so the webhook can find it
    await ctx.runMutation(internal.stripeMutations.saveStripeSession, {
      invoiceId: args.invoiceId,
      stripeSessionId: session.id,
    });

    return session.url!;
  },
});
