export interface SampleCategory {
  slug: string;
  name: string;
  summary: string;
  openCount: number;
  skills: string[];
}

export interface SampleProject {
  id: string;
  title: string;
  category: string;
  clientLabel: string;
  budgetType: "fixed" | "hourly";
  budgetMinCents: number;
  budgetMaxCents: number;
  durationDays: number;
  milestoneCount: number;
  skills: string[];
  summary: string;
}

/**
 * Isolated sample marketplace showcase data for the Stage 2 landing page.
 * Kept separate from Neon production data access.
 */
export const SAMPLE_CATEGORIES: SampleCategory[] = [
  {
    slug: "full-stack-engineering",
    name: "Full-Stack Engineering",
    summary: "Type-safe web applications, API integrations, and production Next.js builds.",
    openCount: 18,
    skills: ["TypeScript", "Next.js", "PostgreSQL"],
  },
  {
    slug: "product-ui-design",
    name: "Product & UI Design",
    summary: "Design systems, multi-step user flows, and high-craft responsive interfaces.",
    openCount: 14,
    skills: ["Design Systems", "Figma", "Accessibility"],
  },
  {
    slug: "database-architecture",
    name: "Database & Performance",
    summary: "Schema design, query tuning, migrations, and transactional integrity audits.",
    openCount: 9,
    skills: ["PostgreSQL", "Drizzle ORM", "Indexing"],
  },
  {
    slug: "security-audits",
    name: "Security & Auth Reviews",
    summary: "Session hardening, authorization boundary reviews, and threat modeling.",
    openCount: 7,
    skills: ["OWASP", "OAuth 2.0", "RBAC"],
  },
  {
    slug: "mobile-development",
    name: "Mobile Experiences",
    summary: "Cross-platform client apps with offline resilience and smooth interactions.",
    openCount: 11,
    skills: ["React Native", "iOS", "Offline Sync"],
  },
  {
    slug: "data-ai-pipelines",
    name: "Data & AI Workflows",
    summary: "Structured extraction pipelines, evaluation harnesses, and analytics views.",
    openCount: 12,
    skills: ["Python", "SQL", "Evaluation"],
  },
  {
    slug: "brand-editorial",
    name: "Brand & Editorial Systems",
    summary: "Distinctive visual identities, typography hierarchies, and launch kits.",
    openCount: 8,
    skills: ["Art Direction", "Typography", "Brand Systems"],
  },
  {
    slug: "technical-writing",
    name: "Technical Documentation",
    summary: "API references, architecture runbooks, and developer onboarding guides.",
    openCount: 6,
    skills: ["OpenAPI", "Architecture Docs", "DX"],
  },
];

export const SAMPLE_PROJECTS: SampleProject[] = [
  {
    id: "sample-1",
    title: "B2B Analytics Dashboard & Role Permissions Overhaul",
    category: "Full-Stack Engineering",
    clientLabel: "Northstar Logistics",
    budgetType: "fixed",
    budgetMinCents: 380000,
    budgetMaxCents: 520000,
    durationDays: 28,
    milestoneCount: 4,
    skills: ["Next.js", "TypeScript", "PostgreSQL", "RBAC"],
    summary:
      "Refactor existing tenant reporting into server-rendered milestone deliverables with strict role checks and exportable CSV ledgers.",
  },
  {
    id: "sample-2",
    title: "Editorial Design System & Component Token Library",
    category: "Product & UI Design",
    clientLabel: "Kestrel Publishing",
    budgetType: "fixed",
    budgetMinCents: 240000,
    budgetMaxCents: 320000,
    durationDays: 21,
    milestoneCount: 3,
    skills: ["Design Systems", "Tailwind CSS", "WCAG AA"],
    summary:
      "Establish a cohesive typography scale, accessible form primitives, and documented component tokens for an editorial web publication.",
  },
  {
    id: "sample-3",
    title: "PostgreSQL Query Profiling & Transaction Hardening",
    category: "Database & Performance",
    clientLabel: "Veridian Health Ops",
    budgetType: "hourly",
    budgetMinCents: 8500,
    budgetMaxCents: 12000,
    durationDays: 14,
    milestoneCount: 2,
    skills: ["PostgreSQL", "EXPLAIN ANALYZE", "Indexing"],
    summary:
      "Eliminate lock contention on high-volume workflow transitions and document index coverage across reporting queries.",
  },
];
