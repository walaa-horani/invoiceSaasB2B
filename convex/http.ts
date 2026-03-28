import { httpRouter } from "convex/server";
import { httpAction } from "./_generated/server";
import { api, internal } from "./_generated/api";

const http = httpRouter();

http.route({
  path: "/stripe-webhook",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const STRIPE_WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET;

    const body = await request.text();
    const signature = request.headers.get("stripe-signature");

    if (!signature || !STRIPE_WEBHOOK_SECRET) {
      return new Response("Missing signature or webhook secret", {
        status: 400,
      });
    }

    // Verify the Stripe webhook signature manually (no Node.js SDK needed)
    // We parse the signature header and use Web Crypto to verify the HMAC
    let event: { type: string; data: { object: Record<string, unknown> } };

    try {
      const parts = Object.fromEntries(
        signature.split(",").map((part) => {
          const [key, value] = part.split("=");
          return [key.trim(), value];
        }),
      );

      const timestamp = parts["t"];
      const expectedSig = parts["v1"];

      if (!timestamp || !expectedSig) {
        return new Response("Invalid signature format", { status: 400 });
      }

      // Reject requests older than 5 minutes to prevent replay attacks
      const ageSeconds = Math.floor(Date.now() / 1000) - parseInt(timestamp);
      if (ageSeconds > 300) {
        return new Response("Webhook timestamp too old", { status: 400 });
      }

      const payload = `${timestamp}.${body}`;
      const key = await crypto.subtle.importKey(
        "raw",
        new TextEncoder().encode(STRIPE_WEBHOOK_SECRET),
        { name: "HMAC", hash: "SHA-256" },
        false,
        ["sign"],
      );
      const signatureBuffer = await crypto.subtle.sign(
        "HMAC",
        key,
        new TextEncoder().encode(payload),
      );
      const computedSig = Array.from(new Uint8Array(signatureBuffer))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");

      if (computedSig !== expectedSig) {
        return new Response("Invalid signature", { status: 400 });
      }

      event = JSON.parse(body);
    } catch {
      return new Response("Webhook verification failed", { status: 400 });
    }

    // Handle the checkout.session.completed event
    if (event.type === "checkout.session.completed") {
      const session = event.data.object;
      const sessionId = session.id as string;

      await ctx.runMutation(internal.stripeMutations.fulfillPayment, {
        stripeSessionId: sessionId,
      });
    }

    return new Response("OK", { status: 200 });
  }),
});

// ---------------------------------------------------------------------------
// Public endpoint: create a Stripe Checkout session for customers.
// Called from the /pay/[invoiceId] page (no auth needed).
// ---------------------------------------------------------------------------
http.route({
  path: "/create-checkout",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const { invoiceId } = await request.json();
    if (!invoiceId) {
      return new Response("Missing invoiceId", { status: 400 });
    }

    const invoice = await ctx.runQuery(
      api.stripeMutations.getInvoiceForPayment,
      { invoiceId },
    );
    if (!invoice) {
      return new Response("Invoice not found", { status: 404 });
    }
    if (invoice.status === "paid") {
      return new Response(
        JSON.stringify({ error: "Invoice is already paid" }),
        { status: 400, headers: { "Content-Type": "application/json" } },
      );
    }

    const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY;
    if (!STRIPE_SECRET_KEY) {
      return new Response("Stripe not configured", { status: 500 });
    }
    const SITE_URL = process.env.SITE_URL ?? "http://localhost:3000";

    // Build a Stripe Checkout session using the REST API (no Node SDK in default runtime)
    const params = new URLSearchParams();
    params.append("payment_method_types[]", "card");
    params.append("line_items[0][price_data][currency]", "usd");
    params.append(
      "line_items[0][price_data][product_data][name]",
      `Invoice for ${invoice.customerName}`,
    );
    params.append(
      "line_items[0][price_data][product_data][description]",
      invoice.description ||
        `Invoice #${invoice.invoiceId.slice(-6).toUpperCase()}`,
    );
    params.append(
      "line_items[0][price_data][unit_amount]",
      String(Math.round(invoice.amount * 100)),
    );
    params.append("line_items[0][quantity]", "1");
    params.append("mode", "payment");
    params.append("success_url", `${SITE_URL}/pay/${invoiceId}?success=true`);
    params.append("cancel_url", `${SITE_URL}/pay/${invoiceId}?cancelled=true`);
    params.append("metadata[invoiceId]", invoiceId);

    const stripeRes = await fetch(
      "https://api.stripe.com/v1/checkout/sessions",
      {
        method: "POST",
        headers: {
          Authorization: `Basic ${btoa(STRIPE_SECRET_KEY + ":")}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: params.toString(),
      },
    );

    if (!stripeRes.ok) {
      const errBody = await stripeRes.text();
      return new Response(errBody, { status: 500 });
    }

    const session = await stripeRes.json();

    // Save the session ID on the invoice
    await ctx.runMutation(internal.stripeMutations.saveStripeSession, {
      invoiceId,
      stripeSessionId: session.id,
    });

    return new Response(JSON.stringify({ url: session.url }), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": SITE_URL,
      },
    });
  }),
});

// CORS preflight for create-checkout
http.route({
  path: "/create-checkout",
  method: "OPTIONS",
  handler: httpAction(async (ctx, request) => {
    const SITE_URL = process.env.SITE_URL ?? "http://localhost:3000";
    return new Response(null, {
      status: 204,
      headers: {
        "Access-Control-Allow-Origin": SITE_URL,
        "Access-Control-Allow-Methods": "POST",
        "Access-Control-Allow-Headers": "Content-Type",
      },
    });
  }),
});

export default http;
