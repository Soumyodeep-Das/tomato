"use client";

import { useState } from "react";
import { toast } from "sonner";
import { AvatarUploadField } from "@/components/domain/profile/AvatarUploadField";
import {
  SkillSelectorField,
  type SkillOption,
} from "@/components/domain/profile/SkillSelectorField";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { updateFreelancerProfileAction } from "@/server/actions/profile";

export interface EditFreelancerProfileInitialData {
  fullName: string;
  avatarPath: string | null;
  headline: string;
  bio: string;
  experienceLevel: "entry" | "intermediate" | "expert";
  hourlyRateCents: number | null;
  projectRateCents: number | null;
  portfolioUrl: string | null;
  availabilityStatus: "available" | "busy" | "unavailable";
  skillIds: string[];
}

export function EditFreelancerProfileForm({
  initialData,
  skills,
}: {
  initialData: EditFreelancerProfileInitialData;
  skills: SkillOption[];
}) {
  const [fullName, setFullName] = useState(initialData.fullName);
  const [avatarPath, setAvatarPath] = useState<string | null>(
    initialData.avatarPath
  );
  const [headline, setHeadline] = useState(initialData.headline);
  const [bio, setBio] = useState(initialData.bio);
  const [experienceLevel, setExperienceLevel] = useState(
    initialData.experienceLevel
  );
  const [availabilityStatus, setAvailabilityStatus] = useState(
    initialData.availabilityStatus
  );
  const [hourlyRateDollars, setHourlyRateDollars] = useState(
    initialData.hourlyRateCents
      ? String(Math.round(initialData.hourlyRateCents / 100))
      : ""
  );
  const [projectRateDollars, setProjectRateDollars] = useState(
    initialData.projectRateCents
      ? String(Math.round(initialData.projectRateCents / 100))
      : ""
  );
  const [portfolioUrl, setPortfolioUrl] = useState(
    initialData.portfolioUrl ?? ""
  );
  const [selectedSkillIds, setSelectedSkillIds] = useState(
    initialData.skillIds
  );

  const [saving, setSaving] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFieldErrors({});

    try {
      const result = await updateFreelancerProfileAction({
        fullName,
        avatarPath,
        headline,
        bio,
        experienceLevel,
        availabilityStatus,
        hourlyRateCents: hourlyRateDollars,
        projectRateCents: projectRateDollars,
        portfolioUrl,
        skillIds: selectedSkillIds,
      } as unknown as Parameters<typeof updateFreelancerProfileAction>[0]);

      if (!result.success) {
        if (result.error.fieldErrors) {
          setFieldErrors(result.error.fieldErrors);
        }
        toast.error(result.error.message);
        return;
      }

      toast.success("Freelancer profile updated.");
    } catch {
      toast.error("Unable to save changes.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card className="border-charcoal/20">
      <CardHeader>
        <CardTitle className="text-xl">Edit Freelancer Profile</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-5">
          <AvatarUploadField
            value={avatarPath}
            onChange={setAvatarPath}
            displayName={fullName}
          />

          <Input
            label="Full name"
            name="fullName"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            error={fieldErrors.fullName?.[0]}
          />

          <Input
            label="Professional headline"
            name="headline"
            required
            value={headline}
            onChange={(e) => setHeadline(e.target.value)}
            error={fieldErrors.headline?.[0]}
          />

          <Textarea
            label="Biography"
            name="bio"
            required
            rows={5}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            error={fieldErrors.bio?.[0]}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <Select
              label="Experience level"
              name="experienceLevel"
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

            <Select
              label="Availability status"
              name="availabilityStatus"
              value={availabilityStatus}
              onChange={(e) =>
                setAvailabilityStatus(
                  e.target.value as "available" | "busy" | "unavailable"
                )
              }
              options={[
                { label: "Available for work", value: "available" },
                { label: "Busy / limited capacity", value: "busy" },
                { label: "Unavailable", value: "unavailable" },
              ]}
              error={fieldErrors.availabilityStatus?.[0]}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Hourly rate (USD)"
              name="hourlyRateDollars"
              type="number"
              min="1"
              step="1"
              value={hourlyRateDollars}
              onChange={(e) => setHourlyRateDollars(e.target.value)}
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
              error={fieldErrors.projectRateCents?.[0]}
            />
          </div>

          <Input
            label="Portfolio URL"
            name="portfolioUrl"
            type="url"
            value={portfolioUrl}
            onChange={(e) => setPortfolioUrl(e.target.value)}
            error={fieldErrors.portfolioUrl?.[0]}
          />

          <SkillSelectorField
            skills={skills}
            selectedIds={selectedSkillIds}
            onChange={setSelectedSkillIds}
            error={fieldErrors.skillIds?.[0]}
          />

          <div className="flex justify-end border-t border-charcoal/12 pt-4">
            <Button type="submit" variant="primary" size="md" isLoading={saving} className="text-paper">
              {saving ? "Saving..." : "Save Profile"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
