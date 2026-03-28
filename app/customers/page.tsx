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

export default function CustomersPage() {
  const customers = useQuery(api.customers.getCustomers, {});

  return (
    <div className="flex flex-col gap-6 max-w-6xl mx-auto">
      <div>
        <h1 className="text-3xl font-bold">Customers</h1>
        <p className="text-zinc-400">Manage your organization&apos;s customer directory.</p>
      </div>

      <div className="border border-zinc-800 rounded-lg bg-zinc-950 text-zinc-100 mt-4 overflow-hidden">
        <Table>
          <TableHeader className="bg-zinc-900 border-b border-zinc-800">
            <TableRow className="hover:bg-transparent">
              <TableHead className="font-semibold text-zinc-300">Name</TableHead>
              <TableHead className="font-semibold text-zinc-300">Email</TableHead>
              <TableHead className="font-semibold text-zinc-300">Phone</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {customers === undefined ? (
              <TableRow>
                <TableCell colSpan={3} className="text-center py-8 text-zinc-500">Loading customers...</TableCell>
              </TableRow>
            ) : customers === null ? (
              <TableRow>
                <TableCell colSpan={3} className="text-center py-8 text-zinc-500">No permission or no active organization.</TableCell>
              </TableRow>
            ) : customers.length === 0 ? (
              <TableRow>
                <TableCell colSpan={3} className="text-center py-8 text-zinc-500">No customers found.</TableCell>
              </TableRow>
            ) : (
              customers.map((c) => (
                <TableRow key={c._id} className="hover:bg-zinc-900/50 border-b border-zinc-800 transition-colors">
                  <TableCell className="font-medium">{c.name}</TableCell>
                  <TableCell className="text-zinc-400">{c.email}</TableCell>
                  <TableCell className="text-zinc-400">{c.phone || "—"}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
