import { ArrowLeft } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-paper text-near-black">
      <header className="border-b border-charcoal/12 bg-warm-white">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          <Link
          href="/"
          className="flex items-end gap-2.5 text-near-black transition-opacity hover:opacity-85"
        >
          <Image
            src="/logo.png"
            alt="TOMATO"
            width={64}
            height={64}
            priority
            className="h-12 w-12 rounded-md object-contain"
          />
          <span className="text-3xl font-bold tracking-tight">
            TOMATO
            <span className="text-tomato" aria-hidden="true">
              .
            </span>
          </span>
        </Link>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-charcoal hover:text-near-black"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to marketplace</span>
          </Link>
        </div>
      </header>

      <main className="flex flex-1 flex-col items-center justify-center px-4 py-12 sm:px-6">
        {children}
      </main>

      <footer className="border-t border-charcoal/10 bg-warm-white py-4 text-center text-xs text-muted">
        TOMATO — Powered by Supabase Auth
      </footer>
    </div>
  );
}
