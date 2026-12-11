"use client";

import {
  Bell,
  Bookmark,
  Briefcase,
  FolderKanban,
  FolderPlus,
  Globe,
  LayoutDashboard,
  LogOut,
  ReceiptText,
  Send,
  Shield,
  UserCheck,
  UserCog,
  X,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import type { NavIconName, RoleNavItem } from "@/lib/navigation";
import { signOutAction } from "@/server/actions/auth";
import type { UserRole } from "@/server/auth";

const ICONS: Record<NavIconName, typeof LayoutDashboard> = {
  dashboard: LayoutDashboard,
  projects: FolderKanban,
  activeProjects: Briefcase,
  newProject: FolderPlus,
  proposals: Send,
  bookmarks: Bookmark,
  payments: ReceiptText,
  notifications: Bell,
  profile: UserCog,
  account: Shield,
  publicProfile: UserCheck,
  marketplace: Globe,
};

export interface RoleSidebarProps {
  role: UserRole;
  navItems: RoleNavItem[];
  completionPercentage: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

function SidebarContent({
  role,
  navItems,
  completionPercentage,
  onNavigate,
}: Omit<RoleSidebarProps, "mobileOpen" | "onCloseMobile"> & {
  onNavigate?: () => void;
}) {
  const pathname = usePathname();

  return (
    <div className="flex h-full flex-col justify-between bg-warm-white">
      <div>
        <div className="flex h-16 items-center justify-between border-b border-charcoal/12 px-5">
          <Link
            href="/dashboard"
            onClick={onNavigate}
            className="flex items-end gap-2.5 text-near-black"
          >
            <Image
              src="/logo.png"
              alt="TOMATO"
              width={28}
              height={28}
              className="h-7 w-7 rounded-md object-contain"
            />
            <span className="text-xl font-bold tracking-tight">
              TOMATO<span className="text-tomato">.</span>
            </span>
          </Link>
          <Badge variant="dark" className="font-mono text-[10px] uppercase">
            {role}
          </Badge>
        </div>

        <nav aria-label="Workspace" className="space-y-1 px-3 py-4">
          {navItems.map((item) => {
            const Icon = ICONS[item.icon];
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname === item.href ||
                  pathname.startsWith(`${item.href}/`);

            return (
              <Link
                key={item.href}
                href={item.href}
                target={item.openInNewTab ? "_blank" : undefined}
                rel={item.openInNewTab ? "noopener noreferrer" : undefined}
                onClick={onNavigate}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-near-black text-warm-white"
                    : "text-charcoal hover:bg-paper hover:text-near-black"
                )}
              >
                <Icon
                  className={cn(
                    "h-4 w-4 shrink-0",
                    isActive ? "text-tomato" : "text-muted"
                  )}
                  aria-hidden="true"
                />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="space-y-4 border-t border-charcoal/12 p-4">
        {completionPercentage < 100 ? (
          <Link
            href="/settings/profile"
            onClick={onNavigate}
            className="block rounded-lg border border-charcoal/15 bg-paper p-3 transition-colors hover:border-charcoal/30"
          >
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-near-black">
                Profile completion
              </span>
              <span className="font-mono font-bold text-tomato-ink">
                {completionPercentage}%
              </span>
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-stone">
              <div
                className="h-full bg-tomato"
                style={{ width: `${completionPercentage}%` }}
              />
            </div>
          </Link>
        ) : null}

        <form action={signOutAction}>
          <Button
            type="submit"
            variant="outline"
            size="sm"
            className="w-full justify-start"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>Sign out</span>
          </Button>
        </form>
      </div>
    </div>
  );
}

export function RoleSidebar({
  role,
  navItems,
  completionPercentage,
  mobileOpen,
  onCloseMobile,
}: RoleSidebarProps) {
  return (
    <>
      {/* Desktop fixed sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-charcoal/12 lg:block">
        <div className="sticky top-0 h-screen">
          <SidebarContent
            role={role}
            navItems={navItems}
            completionPercentage={completionPercentage}
          />
        </div>
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen ? (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Workspace navigation"
        >
          <div
            className="fixed inset-0 bg-near-black/50"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 flex w-72 max-w-[85vw] flex-col border-r border-charcoal/15 bg-warm-white shadow-2xl">
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation menu"
              className="absolute top-3.5 right-3 inline-flex h-9 w-9 items-center justify-center rounded-lg text-charcoal hover:bg-paper cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
            <SidebarContent
              role={role}
              navItems={navItems}
              completionPercentage={completionPercentage}
              onNavigate={onCloseMobile}
            />
          </div>
        </div>
      ) : null}
    </>
  );
}
