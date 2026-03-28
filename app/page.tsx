import { auth } from "@clerk/nextjs/server";
import InvoiceList from "./component/invoiceList";
import { PricingTable } from "@clerk/nextjs";

export default async function Home() {
  const { orgId, userId, orgRole, orgPermissions, has } = await auth()

  const canRead = has({
    permission: "org:invoices:read"
  })
  const canWrite = has({
    permission: "org:invoices:write"
  })

  console.log("DEBUG:", { orgId, orgRole, orgPermissions, canRead, canWrite })

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-black font-sans pb-20">
      <main className="max-w-7xl mx-auto pt-10 px-4 sm:px-6 lg:px-8">
        <InvoiceList />
        <PricingTable for="organization" />

        {/* Auth Debug Section - Subtle at the bottom */}
        <div className="mt-20 p-6 border border-zinc-200 dark:border-zinc-800 rounded-xl bg-white dark:bg-zinc-900 shadow-sm">
          <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-4 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse"></span>
            Clerk Auth Context
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs font-mono">
            <div className="space-y-1">
              <span className="text-zinc-500 block">User ID</span>
              <span className="text-zinc-900 dark:text-zinc-300 break-all">{userId || 'Not signed in'}</span>
            </div>
            <div className="space-y-1">
              <span className="text-zinc-500 block">Organization ID</span>
              <span className="text-zinc-900 dark:text-zinc-300 break-all">{orgId || 'No organization selected'}</span>
            </div>
            <div className="space-y-1">
              <span className="text-zinc-500 block">Role / Permissions</span>
              <span className="text-zinc-900 dark:text-zinc-300">
                {orgRole || 'None'} • {canRead ? 'Can Read' : 'No Read'} • {canWrite ? 'Can Write' : 'No Write'}
              </span>
            </div>
            <div className="space-y-1 col-span-full">
              <span className="text-zinc-500 block">Raw orgPermissions</span>
              <span className="text-zinc-900 dark:text-zinc-300 break-all">
                {JSON.stringify(orgPermissions)}
              </span>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

