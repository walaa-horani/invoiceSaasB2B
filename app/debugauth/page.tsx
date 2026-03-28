"use client";

import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";

export default function DebugAuthPage() {
  const identity = useQuery(api.debug.whoAmI, {});

  return (
    <div className="max-w-3xl mx-auto">
      <h1 className="text-2xl font-bold mb-4">Auth Debug</h1>
      <pre className="bg-zinc-900 border border-zinc-800 rounded-lg p-4 text-sm text-zinc-300 overflow-auto whitespace-pre-wrap">
        {identity === undefined ? "Loading..." : JSON.stringify(identity, null, 2)}
      </pre>
    </div>
  );
}
