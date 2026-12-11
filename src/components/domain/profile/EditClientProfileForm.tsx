"use client";

import { useState } from "react";
import { toast } from "sonner";
import { AvatarUploadField } from "@/components/domain/profile/AvatarUploadField";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { updateClientProfileAction } from "@/server/actions/profile";

export interface EditClientProfileInitialData {
  fullName: string;
  avatarPath: string | null;
  companyName: string | null;
  description: string;
  websiteUrl: string | null;
}

export function EditClientProfileForm({
  initialData,
}: {
  initialData: EditClientProfileInitialData;
}) {
  const [fullName, setFullName] = useState(initialData.fullName);
  const [avatarPath, setAvatarPath] = useState<string | null>(
    initialData.avatarPath
  );
  const [companyName, setCompanyName] = useState(initialData.companyName ?? "");
  const [description, setDescription] = useState(initialData.description);
  const [websiteUrl, setWebsiteUrl] = useState(initialData.websiteUrl ?? "");

  const [saving, setSaving] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFieldErrors({});

    try {
      const result = await updateClientProfileAction({
        fullName,
        avatarPath,
        companyName,
        description,
        websiteUrl,
      });

      if (!result.success) {
        if (result.error.fieldErrors) {
          setFieldErrors(result.error.fieldErrors);
        }
        toast.error(result.error.message);
        return;
      }

      toast.success("Client profile updated.");
    } catch {
      toast.error("Unable to save changes.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card className="border-charcoal/20">
      <CardHeader>
        <CardTitle className="text-xl">Edit Client Profile</CardTitle>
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
            label="Company or organization name"
            name="companyName"
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            hint="Optional"
            error={fieldErrors.companyName?.[0]}
          />

          <Textarea
            label="Professional description"
            name="description"
            required
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            error={fieldErrors.description?.[0]}
          />

          <Input
            label="Website URL"
            name="websiteUrl"
            type="url"
            value={websiteUrl}
            onChange={(e) => setWebsiteUrl(e.target.value)}
            error={fieldErrors.websiteUrl?.[0]}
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
