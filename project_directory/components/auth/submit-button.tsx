"use client";

import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";

/** Full-width submit button that shows a spinner and blocks double submits while its form is pending. */
export function SubmitButton({ children, pendingLabel }: { children: ReactNode; pendingLabel: string }) {
  const { pending: isPending } = useFormStatus();
  return (
    <Button type="submit" className="w-full" isLoading={isPending}>
      {isPending ? pendingLabel : children}
    </Button>
  );
}
