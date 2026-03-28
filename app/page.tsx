import { auth } from "@clerk/nextjs/server";
import { PricingTable } from "@clerk/nextjs";
import Link from "next/link";
import { ArrowRight, FileText, Users, Activity } from "lucide-react";

export default async function Home() {
  const { orgId, orgRole } = await auth();

  return (
    <div className="flex flex-col gap-10 max-w-6xl mx-auto">
      <div className="space-y-2">
        <h1 className="text-4xl font-bold tracking-tight text-white">Welcome to BalanceFlow</h1>
        <p className="text-zinc-400 text-lg">Your high-end accounting and financial overview.</p>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-6 border border-zinc-800 bg-zinc-950/50 hover:bg-zinc-900/50 transition-colors rounded-xl flex flex-col gap-4">
          <div className="p-3 bg-indigo-500/10 text-indigo-400 w-fit rounded-lg">
            <FileText className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-xl font-semibold mb-1 text-white">Invoices</h3>
            <p className="text-zinc-400 text-sm mb-4">Manage and track your organization's billing activity.</p>
            <Link href="/invoices" className="text-indigo-400 text-sm font-medium flex items-center gap-1 hover:text-indigo-300">
              View Invoices <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        <div className="p-6 border border-zinc-800 bg-zinc-950/50 hover:bg-zinc-900/50 transition-colors rounded-xl flex flex-col gap-4">
          <div className="p-3 bg-emerald-500/10 text-emerald-400 w-fit rounded-lg">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-xl font-semibold mb-1 text-white">Customers</h3>
            <p className="text-zinc-400 text-sm mb-4">View directory of active customers.</p>
            <Link href="/customers" className="text-emerald-400 text-sm font-medium flex items-center gap-1 hover:text-emerald-300">
              View Customers <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        <div className="p-6 border border-zinc-800 bg-zinc-950/50 hover:bg-zinc-900/50 transition-colors rounded-xl flex flex-col gap-4">
          <div className="p-3 bg-amber-500/10 text-amber-400 w-fit rounded-lg">
            <Activity className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-xl font-semibold mb-1 text-white">Organization</h3>
            <p className="text-zinc-400 text-sm mb-4">
              Currently acting as <span className="text-white capitalize font-medium">{orgRole?.replace('org:', '') || 'Member'}</span>.
            </p>
            <div className="font-mono text-xs text-zinc-500 bg-zinc-900 p-2 rounded break-all">
              {orgId || 'No Org ID'}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-8 pt-8 border-t border-zinc-800">
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-white mb-2">Subscription Plan</h2>
          <p className="text-zinc-400">Manage your billing and subscription through Clerk.</p>
        </div>
        <div className="bg-white rounded-xl overflow-hidden shadow-sm">
          <PricingTable for="organization" />
        </div>
      </div>
    </div>
  );
}
