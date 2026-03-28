"use client";

import { useEffect } from "react";
import { useConvexAuth, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";

// Renders nothing — its only job is to upsert the signed-in user into Convex
// whenever auth becomes ready. Drop this anywhere inside ConvexClientProvider.
export function UserSync() {
  const { isAuthenticated, isLoading } = useConvexAuth();
  const syncUser = useMutation(api.users.syncUser);

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      syncUser();
    }
  }, [isAuthenticated, isLoading, syncUser]);

  return null;
}
