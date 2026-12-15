"use client";

import { LogOut } from "lucide-react";

import { Button } from "@/components/ui/button";

import { useSignOut } from "./use-sign-out";

export function SignOutButton() {
  const { signOut, pending } = useSignOut();
  return (
    <Button variant="secondary" loading={pending} onClick={signOut}>
      <LogOut aria-hidden="true" size={16} strokeWidth={1.5} />
      Sign out
    </Button>
  );
}
