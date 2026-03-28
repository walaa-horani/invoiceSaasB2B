"use client"

import { Show, useAuth } from "@clerk/nextjs"


export interface Invoice {
    id: string
    customer: string
    amount: number
    status: 'paid' | 'pending' | 'overdue'
    date: string
}

const dummyInvoices: Invoice[] = [
    { id: 'INV-001', customer: 'Acme Corp', amount: 1250.00, status: 'paid', date: '2024-03-24' },
    { id: 'INV-002', customer: 'Global Tech', amount: 840.50, status: 'pending', date: '2024-03-25' },
    { id: 'INV-003', customer: 'Nimbus Inc', amount: 2100.00, status: 'overdue', date: '2024-03-20' },
    { id: 'INV-004', customer: 'Solaris Systems', amount: 450.00, status: 'paid', date: '2024-03-22' },
    { id: 'INV-005', customer: 'Velocity Media', amount: 3200.75, status: 'pending', date: '2024-03-26' },
]

const StatusBadge = ({ status }: { status: Invoice['status'] }) => {
    const styles = {
        paid: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
        pending: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
        overdue: 'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400',
    }

    return (
        <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${styles[status]}`}>
            {status}
        </span>
    )
}

export default function InvoiceList() {
    const { has } = useAuth()

    const canRead = has({
        permission: "org:invoices:read"
    })
    const canWrite = has({
        permission: "org:invoices:write"
    })

    if (!canRead && !canWrite) {
        return <div>You do not have permission to view invoices</div>
    }
    return (
        <Show when={{ feature: "ultra" }}>
            <div className="w-full max-w-5xl mx-auto py-8 px-4">
                <div className="flex justify-between items-center mb-8">
                    <div>
                        <h2 className="text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
                            Invoices
                        </h2>

                        <p className="text-zinc-500 dark:text-zinc-400 mt-1">
                            Manage and track your organization's billing activity.
                        </p>
                    </div>
                    {canWrite && (
                        <button className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg font-medium transition-colors duration-200 shadow-sm shadow-indigo-200 dark:shadow-none">
                            Create Invoice
                        </button>
                    )}
                </div>

                <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl overflow-hidden shadow-xl shadow-zinc-200/50 dark:shadow-none">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="bg-zinc-50 dark:bg-zinc-800/50 border-b border-zinc-200 dark:border-zinc-800">
                                    <th className="px-6 py-4 text-sm font-semibold text-zinc-600 dark:text-zinc-400">Invoice ID</th>
                                    <th className="px-6 py-4 text-sm font-semibold text-zinc-600 dark:text-zinc-400">Customer</th>
                                    <th className="px-6 py-4 text-sm font-semibold text-zinc-600 dark:text-zinc-400">Date</th>
                                    <th className="px-6 py-4 text-sm font-semibold text-zinc-600 dark:text-zinc-400 text-right">Amount</th>
                                    <th className="px-6 py-4 text-sm font-semibold text-zinc-600 dark:text-zinc-400 text-center">Status</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                                {dummyInvoices.map((invoice) => (
                                    <tr
                                        key={invoice.id}
                                        className="hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors duration-150 cursor-pointer"
                                    >
                                        <td className="px-6 py-4 text-sm font-medium text-indigo-600 dark:text-indigo-400">
                                            {invoice.id}
                                        </td>
                                        <td className="px-6 py-4 text-sm font-medium text-zinc-900 dark:text-zinc-100">
                                            {invoice.customer}
                                        </td>
                                        <td className="px-6 py-4 text-sm text-zinc-500 dark:text-zinc-400">
                                            {invoice.date}
                                        </td>
                                        <td className="px-6 py-4 text-sm font-semibold text-zinc-900 dark:text-zinc-100 text-right">
                                            ${invoice.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                        </td>
                                        <td className="px-6 py-4 text-center">
                                            <StatusBadge status={invoice.status} />
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </Show>
    )
}
