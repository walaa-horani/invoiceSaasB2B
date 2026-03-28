import Link from 'next/link';
import { Home, FileText, Activity, Users } from 'lucide-react';

export function Sidebar() {
  return (
    <div className="w-64 h-full border-r border-zinc-800 bg-zinc-950 text-zinc-300 flex flex-col">
      <div className="flex items-center h-16 px-6 border-b border-zinc-800">
        <h2 className="text-xl font-bold tracking-tight text-white">BalanceFlow</h2>
      </div>
      <nav className="flex-1 p-4 space-y-2">
        <Link href="/" className="flex items-center gap-3 px-3 py-2 rounded-md hover:bg-zinc-900 text-sm font-medium transition-colors">
          <Home className="w-4 h-4" /> Home
        </Link>
        <Link href="/invoices" className="flex items-center gap-3 px-3 py-2 rounded-md hover:bg-zinc-900 text-sm font-medium transition-colors">
          <FileText className="w-4 h-4" /> Invoices
        </Link>
        <Link href="/transactions" className="flex items-center gap-3 px-3 py-2 rounded-md hover:bg-zinc-900 text-sm font-medium transition-colors">
          <Activity className="w-4 h-4" /> Transactions
        </Link>
        <Link href="/customers" className="flex items-center gap-3 px-3 py-2 rounded-md hover:bg-zinc-900 text-sm font-medium transition-colors">
          <Users className="w-4 h-4" /> Customers
        </Link>
      </nav>
    </div>
  )
}
