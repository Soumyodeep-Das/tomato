"use client";

import { Briefcase, Code2, Lock, ArrowRight } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { AvatarUploadField } from "@/components/domain/profile/AvatarUploadField";
import {
  SkillSelectorField,
  type SkillOption,
} from "@/components/domain/profile/SkillSelectorField";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { cn } from "@/lib/cn";
import { completeOnboardingAction } from "@/server/actions/onboarding";

export function OnboardingWizard({
  email,
  skills,
}: {
  email: string;
  skills: SkillOption[];
}) {
  const [role, setRole] = useState<"client" | "freelancer">("freelancer");
  const [fullName, setFullName] = useState("");
  const [avatarPath, setAvatarPath] = useState<string | null>(null);

  // Freelancer fields
  const [headline, setHeadline] = useState("");
  const [bio, setBio] = useState("");
  const [experienceLevel, setExperienceLevel] = useState<
    "entry" | "intermediate" | "expert"
  >("intermediate");
  const [selectedSkillIds, setSelectedSkillIds] = useState<string[]>([]);
  const [hourlyRateDollars, setHourlyRateDollars] = useState("");
  const [projectRateDollars, setProjectRateDollars] = useState("");
  const [portfolioUrl, setPortfolioUrl] = useState("");

  // Client fields
  const [companyName, setCompanyName] = useState("");
  const [description, setDescription] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [formError, setFormError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFieldErrors({});
    setFormError(null);

    try {
      const payload =
        role === "freelancer"
          ? {
              role: "freelancer" as const,
              fullName,
              avatarPath,
              headline,
              bio,
              experienceLevel,
              skillIds: selectedSkillIds,
              hourlyRateCents: hourlyRateDollars,
              projectRateCents: projectRateDollars,
              portfolioUrl,
              availabilityStatus: "available" as const,
            }
          : {
              role: "client" as const,
              fullName,
              avatarPath,
              companyName,
              description,
              websiteUrl,
            };

      // Server action validates strictly with Zod & redirects on success
      const result = await completeOnboardingAction(
        payload as unknown as Parameters<typeof completeOnboardingAction>[0]
      );

      if (result && !result.success) {
        setFormError(result.error.message);
        if (result.error.fieldErrors) {
          setFieldErrors(result.error.fieldErrors);
        }
        toast.error(result.error.message);
      }
    } catch (err) {
      // Next.js redirect() throws internally; let framework handle navigation
      if (err instanceof Error && err.message.includes("NEXT_REDIRECT")) {
        throw err;
      }
      setFormError("Unable to complete onboarding. Please try again.");
      toast.error("Unable to complete onboarding.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      <Card className="border-charcoal/20">
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Badge variant="tomato">Step 1 · Select Account Role</Badge>
            <span className="font-mono text-xs text-muted">{email}</span>
          </div>
          <CardTitle className="mt-2 text-xl">
            How will you use TOMATO?
          </CardTitle>
          <CardDescription>
            Choose carefully — your role determines your workspace and{" "}
            <strong className="font-semibold text-near-black">
              cannot be changed after onboarding
            </strong>
            .
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => {
                setRole("client");
                setFieldErrors({});
              }}
              aria-pressed={role === "client"}
              className={cn(
                "flex flex-col items-start rounded-xl border p-5 text-left transition-colors cursor-pointer",
                role === "client"
                  ? "border-near-black bg-near-black text-warm-white"
                  : "border-charcoal/20 bg-warm-white text-near-black hover:bg-paper"
              )}
            >
              <div className="flex w-full items-center justify-between">
                <Briefcase
                  className={cn(
                    "h-5 w-5",
                    role === "client" ? "text-tomato" : "text-tomato-ink"
                  )}
                  aria-hidden="true"
                />
                <span className="font-mono text-xs uppercase">Client</span>
              </div>
              <h3 className="mt-3 text-base font-semibold">
                I want to hire & manage projects
              </h3>
              <p
                className={cn(
                  "mt-1 text-xs leading-relaxed",
                  role === "client" ? "text-warm-white/75" : "text-muted"
                )}
              >
                Publish projects, compare proposals, approve milestones, and
                review deliverables.
              </p>
            </button>

            <button
              type="button"
              onClick={() => {
                setRole("freelancer");
                setFieldErrors({});
              }}
              aria-pressed={role === "freelancer"}
              className={cn(
                "flex flex-col items-start rounded-xl border p-5 text-left transition-colors cursor-pointer",
                role === "freelancer"
                  ? "border-near-black bg-near-black text-warm-white"
                  : "border-charcoal/20 bg-warm-white text-near-black hover:bg-paper"
              )}
            >
              <div className="flex w-full items-center justify-between">
                <Code2
                  className={cn(
                    "h-5 w-5",
                    role === "freelancer" ? "text-tomato" : "text-tomato-ink"
                  )}
                  aria-hidden="true"
                />
                <span className="font-mono text-xs uppercase">Freelancer</span>
              </div>
              <h3 className="mt-3 text-base font-semibold">
                I want to deliver milestone work
              </h3>
              <p
                className={cn(
                  "mt-1 text-xs leading-relaxed",
                  role === "freelancer" ? "text-warm-white/75" : "text-muted"
                )}
              >
                Build your profile, submit milestone proposals, upload
                deliverables, and track simulated payouts.
              </p>
            </button>
          </div>
        </CardContent>
      </Card>

      <Card className="border-charcoal/20">
        <CardHeader>
          <Badge variant="dark" className="w-fit">
            Step 2 ·{" "}
            {role === "freelancer" ? "Freelancer Profile" : "Client Profile"}
          </Badge>
          <CardTitle className="mt-2 text-xl">
            Complete your {role} details
          </CardTitle>
          <CardDescription>
            You can refine these details anytime from Profile Settings.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {formError ? (
            <div
              role="alert"
              className="rounded-lg border border-danger/30 bg-danger-tint px-4 py-3 text-sm text-danger"
            >
              {formError}
            </div>
          ) : null}

          <AvatarUploadField
            value={avatarPath}
            onChange={setAvatarPath}
            displayName={fullName}
          />

          <Input
            label="Full name"
            name="fullName"
            autoComplete="name"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Jordan Rivera"
            error={fieldErrors.fullName?.[0]}
          />

          {role === "freelancer" ? (
            <>
              <Input
                label="Professional headline"
                name="headline"
                required
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                placeholder="Senior Full-Stack TypeScript & PostgreSQL Engineer"
                error={fieldErrors.headline?.[0]}
              />

              <Textarea
                label="Professional biography"
                name="bio"
                required
                rows={4}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                hint="Minimum 20 characters describing your domain expertise and past delivery experience."
                placeholder="Describe the types of systems you build, how you structure milestones, and your core engineering strengths..."
                error={fieldErrors.bio?.[0]}
              />

              <div className="grid gap-4 sm:grid-cols-3">
                <Select
                  label="Experience level"
                  name="experienceLevel"
                  required
                  value={experienceLevel}
                  onChange={(e) =>
                    setExperienceLevel(
                      e.target.value as "entry" | "intermediate" | "expert"
                    )
                  }
                  options={[
                    { label: "Entry", value: "entry" },
                    { label: "Intermediate", value: "intermediate" },
                    { label: "Expert", value: "expert" },
                  ]}
                  error={fieldErrors.experienceLevel?.[0]}
                />

                <Input
                  label="Hourly rate (USD)"
                  name="hourlyRateDollars"
                  type="number"
                  min="1"
                  step="1"
                  value={hourlyRateDollars}
                  onChange={(e) => setHourlyRateDollars(e.target.value)}
                  placeholder="95"
                  hint="Optional"
                  error={fieldErrors.hourlyRateCents?.[0]}
                />

                <Input
                  label="Starting project rate (USD)"
                  name="projectRateDollars"
                  type="number"
                  min="1"
                  step="1"
                  value={projectRateDollars}
                  onChange={(e) => setProjectRateDollars(e.target.value)}
                  placeholder="2500"
                  hint="Optional"
                  error={fieldErrors.projectRateCents?.[0]}
                />
              </div>

              <Input
                label="Portfolio URL"
                name="portfolioUrl"
                type="url"
                value={portfolioUrl}
                onChange={(e) => setPortfolioUrl(e.target.value)}
                placeholder="https://jordanrivera.dev"
                hint="Optional HTTP/HTTPS link to your portfolio or GitHub."
                error={fieldErrors.portfolioUrl?.[0]}
              />

              <SkillSelectorField
                skills={skills}
                selectedIds={selectedSkillIds}
                onChange={setSelectedSkillIds}
                error={fieldErrors.skillIds?.[0]}
              />
            </>
          ) : (
            <>
              <Input
                label="Company or organization name"
                name="companyName"
                autoComplete="organization"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Northstar Logistics"
                hint="Optional — leave blank if hiring as an individual."
                error={fieldErrors.companyName?.[0]}
              />

              <Textarea
                label="About you or your organization"
                name="description"
                required
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                hint="Minimum 15 characters helping freelancers understand your projects."
                placeholder="Tell freelancers about your team, product goals, and collaboration style..."
                error={fieldErrors.description?.[0]}
              />

              <Input
                label="Website URL"
                name="websiteUrl"
                type="url"
                value={websiteUrl}
                onChange={(e) => setWebsiteUrl(e.target.value)}
                placeholder="https://northstar.example"
                hint="Optional"
                error={fieldErrors.websiteUrl?.[0]}
              />
            </>
          )}

          <div className="flex flex-col items-start justify-between gap-4 border-t border-charcoal/12 pt-5 sm:flex-row sm:items-center">
            <p className="inline-flex items-center gap-1.5 text-xs text-muted">
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                Role locks permanently to{" "}
                <strong className="text-near-black">{role}</strong> on submit.
              </span>
            </p>
            <Button
              type="submit"
              variant="primary"
              size="lg"
              isLoading={submitting}
            >
              <span>
                {submitting ? "Completing setup..." : "Complete Onboarding"}
              </span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </CardContent>
      </Card>
    </form>
  );
}
