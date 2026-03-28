import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  users: defineTable({
    tokenIdentifier: v.string(),
    name: v.optional(v.string()),
    email: v.optional(v.string()),
    pictureUrl: v.optional(v.string()),
    orgId: v.optional(v.string()),
    orgRole: v.optional(v.string()),
  }).index("by_token", ["tokenIdentifier"]),

  customers: defineTable({
    name: v.string(),
    email: v.string(),
    phone: v.optional(v.string()),
    orgId: v.string(),
  })
    .index("by_org", ["orgId"])
    .index("by_email", ["email"]),

  invoices: defineTable({
    amount: v.number(),
    status: v.union(
      v.literal("draft"),
      v.literal("pending"),
      v.literal("paid"),
      v.literal("overdue"),
    ),
    customerId: v.id("customers"),
    date: v.number(), // Unix timestamp (ms)
    dueDate: v.optional(v.number()),
    description: v.optional(v.string()),
    orgId: v.string(),
    createdBy: v.string(), // Clerk user ID (subject)
    stripeSessionId: v.optional(v.string()),
  })
    .index("by_org", ["orgId"])
    .index("by_customer", ["customerId"])
    .index("by_org_and_status", ["orgId", "status"])
    .index("by_stripeSessionId", ["stripeSessionId"]),

  emails: defineTable({
    invoiceId: v.id("invoices"),
    customerId: v.id("customers"),
    to: v.string(),
    subject: v.string(),
    status: v.union(v.literal("sent"), v.literal("failed")),
    error: v.optional(v.string()),
    sentAt: v.number(),
    sentBy: v.string(),
    orgId: v.string(),
  })
    .index("by_org", ["orgId"])
    .index("by_invoice", ["invoiceId"]),

  transactions: defineTable({
    amount: v.number(),
    type: v.union(v.literal("credit"), v.literal("debit")),
    invoiceId: v.optional(v.id("invoices")),
    customerId: v.optional(v.id("customers")),
    date: v.number(), // Unix timestamp (ms)
    description: v.string(),
    orgId: v.string(),
  })
    .index("by_org", ["orgId"])
    .index("by_invoice", ["invoiceId"])
    .index("by_org_and_date", ["orgId", "date"]),
});
