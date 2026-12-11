"use client";

import { RotateCcw, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";

export interface FilterCategoryOption {
  slug: string;
  name: string;
}

export interface FilterSkillOption {
  slug: string;
  name: string;
}

export function ProjectFilters({
  basePath = "/freelancer/all-projects",
  categories,
  skills,
  initialValues,
}: {
  basePath?: string;
  categories: FilterCategoryOption[];
  skills: FilterSkillOption[];
  initialValues: {
    q: string;
    category: string;
    skill: string;
    budgetType: string;
    minBudget: string;
    maxBudget: string;
    status: string;
    sort: string;
  };
}) {
  const router = useRouter();
  const [q, setQ] = useState(initialValues.q);
  const [category, setCategory] = useState(initialValues.category);
  const [skill, setSkill] = useState(initialValues.skill);
  const [budgetType, setBudgetType] = useState(initialValues.budgetType);
  const [minBudget, setMinBudget] = useState(initialValues.minBudget);
  const [maxBudget, setMaxBudget] = useState(initialValues.maxBudget);
  const [status, setStatus] = useState(initialValues.status);
  const [sort, setSort] = useState(initialValues.sort);

  function applyFilters(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (category) params.set("category", category);
    if (skill) params.set("skill", skill);
    if (budgetType && budgetType !== "all") params.set("budgetType", budgetType);
    if (minBudget.trim()) params.set("minBudget", minBudget.trim());
    if (maxBudget.trim()) params.set("maxBudget", maxBudget.trim());
    if (status && status !== "open") params.set("status", status);
    if (sort && sort !== "newest") params.set("sort", sort);

    const qs = params.toString();
    router.push(qs ? `${basePath}?${qs}` : basePath);
  }

  function resetFilters() {
    setQ("");
    setCategory("");
    setSkill("");
    setBudgetType("all");
    setMinBudget("");
    setMaxBudget("");
    setStatus("open");
    setSort("newest");
    router.push(basePath);
  }

  return (
    <search>
      <form
        onSubmit={applyFilters}
        className="space-y-4 rounded-xl border border-charcoal/15 bg-warm-white p-5"
      >
        <div className="grid gap-4 md:grid-cols-12">
          <div className="md:col-span-5">
            <Input
              label="Search projects"
              name="q"
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Keywords (e.g. Next.js, audit, design system)..."
            />
          </div>

          <div className="md:col-span-3">
            <Select
              label="Category"
              name="category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              options={[
                { label: "All categories", value: "" },
                ...categories.map((c) => ({ label: c.name, value: c.slug })),
              ]}
            />
          </div>

          <div className="md:col-span-2">
            <Select
              label="Required skill"
              name="skill"
              value={skill}
              onChange={(e) => setSkill(e.target.value)}
              options={[
                { label: "Any skill", value: "" },
                ...skills.map((s) => ({ label: s.name, value: s.slug })),
              ]}
            />
          </div>

          <div className="md:col-span-2">
            <Select
              label="Sort by"
              name="sort"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              options={[
                { label: "Newest first", value: "newest" },
                { label: "Highest budget", value: "budget_desc" },
                { label: "Lowest budget", value: "budget_asc" },
                { label: "Soonest deadline", value: "deadline_asc" },
              ]}
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-12 md:items-end">
          <div className="md:col-span-3">
            <Select
              label="Budget type"
              name="budgetType"
              value={budgetType}
              onChange={(e) => setBudgetType(e.target.value)}
              options={[
                { label: "All types", value: "all" },
                { label: "Fixed price", value: "fixed" },
                { label: "Hourly rate", value: "hourly" },
              ]}
            />
          </div>

          <div className="md:col-span-2">
            <Input
              label="Min budget ($)"
              name="minBudget"
              type="number"
              min="1"
              value={minBudget}
              onChange={(e) => setMinBudget(e.target.value)}
              placeholder="500"
            />
          </div>

          <div className="md:col-span-2">
            <Input
              label="Max budget ($)"
              name="maxBudget"
              type="number"
              min="1"
              value={maxBudget}
              onChange={(e) => setMaxBudget(e.target.value)}
              placeholder="10000"
            />
          </div>

          <div className="md:col-span-2">
            <Select
              label="Status"
              name="status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              options={[
                { label: "Open only", value: "open" },
                { label: "In progress", value: "in_progress" },
                { label: "Completed", value: "completed" },
                { label: "All public", value: "all" },
              ]}
            />
          </div>

          <div className="flex items-center gap-2 md:col-span-3 md:justify-end">
            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={resetFilters}
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Reset</span>
            </Button>
            <Button type="submit" variant="primary" size="md">
              <Search className="h-4 w-4 text-paper" aria-hidden="true" />
              <span className="text-paper">Apply</span>
            </Button>
          </div>
        </div>
      </form>
    </search>
  );
}
