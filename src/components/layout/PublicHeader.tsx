"use client";

import { Menu, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { buttonVariants } from "@/components/ui/Button";

const NAV_LINKS = [
  // { href: "/projects", label: "Browse Projects", isRoute: true },
  { href: "#categories", label: "Categories", isRoute: false },
  { href: "#workflow", label: "Milestone Flow", isRoute: false },
  { href: "#roles", label: "Clients & Freelancers", isRoute: false },
];

export function PublicHeader() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-charcoal/12 bg-warm-white/95 backdrop-blur-xs">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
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

        <nav
          aria-label="Primary"
          className="hidden items-center gap-7 md:flex"
        >
          {NAV_LINKS.map((item) =>
            item.isRoute ? (
              <Link
                key={item.href}
                href={item.href}
                className="text-md font-medium text-charcoal transition-colors hover:text-tomato"
              >
                {item.label}
              </Link>
            ) : (
              <a
                key={item.href}
                href={item.href}
                className="text-md font-medium text-charcoal transition-colors hover:text-tomato"
              >
                {item.label}
              </a>
            )
          )}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          <Link
            href="/login"
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            Sign In
          </Link>
          <Link
            href="/register"
            className={buttonVariants({ variant: "primary", size: "sm" })}
          >
            <span className="text-warm-white">Get Started</span>
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-expanded={menuOpen}
          aria-controls="mobile-primary-nav"
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-charcoal/15 text-near-black hover:bg-paper md:hidden cursor-pointer"
        >
          {menuOpen ? (
            <X className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Menu className="h-5 w-5" aria-hidden="true" />
          )}
        </button>
      </div>

      {menuOpen ? (
        <div
          id="mobile-primary-nav"
          className="border-t border-charcoal/12 bg-warm-white px-4 py-4 md:hidden"
        >
          <nav aria-label="Mobile" className="flex flex-col gap-3">
            {NAV_LINKS.map((item) =>
              item.isRoute ? (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className="rounded-md px-2 py-2 text-sm font-medium text-charcoal hover:bg-paper hover:text-near-black"
                >
                  {item.label}
                </Link>
              ) : (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className="rounded-md px-2 py-2 text-sm font-medium text-charcoal hover:bg-paper hover:text-near-black"
                >
                  {item.label}
                </a>
              )
            )}
            <div className="mt-2 flex flex-col gap-2 border-t border-charcoal/10 pt-3">
              <Link
                href="/login"
                onClick={() => setMenuOpen(false)}
                className={buttonVariants({ variant: "outline", size: "md" })}
              >
                Sign In
              </Link>
              <Link
                href="/register"
                onClick={() => setMenuOpen(false)}
                className={buttonVariants({ variant: "primary", size: "md" })}
              >
                Get Started
              </Link>
            </div>
          </nav>
        </div>
      ) : null}
    </header>
  );
}
