export interface SeedCategory {
  slug: string;
  name: string;
  description: string;
  sortOrder: number;
}

export interface SeedSkill {
  slug: string;
  name: string;
}

export const SEED_CATEGORIES: SeedCategory[] = [
  {
    slug: "full-stack-engineering",
    name: "Full-Stack Engineering",
    description:
      "End-to-end web applications, APIs, authentication, and database-backed platforms.",
    sortOrder: 1,
  },
  {
    slug: "product-ui-design",
    name: "Product & UI Design",
    description:
      "Design systems, user flows, wireframes, and accessible web/mobile interfaces.",
    sortOrder: 2,
  },
  {
    slug: "database-architecture",
    name: "Database & Performance",
    description:
      "Schema modeling, indexing, migrations, and query optimization.",
    sortOrder: 3,
  },
  {
    slug: "security-audits",
    name: "Security & Auth Reviews",
    description:
      "Authorization modeling, threat reviews, and secure session architectures.",
    sortOrder: 4,
  },
  {
    slug: "mobile-development",
    name: "Mobile Experiences",
    description:
      "Cross-platform iOS/Android applications and responsive mobile workflows.",
    sortOrder: 5,
  },
  {
    slug: "data-ai-pipelines",
    name: "Data & AI Workflows",
    description:
      "Data pipelines, analytics dashboards, and structured evaluation systems.",
    sortOrder: 6,
  },
  {
    slug: "brand-editorial",
    name: "Brand & Editorial Systems",
    description:
      "Visual identity systems, typography hierarchies, and product launch kits.",
    sortOrder: 7,
  },
  {
    slug: "technical-writing",
    name: "Technical Documentation",
    description:
      "Architecture specs, API documentation, and developer onboarding guides.",
    sortOrder: 8,
  },
];

export const SEED_SKILLS: SeedSkill[] = [
  { slug: "typescript", name: "TypeScript" },
  { slug: "nextjs", name: "Next.js" },
  { slug: "react", name: "React" },
  { slug: "postgresql", name: "PostgreSQL" },
  { slug: "drizzle-orm", name: "Drizzle ORM" },
  { slug: "tailwindcss", name: "Tailwind CSS" },
  { slug: "nodejs", name: "Node.js" },
  { slug: "python", name: "Python" },
  { slug: "design-systems", name: "Design Systems" },
  { slug: "figma", name: "Figma" },
  { slug: "accessibility", name: "Accessibility (WCAG)" },
  { slug: "oauth-security", name: "Auth & RBAC" },
  { slug: "playwright", name: "Playwright Testing" },
  { slug: "react-native", name: "React Native" },
  { slug: "sql-tuning", name: "SQL Optimization" },
  { slug: "technical-writing", name: "Technical Writing" },
  { slug: "openapi", name: "OpenAPI" },
  { slug: "brand-identity", name: "Brand Identity" },
  { slug: "data-modeling", name: "Data Modeling" },
  { slug: "devops", name: "CI/CD & DevOps" },
];
