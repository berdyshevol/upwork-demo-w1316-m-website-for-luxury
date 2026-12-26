"use client";
import Link from "next/link";
import { useState, useTransition } from "react";
import { addToStack } from "@/app/actions";
import { Button } from "@/components/ui/button";

export function AddToStackButton({ slug, name }: { slug: string; name: string }) {
  const [pending, start] = useTransition();
  const [added, setAdded] = useState(false);
  return (
    <div>
      <Button
        size="lg"
        className="w-full sm:w-auto"
        disabled={pending}
        onClick={() =>
          start(async () => {
            await addToStack(slug);
            setAdded(true);
          })
        }
      >
        {pending ? "Adding…" : "Add to stack"}
      </Button>
      <p className="mt-4 min-h-6 text-sm text-taupe" aria-live="polite">
        {added && (
          <>
            Added to your stack — {name} is waiting.{" "}
            <Link href="/stack" className="text-espresso underline underline-offset-4">View your stack</Link>
          </>
        )}
      </p>
    </div>
  );
}
