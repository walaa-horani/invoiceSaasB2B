"use client";

import { useAuth } from "@clerk/nextjs";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { NewInvoiceDialog } from "../components/NewInvoiceDialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { InvoiceActions } from "../components/InvoiceActions";

export default function InvoicesPage() {
  const { has } = useAuth();
  const canWrite = has ? has({ permission: "org:invoices:write" }) : false;
  
  const invoices = useQuery(api.invoices.listInvoices, {});
  const customers = useQuery(api.customers.getCustomers, {});
  
  const getCustomerName = (id: string) => {
    if (!customers) return "Loading...";
    const c = customers.find((c) => c._id === id);
    return c ? c.name : "Unknown Customer";
  };
  
  return (
    <div className="flex flex-col gap-6 max-w-6xl mx-auto">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Invoices</h1>
          <p className="text-zinc-400">Manage and track your organization's billing activity.</p>
        </div>
        {canWrite && <NewInvoiceDialog />}
      </div>

      <div className="border border-zinc-800 rounded-lg bg-zinc-950 text-zinc-100 mt-4 overflow-hidden">
        <Table>
          <TableHeader className="bg-zinc-900 border-b border-zinc-800">
            <TableRow className="hover:bg-transparent">
              <TableHead className="font-semibold text-zinc-300">Customer</TableHead>
              <TableHead className="font-semibold text-zinc-300">Amount</TableHead>
              <TableHead className="font-semibold text-zinc-300">Status</TableHead>
              <TableHead className="font-semibold text-zinc-300">Description</TableHead>
              <TableHead className="font-semibold text-zinc-300">Date</TableHead>
              {canWrite && <TableHead className="w-12"></TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {invoices === undefined ? (
              <TableRow><TableCell colSpan={5} className="text-center py-8 text-zinc-500">Loading invoices...</TableCell></TableRow>
            ) : invoices === null ? (
              <TableRow><TableCell colSpan={5} className="text-center py-8 text-zinc-500">No permission or no active organization.</TableCell></TableRow>
            ) : invoices.length === 0 ? (
              <TableRow><TableCell colSpan={5} className="text-center py-8 text-zinc-500">No invoices found. Create one above.</TableCell></TableRow>
            ) : (
              invoices.map((inv) => (
                <TableRow key={inv._id} className="hover:bg-zinc-900/50 border-b border-zinc-800 transition-colors">
                  <TableCell className="font-medium">{getCustomerName(inv.customerId)}</TableCell>
                  <TableCell className="font-medium text-emerald-400">${inv.amount.toFixed(2)}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className={`capitalize ${
                      inv.status === 'paid' ? 'bg-emerald-950 text-emerald-400 border-emerald-800' : 
                      inv.status === 'overdue' ? 'bg-rose-950 text-rose-400 border-rose-800' : 
                      'bg-zinc-800 text-zinc-300 border-zinc-700'
                    }`}>
                      {inv.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-zinc-400">{inv.description || "—"}</TableCell>
                  <TableCell className="text-zinc-400">{new Date(inv.date).toLocaleDateString()}</TableCell>
                  {canWrite && (
                    <TableCell>
                      <InvoiceActions 
                        invoiceId={inv._id} 
                        initialData={{
                          amount: inv.amount,
                          status: inv.status,
                          description: inv.description
                        }}
                      />
                    </TableCell>
                  )}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
