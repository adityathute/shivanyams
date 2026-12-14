"use client";

import { useLayoutEffect, useTransition } from "react";
import { useRouter } from "next/navigation";
import { beginPortalProgress } from "./portal-progress";

export function usePortalSearchNavigation() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  useLayoutEffect(() => {
    if (!isPending) return;

    return beginPortalProgress("*");
  }, [isPending]);

  const navigateSearch = (value: string) => {
    const query = value.trim();

    if (!query) return;

    startTransition(() => {
      router.push(`/search?q=${encodeURIComponent(query)}`);
    });
  };

  return { navigateSearch, isPending };
}