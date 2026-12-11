import type { UserRole } from "@/server/auth";

export type NavIconName =
  | "dashboard"
  | "profile"
  | "account"
  | "publicProfile"
  | "marketplace";

export interface RoleNavItem {
  href: string;
  label: string;
  icon: NavIconName;
}

/**
 * Returns active navigation links for the given user role.
 * Additional stage routes are added here as each module ships.
 */
export function getRoleNavItems(
  role: UserRole,
  profileId: string
): RoleNavItem[] {
  if (role === "client") {
    return [
      { href: "/client/dashboard", label: "Dashboard", icon: "dashboard" },
      { href: "/settings/profile", label: "Profile Settings", icon: "profile" },
      { href: "/settings/account", label: "Account & Security", icon: "account" },
      { href: "/", label: "Marketplace Home", icon: "marketplace" },
    ];
  }

  return [
    { href: "/freelancer/dashboard", label: "Dashboard", icon: "dashboard" },
    {
      href: `/freelancers/${profileId}`,
      label: "Public Profile",
      icon: "publicProfile",
    },
    { href: "/settings/profile", label: "Profile Settings", icon: "profile" },
    { href: "/settings/account", label: "Account & Security", icon: "account" },
    { href: "/", label: "Marketplace Home", icon: "marketplace" },
  ];
}
