import type { UserRole } from "@/server/auth";

export type NavIconName =
  | "dashboard"
  | "projects"
  | "activeProjects"
  | "newProject"
  | "proposals"
  | "bookmarks"
  | "payments"
  | "notifications"
  | "profile"
  | "account"
  | "publicProfile"
  | "marketplace";

export interface RoleNavItem {
  href: string;
  label: string;
  icon: NavIconName;
  openInNewTab?: boolean;
}

/**
 * Returns active navigation links for the given user role.
 */
export function getRoleNavItems(
  role: UserRole,
  profileId: string
): RoleNavItem[] {
  if (role === "client") {
    return [
      { href: "/client/dashboard", label: "Dashboard", icon: "dashboard" },
      { href: "/client/projects", label: "My Projects", icon: "projects" },
      {
        href: "/client/all-projects",
        label: "Browse Projects",
        icon: "marketplace",
      },
      {
        href: "/client/projects/new",
        label: "Post a Project",
        icon: "newProject",
      },
      {
        href: "/client/payments",
        label: "Simulated Payments",
        icon: "payments",
      },
      {
        href: "/notifications",
        label: "Notifications",
        icon: "notifications",
      },
      { href: "/settings/profile", label: "Profile Settings", icon: "profile" },
      { href: "/settings/account", label: "Account & Security", icon: "account" },
      // { href: "/", label: "Marketplace Home", icon: "marketplace" },
    ];
  }

  return [
    { href: "/freelancer/dashboard", label: "Dashboard", icon: "dashboard" },
    { href: "/freelancer/all-projects", label: "Browse Projects", icon: "projects" },
    {
      href: "/freelancer/proposals",
      label: "My Proposals",
      icon: "proposals",
    },
    {
      href: "/freelancer/projects",
      label: "Active Projects",
      icon: "activeProjects",
    },
    {
      href: "/freelancer/bookmarks",
      label: "Saved Projects",
      icon: "bookmarks",
    },
    {
      href: "/freelancer/payments",
      label: "Earnings",
      icon: "payments",
    },
    {
      href: "/notifications",
      label: "Notifications",
      icon: "notifications",
    },
    {
      href: `/freelancers/${profileId}`,
      label: "Public Profile",
      icon: "publicProfile",
      openInNewTab: true,
    },
    { href: "/settings/profile", label: "Profile Settings", icon: "profile" },
    { href: "/settings/account", label: "Account & Security", icon: "account" },
    // { href: "/", label: "Marketplace Home", icon: "marketplace" },
  ];
}
