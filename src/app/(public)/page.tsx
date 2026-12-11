import {
  ArrowRight,
  CheckCircle2,
  Clock,
  FileText,
  Layers,
  Lock,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { WorkflowShowcase } from "@/components/domain/landing/WorkflowShowcase";
import { Badge } from "@/components/ui/Badge";
import { buttonVariants } from "@/components/ui/Button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import { SimulatedBadge } from "@/components/ui/SimulatedBadge";
import { formatBudgetRange, formatCents } from "@/lib/format";
import { SAMPLE_CATEGORIES, SAMPLE_PROJECTS } from "@/lib/sample-data";

export default function LandingPage() {
  return (
    <>
      {/* Hero Section */}
      <section className="border-b border-charcoal/12 bg-warm-white">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-12 lg:px-8 lg:py-24">
          <div className="lg:col-span-7">
            <Badge variant="tomato" className="mb-5">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              <span>Milestone-Driven Freelance Marketplace</span>
            </Badge>

            <h1 className="text-4xl font-bold tracking-tight text-near-black sm:text-5xl lg:text-[3.35rem] lg:leading-[1.08]">
              Scope clear work.{" "}
              <span className="underline decoration-tomato decoration-4 underline-offset-8">
                Ship verified
              </span>{" "}
              milestones.
            </h1>

            <p className="mt-6 max-w-2xl text-lg leading-relaxed text-charcoal">
              TOMATO connects clients with vetted independent specialists through
              atomic proposal acceptance, dependency-enforced milestones,
              versioned deliverable reviews, and transparent simulated payout
              records.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <a
                href="#workflow"
                className={buttonVariants({ variant: "primary", size: "lg" })}
              >
                <span>Explore Milestone Flow</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
              <a
                href="#featured-projects"
                className={buttonVariants({ variant: "outline", size: "lg" })}
              >
                Browse Sample Projects
              </a>
            </div>

            <dl className="mt-10 grid grid-cols-3 gap-6 border-t border-charcoal/12 pt-8">
              <div>
                <dt className="text-xs font-medium tracking-wide text-muted uppercase">
                  Proposal Rule
                </dt>
                <dd className="mt-1 font-mono text-lg font-semibold text-near-black">
                  1 Winner / Project
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium tracking-wide text-muted uppercase">
                  Deliverables
                </dt>
                <dd className="mt-1 font-mono text-lg font-semibold text-near-black">
                  v1 → vN History
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium tracking-wide text-muted uppercase">
                  Ledger Mode
                </dt>
                <dd className="mt-1 font-mono text-lg font-semibold text-near-black">
                  Simulated Only
                </dd>
              </div>
            </dl>
          </div>

          {/* Live Milestone Pipeline Preview Card */}
          <div className="lg:col-span-5">
            <Card className="border-charcoal/20 bg-paper p-1.5 shadow-sm">
              <div className="rounded-lg border border-charcoal/12 bg-warm-white p-5 sm:p-6">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="font-mono text-xs font-medium text-tomato-ink uppercase">
                      Active Workspace Preview
                    </span>
                    <h2 className="mt-1 text-lg font-semibold tracking-tight text-near-black">
                      Fintech Design System & Audit
                    </h2>
                  </div>
                  <Badge variant="dark" className="font-mono">
                    {formatCents(480000)}
                  </Badge>
                </div>

                <div className="mt-5 space-y-3">
                  <div className="rounded-lg border border-success/25 bg-success-tint p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2 text-sm font-semibold text-near-black">
                        <CheckCircle2
                          className="h-4 w-4 text-success"
                          aria-hidden="true"
                        />
                        M1 · Token & Contrast Audit
                      </span>
                      <span className="font-mono text-xs font-semibold text-success">
                        {formatCents(140000)}
                      </span>
                    </div>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <span className="text-xs text-charcoal">
                        Approved · v1 deliverable accepted
                      </span>
                      <SimulatedBadge label="SIM-0412" />
                    </div>
                  </div>

                  <div className="rounded-lg border border-warning/30 bg-warning-tint p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2 text-sm font-semibold text-near-black">
                        <Clock
                          className="h-4 w-4 text-warning"
                          aria-hidden="true"
                        />
                        M2 · Core Component Primitives
                      </span>
                      <span className="font-mono text-xs font-semibold text-near-black">
                        {formatCents(200000)}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs text-charcoal">
                      Submitted (v2) · Awaiting client review decision
                    </p>
                  </div>

                  <div className="rounded-lg border border-charcoal/15 bg-paper p-3.5 opacity-85">
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2 text-sm font-medium text-charcoal">
                        <Lock className="h-4 w-4" aria-hidden="true" />
                        M3 · Documentation & Handoff
                      </span>
                      <span className="font-mono text-xs font-medium text-charcoal">
                        {formatCents(140000)}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs text-muted">
                      Locked until M2 reaches approved status
                    </p>
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-charcoal/10 pt-4 text-xs text-muted">
                  <span>Progress: 1 of 3 milestones approved</span>
                  <span className="font-mono font-semibold text-near-black">
                    33%
                  </span>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </section>

      {/* Architectural Trust Strip */}
      <section className="border-b border-charcoal/12 bg-paper">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-3 lg:px-8">
          <div className="flex gap-4">
            <span className="font-mono text-sm font-bold text-tomato-ink">
              01
            </span>
            <div>
              <h2 className="text-base font-semibold text-near-black">
                Atomic Proposal Selection
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-charcoal">
                Accepting a winning proposal atomically assigns the freelancer,
                rejects competing bids, and creates agreed milestones.
              </p>
            </div>
          </div>

          <div className="flex gap-4">
            <span className="font-mono text-sm font-bold text-tomato-ink">
              02
            </span>
            <div>
              <h2 className="text-base font-semibold text-near-black">
                Enforced Dependencies
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-charcoal">
                Dependent milestones remain locked on the server until required
                predecessors are explicitly approved by the project owner.
              </p>
            </div>
          </div>

          <div className="flex gap-4">
            <span className="font-mono text-sm font-bold text-tomato-ink">
              03
            </span>
            <div>
              <h2 className="text-base font-semibold text-near-black">
                Full Revision Audit Trail
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-charcoal">
                Rejections preserve prior deliverable files and reviewer feedback
                while letting freelancers submit clean v2+ revisions.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Curated Categories */}
      <section id="categories" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="font-mono text-xs font-semibold tracking-wider text-tomato-ink uppercase">
              Marketplace Taxonomy
            </span>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-near-black">
              Browse specialized project categories
            </h2>
          </div>
          <p className="max-w-md text-sm text-muted">
            Sample categories previewing the marketplace structure wired to
            Neon PostgreSQL in Stages 5 & 10.
          </p>
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {SAMPLE_CATEGORIES.map((category) => (
            <Card
              key={category.slug}
              className="flex flex-col justify-between transition-colors hover:border-charcoal/35"
            >
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between gap-2">
                  <Layers
                    className="h-4 w-4 text-tomato-ink"
                    aria-hidden="true"
                  />
                  <span className="font-mono text-xs text-muted">
                    {category.openCount} open
                  </span>
                </div>
                <CardTitle className="mt-2 text-base">{category.name}</CardTitle>
                <CardDescription className="text-xs leading-relaxed">
                  {category.summary}
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="flex flex-wrap gap-1.5">
                  {category.skills.map((skill) => (
                    <Badge key={skill} variant="neutral">
                      {skill}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Featured Sample Projects */}
      <section
        id="featured-projects"
        className="border-y border-charcoal/12 bg-paper"
      >
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <span className="font-mono text-xs font-semibold tracking-wider text-tomato-ink uppercase">
                Realistic Sample Briefs
              </span>
              <h2 className="mt-2 text-3xl font-bold tracking-tight text-near-black">
                Projects structured for milestone delivery
              </h2>
            </div>
            <Badge variant="neutral" className="w-fit font-mono">
              Static Stage 2 Showcase
            </Badge>
          </div>

          <div className="mt-10 grid gap-6 lg:grid-cols-3">
            {SAMPLE_PROJECTS.map((project) => (
              <Card key={project.id} className="flex flex-col justify-between">
                <CardHeader>
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="tomato">{project.category}</Badge>
                    <span className="font-mono text-xs text-muted">
                      {project.milestoneCount} milestones
                    </span>
                  </div>
                  <CardTitle className="mt-2 leading-snug">
                    {project.title}
                  </CardTitle>
                  <p className="text-xs font-medium text-muted">
                    Posted by {project.clientLabel}
                  </p>
                </CardHeader>

                <CardContent className="space-y-4">
                  <p className="text-sm leading-relaxed text-charcoal">
                    {project.summary}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {project.skills.map((skill) => (
                      <Badge key={skill} variant="neutral">
                        {skill}
                      </Badge>
                    ))}
                  </div>
                </CardContent>

                <CardFooter className="bg-paper/40">
                  <div>
                    <span className="block text-[11px] font-medium text-muted uppercase">
                      {project.budgetType === "fixed"
                        ? "Fixed Budget"
                        : "Hourly Rate"}
                    </span>
                    <span className="font-mono text-sm font-semibold text-near-black">
                      {formatBudgetRange(
                        project.budgetMinCents,
                        project.budgetMaxCents,
                        project.budgetType
                      )}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="block text-[11px] font-medium text-muted uppercase">
                      Target
                    </span>
                    <span className="font-mono text-sm text-charcoal">
                      {project.durationDays} days
                    </span>
                  </div>
                </CardFooter>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Interactive Milestone Workflow Section */}
      <section id="workflow" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <div className="max-w-2xl">
          <span className="font-mono text-xs font-semibold tracking-wider text-tomato-ink uppercase">
            End-to-End State Machine
          </span>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-near-black">
            How TOMATO enforces every delivery stage
          </h2>
          <p className="mt-3 text-base text-charcoal">
            Select any stage below to inspect the server-side invariants,
            transaction boundaries, and state transitions powering TOMATO.
          </p>
        </div>

        <div className="mt-10">
          <WorkflowShowcase />
        </div>
      </section>

      {/* Dual Role Split Section */}
      <section id="roles" className="border-t border-charcoal/12 bg-paper">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <div className="max-w-2xl">
            <span className="font-mono text-xs font-semibold tracking-wider text-tomato-ink uppercase">
              Role-Separated Experiences
            </span>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-near-black">
              Built cleanly for both sides of the contract
            </h2>
          </div>

          <div className="mt-10 grid gap-6 lg:grid-cols-2">
            {/* Client Card */}
            <div className="flex flex-col justify-between rounded-2xl border border-near-black bg-near-black p-8 text-warm-white">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="tomato" className="bg-tomato text-near-black border-tomato font-semibold">
                    Client Workspace
                  </Badge>
                  <ShieldCheck className="h-5 w-5 text-tomato" aria-hidden="true" />
                </div>
                <h3 className="mt-5 text-2xl font-bold tracking-tight">
                  Hire with clarity and verify every milestone
                </h3>
                <ul className="mt-6 space-y-3 text-sm text-warm-white/85">
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-tomato" aria-hidden="true" />
                    <span>Publish projects with structured budgets, deadlines, and skills.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-tomato" aria-hidden="true" />
                    <span>Compare freelancer proposals and proposed milestone plans side-by-side.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-tomato" aria-hidden="true" />
                    <span>Approve or reject submitted deliverables with written review feedback.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-tomato" aria-hidden="true" />
                    <span>Track simulated payment releases and leave verified project ratings.</span>
                  </li>
                </ul>
              </div>
              <div className="mt-8 border-t border-warm-white/15 pt-5">
                <Link
                  href="/register"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-tomato hover:underline"
                >
                  <span>Create a client account</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>

            {/* Freelancer Card */}
            <div className="flex flex-col justify-between rounded-2xl border border-charcoal/20 bg-warm-white p-8 text-near-black">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="dark">Freelancer Workspace</Badge>
                  <FileText className="h-5 w-5 text-tomato-ink" aria-hidden="true" />
                </div>
                <h3 className="mt-5 text-2xl font-bold tracking-tight">
                  Win scoped work and ship with full context
                </h3>
                <ul className="mt-6 space-y-3 text-sm text-charcoal">
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-tomato-ink" aria-hidden="true" />
                    <span>Showcase skills, experience tier, availability, and portfolio links.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-tomato-ink" aria-hidden="true" />
                    <span>Search, filter, bookmark projects, and submit structured proposals.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-tomato-ink" aria-hidden="true" />
                    <span>Upload private deliverable files and external links per milestone.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-tomato-ink" aria-hidden="true" />
                    <span>Address rejection notes via versioned resubmissions and track simulated earnings.</span>
                  </li>
                </ul>
              </div>
              <div className="mt-8 border-t border-charcoal/12 pt-5">
                <Link
                  href="/register"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-tomato-ink hover:underline"
                >
                  <span>Create a freelancer account</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
