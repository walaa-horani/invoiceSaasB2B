import { mutation } from "./_generated/server";
import { v } from "convex/values";

// ---------------------------------------------------------------------------
// Run once to populate the database with demo data:
//   npx convex run seed:populate --prod   (or leave out --prod for dev)
// ---------------------------------------------------------------------------
export const populate = mutation({
  args: {
    orgId: v.string(), // pass your Clerk org ID so records are scoped correctly
  },
  handler: async (ctx, { orgId }) => {
    // ---- Customers ----
    const customerIds = await Promise.all([
      ctx.db.insert("customers", {
        name: "Acme Corp",
        email: "billing@acme.com",
        phone: "+1-555-0101",
        orgId,
      }),
      ctx.db.insert("customers", {
        name: "Globex Industries",
        email: "ap@globex.com",
        phone: "+1-555-0202",
        orgId,
      }),
      ctx.db.insert("customers", {
        name: "Initech LLC",
        email: "finance@initech.com",
        orgId,
      }),
    ]);

    const [acmeId, globexId, initechId] = customerIds;

    // ---- Invoices ----
    const now = Date.now();
    const day = 86_400_000;

    const invoiceIds = await Promise.all([
      ctx.db.insert("invoices", {
        amount: 4_500_00, // stored in cents
        status: "paid",
        customerId: acmeId,
        date: now - 30 * day,
        dueDate: now - 15 * day,
        description: "Q1 SaaS Subscription",
        orgId,
        createdBy: "seed",
      }),
      ctx.db.insert("invoices", {
        amount: 12_000_00,
        status: "pending",
        customerId: globexId,
        date: now - 7 * day,
        dueDate: now + 23 * day,
        description: "Professional Services – March",
        orgId,
        createdBy: "seed",
      }),
      ctx.db.insert("invoices", {
        amount: 750_00,
        status: "overdue",
        customerId: initechId,
        date: now - 45 * day,
        dueDate: now - 15 * day,
        description: "Support Retainer – Feb",
        orgId,
        createdBy: "seed",
      }),
      ctx.db.insert("invoices", {
        amount: 2_200_00,
        status: "draft",
        customerId: acmeId,
        date: now,
        dueDate: now + 30 * day,
        description: "Q2 SaaS Subscription",
        orgId,
        createdBy: "seed",
      }),
    ]);

    const [inv1, inv2, inv3] = invoiceIds;

    // ---- Transactions ----
    await Promise.all([
      ctx.db.insert("transactions", {
        amount: 4_500_00,
        type: "credit",
        invoiceId: inv1,
        customerId: acmeId,
        date: now - 14 * day,
        description: "Payment received – INV-001",
        orgId,
      }),
      ctx.db.insert("transactions", {
        amount: 12_000_00,
        type: "debit",
        invoiceId: inv2,
        customerId: globexId,
        date: now - 7 * day,
        description: "Invoice issued – INV-002",
        orgId,
      }),
      ctx.db.insert("transactions", {
        amount: 750_00,
        type: "debit",
        invoiceId: inv3,
        customerId: initechId,
        date: now - 45 * day,
        description: "Invoice issued – INV-003 (overdue)",
        orgId,
      }),
      ctx.db.insert("transactions", {
        amount: 500_00,
        type: "credit",
        date: now - 3 * day,
        description: "Partial payment – Initech",
        customerId: initechId,
        orgId,
      }),
    ]);

    return {
      customers: customerIds.length,
      invoices: invoiceIds.length,
      transactions: 4,
    };
  },
});
