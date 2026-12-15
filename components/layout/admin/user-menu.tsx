"use client";

import { LogOut, Palette, User } from "lucide-react";
import Link from "next/link";

import { useSignOut } from "@/components/auth/use-sign-out";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Spinner } from "@/components/ui/spinner";
import type { Role } from "@/lib/auth/permissions";

const roleLabels: Record<Role, string> = { ADMIN: "Admin", STAFF: "Staff", CUSTOMER: "Customer" };

function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? (parts.at(-1)?.[0] ?? "") : "")).toUpperCase();
}

export function UserMenu({ name, email, role }: { name: string; email: string; role: Role }) {
  const { signOut, pending } = useSignOut();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="inline-flex size-touch press items-center justify-center rounded-full focus-visible:focus-ring">
        <span
          aria-hidden="true"
          className="inline-flex size-8 items-center justify-center rounded-full bg-ink text-xs font-medium text-surface"
        >
          {initials(name)}
        </span>
        <span className="sr-only">Account menu for {name}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-[240px]">
        <DropdownMenuLabel className="flex flex-col gap-1 px-3 py-2">
          <span className="truncate text-sm font-medium text-ink">{name}</span>
          <span className="truncate text-xs font-normal text-ink-muted">{email}</span>
          <span className="text-xs font-normal text-ink-muted">{roleLabels[role]}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/account">
            <User aria-hidden="true" size={16} strokeWidth={1.5} />
            Your account
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/styleguide">
            <Palette aria-hidden="true" size={16} strokeWidth={1.5} />
            Styleguide
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          disabled={pending}
          onSelect={(event) => {
            // Keep the menu open so the spinner is visible while signing out.
            event.preventDefault();
            void signOut();
          }}
        >
          {pending ? <Spinner /> : <LogOut aria-hidden="true" size={16} strokeWidth={1.5} />}
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
