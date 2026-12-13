"use client";

import { useEffect } from "react";
import { SpascleMascot } from "@/components/gamification/mascot/spascle-mascot";
import { Button } from "@/components/ui/button";

/** Journey error boundary: friendly message and retry, no internal details. */
export default function JourneyError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main id="main-content" className="mx-auto flex max-w-md flex-col items-center gap-4 px-4 py-16 text-center">
      <SpascleMascot size={120} />
      <h1 className="text-h2 text-foreground">This experiment didn&apos;t go to plan</h1>
      <p className="text-body text-foreground-secondary">We couldn&apos;t load your journey. Please try again.</p>
      <Button onClick={() => retry()}>Try again</Button>
    </main>
  );
}
