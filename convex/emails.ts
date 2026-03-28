import { ConvexError, v } from "convex/values";
import { action, internalAction, internalMutation, internalQuery, query } from "./_generated/server";
import { internal, api } from "./_generated/api";
import { Id } from "./_generated/dataModel";
import { getPermissions, getOrgId } from "./permissions";

// ---------------------------------------------------------------------------
// Internal mutation: log the email result to the database.
// ---------------------------------------------------------------------------
export const recordEmail = internalMutation({
  args: {
    invoiceId: v.id("invoices"),
    customerId: v.id("customers"),
    to: v.string(),
    subject: v.string(),
    status: v.union(v.literal("sent"), v.literal("failed")),
    error: v.optional(v.string()),
    sentAt: v.number(),
    sentBy: v.string(),
    orgId: v.string(),
  },
  handler: async (ctx, args) => {
    await ctx.db.insert("emails", args);
  },
});

// ---------------------------------------------------------------------------
// Action: send an invoice email via Resend.
// Requires org:invoices:write permission.
// ---------------------------------------------------------------------------
export const sendInvoiceEmail = action({
  args: {
    invoiceId: v.id("invoices"),
  },
  handler: async (ctx, args): Promise<{ success: boolean; to: string }> => {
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

    // Fetch invoice and customer data
    const invoice: {
      invoiceId: Id<"invoices">;
      amount: number;
      status: string;
      date: number;
      dueDate?: number;
      description?: string;
      customerId: Id<"customers">;
      customerName: string;
      customerEmail: string;
    } | null = await ctx.runQuery(api.emails.getInvoiceWithCustomer, {
      invoiceId: args.invoiceId,
    });

    if (!invoice) {
      throw new ConvexError("Invoice not found in your organisation");
    }

    const SITE_URL = process.env.SITE_URL ?? "http://localhost:3000";
    const payUrl = `${SITE_URL}/pay/${invoice.invoiceId}`;

    const subject = `Invoice #${invoice.invoiceId.slice(-6).toUpperCase()} — $${invoice.amount.toFixed(2)} ${invoice.status === "paid" ? "(Paid)" : "(Due)"}`;

    const payButton = invoice.status !== "paid"
      ? `<a href="${payUrl}" style="display: inline-block; background-color: #4f46e5; color: #ffffff; text-decoration: none; padding: 12px 32px; border-radius: 6px; font-weight: 600; font-size: 16px; margin-top: 8px;">Pay Now</a>`
      : `<p style="color: #059669; font-weight: 600;">This invoice has been paid. Thank you!</p>`;

    const htmlBody = `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 24px;">
        <h2 style="color: #111; margin-bottom: 4px;">BalanceFlow Invoice</h2>
        <p style="color: #666; margin-top: 0;">From your organisation</p>
        <hr style="border: none; border-top: 1px solid #e5e5e5; margin: 20px 0;" />
        <table style="width: 100%; border-collapse: collapse;">
          <tr>
            <td style="padding: 8px 0; color: #666;">Customer</td>
            <td style="padding: 8px 0; text-align: right; font-weight: 600;">${invoice.customerName}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; color: #666;">Amount</td>
            <td style="padding: 8px 0; text-align: right; font-weight: 600; color: #059669;">$${invoice.amount.toFixed(2)}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; color: #666;">Status</td>
            <td style="padding: 8px 0; text-align: right; font-weight: 600; text-transform: capitalize;">${invoice.status}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; color: #666;">Date</td>
            <td style="padding: 8px 0; text-align: right;">${new Date(invoice.date).toLocaleDateString()}</td>
          </tr>
          ${invoice.dueDate ? `<tr><td style="padding: 8px 0; color: #666;">Due Date</td><td style="padding: 8px 0; text-align: right;">${new Date(invoice.dueDate).toLocaleDateString()}</td></tr>` : ""}
          ${invoice.description ? `<tr><td style="padding: 8px 0; color: #666;">Description</td><td style="padding: 8px 0; text-align: right;">${invoice.description}</td></tr>` : ""}
        </table>
        <div style="text-align: center; margin: 24px 0;">
          ${payButton}
        </div>
        <hr style="border: none; border-top: 1px solid #e5e5e5; margin: 20px 0;" />
        <p style="color: #999; font-size: 12px;">Sent via BalanceFlow</p>
      </div>
    `;

    const RESEND_API_KEY = process.env.RESEND_API_KEY;
    if (!RESEND_API_KEY) {
      throw new ConvexError("RESEND_API_KEY is not configured. Set it with: npx convex env set RESEND_API_KEY <key>");
    }

    let emailStatus: "sent" | "failed" = "sent";
    let error: string | undefined;

    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${RESEND_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: "BalanceFlow <onboarding@resend.dev>",
          // Free plan: can only send to your own verified email.
          // Switch to invoice.customerEmail once you verify a domain.
          to: [identity.email ?? invoice.customerEmail],
          subject,
          html: htmlBody,
        }),
      });

      if (!res.ok) {
        const body = await res.text();
        emailStatus = "failed";
        error = `Resend API error ${res.status}: ${body}`;
      }
    } catch (e: unknown) {
      emailStatus = "failed";
      error = e instanceof Error ? e.message : "Unknown error";
    }

    // Log the email
    await ctx.runMutation(internal.emails.recordEmail, {
      invoiceId: args.invoiceId,
      customerId: invoice.customerId,
      to: invoice.customerEmail,
      subject,
      status: emailStatus,
      error,
      sentAt: Date.now(),
      sentBy: identity.subject,
      orgId,
    });

    if (emailStatus === "failed") {
      throw new ConvexError(`Failed to send email: ${error}`);
    }

    return { success: true, to: invoice.customerEmail };
  },
});

// ---------------------------------------------------------------------------
// Helper query: fetch invoice + customer data (used by the action above).
// ---------------------------------------------------------------------------
export const getInvoiceWithCustomer = query({
  args: { invoiceId: v.id("invoices") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;

    const orgId = getOrgId(identity as unknown as Record<string, unknown>);
    if (!orgId) return null;

    const invoice = await ctx.db.get(args.invoiceId);
    if (!invoice || invoice.orgId !== orgId) return null;

    const customer = await ctx.db.get(invoice.customerId);
    if (!customer) return null;

    return {
      invoiceId: invoice._id,
      amount: invoice.amount,
      status: invoice.status,
      date: invoice.date,
      dueDate: invoice.dueDate,
      description: invoice.description,
      customerId: customer._id,
      customerName: customer.name,
      customerEmail: customer.email,
    };
  },
});

// ---------------------------------------------------------------------------
// Internal action: auto-send invoice email (called via scheduler, no auth).
// ---------------------------------------------------------------------------
export const autoSendInvoiceEmail = internalAction({
  args: {
    invoiceId: v.id("invoices"),
    orgId: v.string(),
    sentBy: v.string(),
    tokenIdentifier: v.string(),
  },
  handler: async (ctx, args): Promise<void> => {
    // Look up the sender's email from the users table
    const senderEmail: string | null = await ctx.runQuery(
      internal.emails.getUserEmailByToken,
      { tokenIdentifier: args.tokenIdentifier },
    );
    if (!senderEmail) {
      console.error("autoSendInvoiceEmail: could not find sender email");
      return;
    }

    const invoice: {
      invoiceId: Id<"invoices">;
      amount: number;
      status: string;
      date: number;
      dueDate?: number;
      description?: string;
      customerId: Id<"customers">;
      customerName: string;
      customerEmail: string;
    } | null = await ctx.runQuery(internal.emails.getInvoiceWithCustomerInternal, {
      invoiceId: args.invoiceId,
    });

    if (!invoice) {
      console.error(`autoSendInvoiceEmail: invoice ${args.invoiceId} not found`);
      return;
    }

    const SITE_URL = process.env.SITE_URL ?? "http://localhost:3000";
    const payUrl = `${SITE_URL}/pay/${invoice.invoiceId}`;

    const subject = `Invoice #${invoice.invoiceId.slice(-6).toUpperCase()} — $${invoice.amount.toFixed(2)} ${invoice.status === "paid" ? "(Paid)" : "(Due)"}`;

    const payButton = invoice.status !== "paid"
      ? `<a href="${payUrl}" style="display: inline-block; background-color: #4f46e5; color: #ffffff; text-decoration: none; padding: 12px 32px; border-radius: 6px; font-weight: 600; font-size: 16px; margin-top: 8px;">Pay Now</a>`
      : `<p style="color: #059669; font-weight: 600;">This invoice has been paid. Thank you!</p>`;

    const htmlBody = `
      <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 24px;">
        <h2 style="color: #111; margin-bottom: 4px;">BalanceFlow Invoice</h2>
        <p style="color: #666; margin-top: 0;">From your organisation</p>
        <hr style="border: none; border-top: 1px solid #e5e5e5; margin: 20px 0;" />
        <table style="width: 100%; border-collapse: collapse;">
          <tr>
            <td style="padding: 8px 0; color: #666;">Customer</td>
            <td style="padding: 8px 0; text-align: right; font-weight: 600;">${invoice.customerName}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; color: #666;">Amount</td>
            <td style="padding: 8px 0; text-align: right; font-weight: 600; color: #059669;">$${invoice.amount.toFixed(2)}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; color: #666;">Status</td>
            <td style="padding: 8px 0; text-align: right; font-weight: 600; text-transform: capitalize;">${invoice.status}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; color: #666;">Date</td>
            <td style="padding: 8px 0; text-align: right;">${new Date(invoice.date).toLocaleDateString()}</td>
          </tr>
          ${invoice.dueDate ? `<tr><td style="padding: 8px 0; color: #666;">Due Date</td><td style="padding: 8px 0; text-align: right;">${new Date(invoice.dueDate).toLocaleDateString()}</td></tr>` : ""}
          ${invoice.description ? `<tr><td style="padding: 8px 0; color: #666;">Description</td><td style="padding: 8px 0; text-align: right;">${invoice.description}</td></tr>` : ""}
        </table>
        <div style="text-align: center; margin: 24px 0;">
          ${payButton}
        </div>
        <hr style="border: none; border-top: 1px solid #e5e5e5; margin: 20px 0;" />
        <p style="color: #999; font-size: 12px;">Sent via BalanceFlow</p>
      </div>
    `;

    const RESEND_API_KEY = process.env.RESEND_API_KEY;
    if (!RESEND_API_KEY) {
      console.error("autoSendInvoiceEmail: RESEND_API_KEY is not configured");
      return;
    }

    let emailStatus: "sent" | "failed" = "sent";
    let error: string | undefined;

    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${RESEND_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: "BalanceFlow <onboarding@resend.dev>",
          to: [senderEmail],
          subject,
          html: htmlBody,
        }),
      });

      if (!res.ok) {
        const body = await res.text();
        emailStatus = "failed";
        error = `Resend API error ${res.status}: ${body}`;
      }
    } catch (e: unknown) {
      emailStatus = "failed";
      error = e instanceof Error ? e.message : "Unknown error";
    }

    await ctx.runMutation(internal.emails.recordEmail, {
      invoiceId: args.invoiceId,
      customerId: invoice.customerId,
      to: invoice.customerEmail,
      subject,
      status: emailStatus,
      error,
      sentAt: Date.now(),
      sentBy: args.sentBy,
      orgId: args.orgId,
    });

    if (emailStatus === "failed") {
      console.error(`autoSendInvoiceEmail failed: ${error}`);
    }
  },
});

// ---------------------------------------------------------------------------
// Internal query: get user email by tokenIdentifier.
// ---------------------------------------------------------------------------
export const getUserEmailByToken = internalQuery({
  args: { tokenIdentifier: v.string() },
  handler: async (ctx, args) => {
    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", args.tokenIdentifier))
      .unique();
    return user?.email ?? null;
  },
});

// ---------------------------------------------------------------------------
// Internal query: fetch invoice + customer (no auth, for scheduled actions).
// ---------------------------------------------------------------------------
export const getInvoiceWithCustomerInternal = internalQuery({
  args: { invoiceId: v.id("invoices") },
  handler: async (ctx, args) => {
    const invoice = await ctx.db.get(args.invoiceId);
    if (!invoice) return null;

    const customer = await ctx.db.get(invoice.customerId);
    if (!customer) return null;

    return {
      invoiceId: invoice._id,
      amount: invoice.amount,
      status: invoice.status,
      date: invoice.date,
      dueDate: invoice.dueDate,
      description: invoice.description,
      customerId: customer._id,
      customerName: customer.name,
      customerEmail: customer.email,
    };
  },
});

// ---------------------------------------------------------------------------
// Query: list email log for the org.
// ---------------------------------------------------------------------------
export const listEmails = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;

    const permissions = getPermissions(
      identity as unknown as Record<string, unknown>,
    );
    if (!permissions.includes("org:invoices:read")) return null;

    const orgId = getOrgId(identity as unknown as Record<string, unknown>);
    if (!orgId) return null;

    return ctx.db
      .query("emails")
      .withIndex("by_org", (q) => q.eq("orgId", orgId))
      .order("desc")
      .take(50);
  },
});
