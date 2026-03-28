"use client";

import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";

export default function TransactionsPage() {
  const transactions = useQuery(api.transactions.listTransactions, {});

  return (
    <div className="flex flex-col gap-6 max-w-6xl mx-auto">
      <div>
        <h1 className="text-3xl font-bold">Transactions</h1>
        <p className="text-zinc-400">View your organization&apos;s financial activity.</p>
      </div>

      <div className="border border-zinc-800 rounded-lg bg-zinc-950 text-zinc-100 mt-4 overflow-hidden">
        <Table>
          <TableHeader className="bg-zinc-900 border-b border-zinc-800">
            <TableRow className="hover:bg-transparent">
              <TableHead className="font-semibold text-zinc-300">Description</TableHead>
              <TableHead className="font-semibold text-zinc-300">Type</TableHead>
              <TableHead className="font-semibold text-zinc-300">Amount</TableHead>
              <TableHead className="font-semibold text-zinc-300">Date</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {transactions === undefined ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center py-8 text-zinc-500">Loading transactions...</TableCell>
              </TableRow>
            ) : transactions === null ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center py-8 text-zinc-500">No permission or no active organization.</TableCell>
              </TableRow>
            ) : transactions.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center py-8 text-zinc-500">No transactions found.</TableCell>
              </TableRow>
            ) : (
              transactions.map((tx) => (
                <TableRow key={tx._id} className="hover:bg-zinc-900/50 border-b border-zinc-800 transition-colors">
                  <TableCell className="font-medium">{tx.description}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className={`capitalize ${
                      tx.type === "credit"
                        ? "bg-emerald-950 text-emerald-400 border-emerald-800"
                        : "bg-rose-950 text-rose-400 border-rose-800"
                    }`}>
                      {tx.type}
                    </Badge>
                  </TableCell>
                  <TableCell className={`font-medium ${tx.type === "credit" ? "text-emerald-400" : "text-rose-400"}`}>
                    {tx.type === "credit" ? "+" : "−"}${(tx.amount / 100).toFixed(2)}
                  </TableCell>
                  <TableCell className="text-zinc-400">{new Date(tx.date).toLocaleDateString()}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
