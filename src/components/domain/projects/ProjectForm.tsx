"use client";

import { Paperclip, Trash2, Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { toast } from "sonner";
import {
  SkillSelectorField,
  type SkillOption,
} from "@/components/domain/profile/SkillSelectorField";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { PROJECT_ATTACHMENT_MAX_BYTES } from "@/lib/storage";
import type { AttachmentMetaInput } from "@/lib/validations/project";
import {
  createProjectAction,
  updateProjectAction,
} from "@/server/actions/projects";
import { uploadProjectAttachmentAction } from "@/server/actions/storage";

export interface ProjectCategoryOption {
  id: string;
  name: string;
}

export interface ProjectFormInitialValues {
  id: string;
  title: string;
  description: string;
  categoryId: string;
  skillIds: string[];
  budgetType: "fixed" | "hourly";
  budgetMinDollars: string;
  budgetMaxDollars: string;
  deadlineDate: string;
  expectedDurationDays: string;
  status: "draft" | "open";
  attachments: AttachmentMetaInput[];
}

export function ProjectForm({
  categories,
  skills,
  initialValues,
}: {
  categories: ProjectCategoryOption[];
  skills: SkillOption[];
  initialValues?: ProjectFormInitialValues;
}) {
  const router = useRouter();
  const isEditing = Boolean(initialValues);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState(initialValues?.title ?? "");
  const [description, setDescription] = useState(
    initialValues?.description ?? ""
  );
  const [categoryId, setCategoryId] = useState(
    initialValues?.categoryId ?? categories[0]?.id ?? ""
  );
  const [skillIds, setSkillIds] = useState<string[]>(
    initialValues?.skillIds ?? []
  );
  const [budgetType, setBudgetType] = useState<"fixed" | "hourly">(
    initialValues?.budgetType ?? "fixed"
  );
  const [budgetMinDollars, setBudgetMinDollars] = useState(
    initialValues?.budgetMinDollars ?? ""
  );
  const [budgetMaxDollars, setBudgetMaxDollars] = useState(
    initialValues?.budgetMaxDollars ?? ""
  );
  const [deadlineDate, setDeadlineDate] = useState(
    initialValues?.deadlineDate ?? ""
  );
  const [expectedDurationDays, setExpectedDurationDays] = useState(
    initialValues?.expectedDurationDays ?? "14"
  );
  const [attachments, setAttachments] = useState<AttachmentMetaInput[]>(
    initialValues?.attachments ?? []
  );

  const [uploading, setUploading] = useState(false);
  const [submittingIntent, setSubmittingIntent] = useState<
    "draft" | "open" | null
  >(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  async function handleAttachmentUpload(
    event: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (attachments.length >= 5) {
      toast.error("Maximum 5 attachments allowed per project.");
      event.target.value = "";
      return;
    }

    if (file.size > PROJECT_ATTACHMENT_MAX_BYTES) {
      toast.error("Attachment must be 10 MB or smaller.");
      event.target.value = "";
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await uploadProjectAttachmentAction(formData);
      if (!res.success) {
        toast.error(res.error.message);
        return;
      }
      setAttachments((prev) => [...prev, res.data]);
      toast.success(`Uploaded ${res.data.fileName}`);
    } catch {
      toast.error("Failed to upload attachment.");
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  }

  async function submitWithIntent(intent: "draft" | "open") {
    setSubmittingIntent(intent);
    setFieldErrors({});

    const payload = {
      title,
      description,
      categoryId,
      skillIds,
      budgetType,
      budgetMinCents: budgetMinDollars,
      budgetMaxCents: budgetMaxDollars,
      deadline: deadlineDate,
      expectedDurationDays,
      intent,
      attachments,
    };

    try {
      if (isEditing && initialValues) {
        const res = await updateProjectAction(initialValues.id, payload);
        if (!res.success) {
          if (res.error.fieldErrors) setFieldErrors(res.error.fieldErrors);
          toast.error(res.error.message);
          return;
        }
        toast.success("Project updated.");
        router.push(`/projects/${initialValues.id}`);
        router.refresh();
        return;
      }

      const res = await createProjectAction(payload);
      if (res && !res.success) {
        if (res.error.fieldErrors) setFieldErrors(res.error.fieldErrors);
        toast.error(res.error.message);
      }
    } catch (err) {
      if (err instanceof Error && err.message.includes("NEXT_REDIRECT")) {
        throw err;
      }
      toast.error("Unable to save project.");
    } finally {
      setSubmittingIntent(null);
    }
  }

  return (
    <Card className="border-charcoal/20">
      <CardHeader>
        <CardTitle className="text-xl">
          {isEditing ? "Edit Project Scope" : "Project Specification"}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submitWithIntent("open");
          }}
          className="space-y-6"
        >
          <Input
            label="Project title"
            name="title"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Multi-Tenant Customer Portal & Milestone Reporting UI"
            error={fieldErrors.title?.[0]}
          />

          <Select
            label="Category"
            name="categoryId"
            required
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            options={categories.map((c) => ({ label: c.name, value: c.id }))}
            error={fieldErrors.categoryId?.[0]}
          />

          <Textarea
            label="Project description & scope"
            name="description"
            required
            rows={6}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            hint="Clearly outline deliverables, technical stack expectations, and milestone acceptance criteria (minimum 30 characters)."
            placeholder="Describe the project goals, key technical deliverables, and review expectations..."
            error={fieldErrors.description?.[0]}
          />

          <SkillSelectorField
            skills={skills}
            selectedIds={skillIds}
            onChange={setSkillIds}
            error={fieldErrors.skillIds?.[0]}
          />

          <div className="grid gap-4 sm:grid-cols-3">
            <Select
              label="Budget type"
              name="budgetType"
              required
              value={budgetType}
              onChange={(e) =>
                setBudgetType(e.target.value as "fixed" | "hourly")
              }
              options={[
                { label: "Fixed price", value: "fixed" },
                { label: "Hourly rate", value: "hourly" },
              ]}
              error={fieldErrors.budgetType?.[0]}
            />

            <Input
              label="Minimum budget (USD)"
              name="budgetMinDollars"
              type="number"
              min="1"
              step="1"
              required
              value={budgetMinDollars}
              onChange={(e) => setBudgetMinDollars(e.target.value)}
              placeholder="1500"
              error={fieldErrors.budgetMinCents?.[0]}
            />

            <Input
              label="Maximum budget (USD)"
              name="budgetMaxDollars"
              type="number"
              min="1"
              step="1"
              required
              value={budgetMaxDollars}
              onChange={(e) => setBudgetMaxDollars(e.target.value)}
              placeholder="3000"
              error={fieldErrors.budgetMaxCents?.[0]}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Target deadline"
              name="deadline"
              type="date"
              required
              value={deadlineDate}
              onChange={(e) => setDeadlineDate(e.target.value)}
              error={fieldErrors.deadline?.[0]}
            />

            <Input
              label="Expected duration (days)"
              name="expectedDurationDays"
              type="number"
              min="1"
              max="730"
              required
              value={expectedDurationDays}
              onChange={(e) => setExpectedDurationDays(e.target.value)}
              error={fieldErrors.expectedDurationDays?.[0]}
            />
          </div>

          {/* Optional Specifications / Attachments */}
          <div className="space-y-3 rounded-xl border border-charcoal/15 bg-paper p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-medium text-near-black">
                  Specification attachments (optional)
                </p>
                <p className="text-xs text-muted">
                  PDF, DOCX, ZIP, PNG, JPEG, WebP, TXT, or MD up to 10 MB each
                  (max 5).
                </p>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                onChange={handleAttachmentUpload}
                disabled={uploading}
                className="sr-only"
                aria-label="Upload project specification file"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={uploading || attachments.length >= 5}
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{uploading ? "Uploading..." : "Add file"}</span>
              </Button>
            </div>

            {attachments.length > 0 ? (
              <ul className="space-y-2">
                {attachments.map((att, idx) => (
                  <li
                    key={att.storagePath}
                    className="flex items-center justify-between gap-2 rounded-lg border border-charcoal/12 bg-warm-white px-3 py-2 text-xs"
                  >
                    <span className="flex items-center gap-2 truncate text-near-black">
                      <Paperclip className="h-3.5 w-3.5 shrink-0 text-muted" aria-hidden="true" />
                      <span className="truncate">{att.fileName}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setAttachments((prev) =>
                          prev.filter((_, i) => i !== idx)
                        )
                      }
                      aria-label={`Remove ${att.fileName}`}
                      className="text-muted hover:text-danger cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-charcoal/12 pt-5">
            {!isEditing || initialValues?.status === "draft" ? (
              <Button
                type="button"
                variant="outline"
                size="lg"
                disabled={submittingIntent !== null}
                isLoading={submittingIntent === "draft"}
                onClick={() => void submitWithIntent("draft")}
              >
                {submittingIntent === "draft" ? "Saving..." : "Save as Draft"}
              </Button>
            ) : null}

            <Button
              type="submit"
              variant="primary"
              size="lg"
              disabled={submittingIntent !== null}
              isLoading={submittingIntent === "open"}
              className="text-paper"
            >
              {submittingIntent === "open"
                ? "Saving..."
                : isEditing
                  ? initialValues?.status === "draft"
                    ? "Publish Project"
                    : "Save Changes"
                  : "Publish Project"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
