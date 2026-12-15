"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/form-alert";

import { acceptInvite } from "../actions";

export function AcceptInvite({ token, roleLabel }: { token: string; roleLabel: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="flex flex-col gap-4">
      {error ? <FormAlert>{error}</FormAlert> : null}
      <Button
        size="lg"
        className="w-full"
        loading={pending}
        onClick={() =>
          startTransition(async () => {
            setError(null);
            const result = await acceptInvite({ token });
            if (!result.ok) {
              setError(result.error);
              return;
            }
            router.replace("/admin");
          })
        }
      >
        Join as {roleLabel.toLowerCase()}
      </Button>
    </div>
  );
}
