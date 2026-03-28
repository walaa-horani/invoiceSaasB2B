"use client";

import { use, useState } from "react";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";

export default function PayInvoicePage({
  params,
  searchParams,
}: {
  params: Promise<{ invoiceId: string }>;
  searchParams: Promise<{ success?: string; cancelled?: string }>;
}) {
  const { invoiceId } = use(params);
  const { success, cancelled } = use(searchParams);
  const [loading, setLoading] = useState(false);

  const invoice = useQuery(api.stripeMutations.getInvoiceForPayment, {
    invoiceId: invoiceId as Id<"invoices">,
  });

  if (invoice === undefined) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
        <p className="text-zinc-400 text-lg">Loading invoice...</p>
      </div>
    );
  }

  if (invoice === null) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-zinc-100 mb-2">Invoice Not Found</h1>
          <p className="text-zinc-400">This invoice does not exist or has been removed.</p>
        </div>
      </div>
    );
  }

  const isPaid = invoice.status === "paid" || success === "true";

  const handlePay = async () => {
    setLoading(true);
    try {
      const convexSiteUrl = process.env.NEXT_PUBLIC_CONVEX_SITE_URL;
      const res = await fetch(`${convexSiteUrl}/create-checkout`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ invoiceId }),
      });

      if (!res.ok) {
        const err = await res.text();
        alert(`Payment error: ${err}`);
        return;
      }

      const { url } = await res.json();
      window.location.href = url;
    } catch {
      alert("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-zinc-900 border border-zinc-800 rounded-xl p-8">
        <h1 className="text-2xl font-bold text-zinc-100 mb-1">BalanceFlow</h1>
        <p className="text-zinc-500 text-sm mb-6">Invoice Payment</p>

        <div className="space-y-4 mb-8">
          <div className="flex justify-between">
            <span className="text-zinc-400">Customer</span>
            <span className="text-zinc-100 font-medium">{invoice.customerName}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-zinc-400">Amount</span>
            <span className="text-emerald-400 font-bold text-xl">${invoice.amount.toFixed(2)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-zinc-400">Status</span>
            <span className={`font-medium capitalize ${isPaid ? "text-emerald-400" : "text-amber-400"}`}>
              {isPaid ? "Paid" : invoice.status}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-zinc-400">Date</span>
            <span className="text-zinc-300">{new Date(invoice.date).toLocaleDateString()}</span>
          </div>
          {invoice.dueDate && (
            <div className="flex justify-between">
              <span className="text-zinc-400">Due Date</span>
              <span className="text-zinc-300">{new Date(invoice.dueDate).toLocaleDateString()}</span>
            </div>
          )}
          {invoice.description && (
            <div className="flex justify-between">
              <span className="text-zinc-400">Description</span>
              <span className="text-zinc-300">{invoice.description}</span>
            </div>
          )}
        </div>

        {cancelled === "true" && !isPaid && (
          <div className="bg-amber-950/30 border border-amber-800 rounded-lg p-3 mb-4 text-amber-300 text-sm text-center">
            Payment was cancelled. You can try again below.
          </div>
        )}

        {isPaid ? (
          <div className="bg-emerald-950/30 border border-emerald-800 rounded-lg p-4 text-center">
            <p className="text-emerald-400 font-semibold text-lg">Payment Complete</p>
            <p className="text-emerald-300/70 text-sm mt-1">Thank you for your payment!</p>
          </div>
        ) : (
          <button
            onClick={handlePay}
            disabled={loading}
            className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold py-3 px-4 rounded-lg transition-colors text-lg"
          >
            {loading ? "Redirecting to Stripe..." : `Pay $${invoice.amount.toFixed(2)}`}
          </button>
        )}

        <p className="text-zinc-600 text-xs text-center mt-6">
          Secured by Stripe. Powered by BalanceFlow.
        </p>
      </div>
    </div>
  );
}
