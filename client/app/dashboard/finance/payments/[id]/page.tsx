"use client";

import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { useScopeStore } from "@/stores/scope-store";

export default function LegacyPaymentDetailRedirect() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const scope = useScopeStore((state) => state.scope);

  useEffect(() => {
    if (scope.type === "farm") {
      router.replace(`/dashboard/farms/${scope.farmId}/finance/payments/${id}`);
    } else {
      router.replace("/dashboard/farms");
    }
  }, [id, router, scope]);

  return null;
}
