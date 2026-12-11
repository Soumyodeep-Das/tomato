"use client";

import { Check, Search } from "lucide-react";
import { useId, useState } from "react";
import { cn } from "@/lib/cn";

export interface SkillOption {
  id: string;
  slug: string;
  name: string;
}

export interface SkillSelectorFieldProps {
  skills: SkillOption[];
  selectedIds: string[];
  onChange: (nextIds: string[]) => void;
  error?: string;
  maxSkills?: number;
}

export function SkillSelectorField({
  skills,
  selectedIds,
  onChange,
  error,
  maxSkills = 15,
}: SkillSelectorFieldProps) {
  const [query, setQuery] = useState("");
  const searchId = useId();
  const groupId = useId();

  const normalizedQuery = query.trim().toLowerCase();
  const filteredSkills = normalizedQuery
    ? skills.filter((s) => s.name.toLowerCase().includes(normalizedQuery))
    : skills;

  function toggleSkill(skillId: string) {
    if (selectedIds.includes(skillId)) {
      onChange(selectedIds.filter((id) => id !== skillId));
      return;
    }
    if (selectedIds.length >= maxSkills) {
      return;
    }
    onChange([...selectedIds, skillId]);
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <span id={groupId} className="text-sm font-medium text-near-black">
          Skills{" "}
          <span className="text-tomato-ink" aria-hidden="true">
            *
          </span>
        </span>
        <span className="font-mono text-xs text-muted">
          {selectedIds.length}/{maxSkills} selected
        </span>
      </div>

      <div className="relative">
        <label htmlFor={searchId} className="sr-only">
          Filter skills
        </label>
        <Search
          className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted"
          aria-hidden="true"
        />
        <input
          id={searchId}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filter skills (e.g. TypeScript, Figma, PostgreSQL)..."
          className="min-h-10 w-full rounded-lg border border-charcoal/20 bg-warm-white py-2 pr-3.5 pl-9 text-sm text-near-black placeholder:text-muted/70"
        />
      </div>

      <div
        role="group"
        aria-labelledby={groupId}
        className="flex max-h-52 flex-wrap gap-2 overflow-y-auto rounded-lg border border-charcoal/15 bg-paper p-3"
      >
        {filteredSkills.length === 0 ? (
          <p className="py-2 text-xs text-muted">
            No skills match &ldquo;{query}&rdquo;.
          </p>
        ) : (
          filteredSkills.map((skill) => {
            const selected = selectedIds.includes(skill.id);
            return (
              <button
                key={skill.id}
                type="button"
                aria-pressed={selected}
                onClick={() => toggleSkill(skill.id)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                  selected
                    ? "border-near-black bg-near-black text-warm-white"
                    : "border-charcoal/20 bg-warm-white text-charcoal hover:border-charcoal/45"
                )}
              >
                {selected ? (
                  <Check className="h-3.5 w-3.5 text-tomato" aria-hidden="true" />
                ) : null}
                <span>{skill.name}</span>
              </button>
            );
          })
        )}
      </div>

      {error ? (
        <p role="alert" className="text-xs font-medium text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
