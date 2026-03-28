import { OrganizationSwitcher, UserButton, Show } from "@clerk/nextjs";
import { auth } from "@clerk/nextjs/server";

export async function Navbar() {
  const { orgRole } = await auth();

  const roleText = orgRole ? orgRole.replace('org:', '') : 'Member';

  return (
    <header className="flex justify-between items-center px-6 h-16 border-b border-zinc-800 bg-zinc-950 text-white">
      <div className="flex items-center gap-4">
        <Show when="signed-in">
          <span className="text-sm font-medium px-3 py-1 rounded-full bg-zinc-900 border border-zinc-800 text-zinc-300 shadow-sm capitalize">
            {roleText}
          </span>
        </Show>
      </div>
      <div className="flex items-center gap-4">
        <Show when="signed-in">
          <OrganizationSwitcher 
            appearance={{ 
              elements: { 
                organizationSwitcherTrigger: "text-white hover:bg-zinc-900",
                organizationPreviewTextContainer: "text-zinc-200"
              } 
            }} 
          />
          <UserButton />
        </Show>
      </div>
    </header>
  )
}
