import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { signOutAction } from "@/server/actions/auth";

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-paper text-near-black">
      <header className="border-b border-charcoal/12 bg-warm-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-6">
            <Link href="/dashboard" className="flex items-center gap-2.5">
              <Image
                src="/logo.png"
                alt="TOMATO"
                width={28}
                height={28}
                className="h-7 w-7 rounded-md object-contain"
              />
              <span className="text-base font-bold tracking-tight">
                TOMATO<span className="text-tomato">.</span>
              </span>
            </Link>

            <nav aria-label="Workspace" className="hidden items-center gap-5 sm:flex">
              <Link
                href="/dashboard"
                className="text-sm font-medium text-charcoal hover:text-near-black"
              >
                Dashboard
              </Link>
              <Link
                href="/settings/profile"
                className="text-sm font-medium text-charcoal hover:text-near-black"
              >
                Profile
              </Link>
              <Link
                href="/settings/account"
                className="text-sm font-medium text-charcoal hover:text-near-black"
              >
                Account
              </Link>
            </nav>
          </div>

          <form action={signOutAction}>
            <Button type="submit" variant="outline" size="sm">
              Sign out
            </Button>
          </form>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        {children}
      </main>
    </div>
  );
}
