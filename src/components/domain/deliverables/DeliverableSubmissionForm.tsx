"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { FileUp, Link2, Plus, Send, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { submitDeliverableAction } from "@/server/actions/deliverables";
import { uploadDeliverableFileAction } from "@/server/actions/storage";

interface UploadedAttachment {
  fileName: string;
  storagePath: string;
  mimeType: string;
  fileSizeBytes: number;
}

interface ExternalLinkRow {
  label: string;
  url: string;
}

export function DeliverableSubmissionForm({
  milestoneId,
  nextVersion,
  isResubmission,
}: {
  milestoneId: string;
  nextVersion: number;
  isResubmission: boolean;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [isUploading, setIsUploading] = useState(false);

  const [description, setDescription] = useState("");
  const [submissionNotes, setSubmissionNotes] = useState("");
  const [externalLinks, setExternalLinks] = useState<ExternalLinkRow[]>([]);
  const [linkLabel, setLinkLabel] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const [attachments, setAttachments] = useState<UploadedAttachment[]>([]);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (attachments.length >= 5) {
      toast.error("Maximum 5 files per deliverable version.");
      return;
    }

    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await uploadDeliverableFileAction(formData);
      if (!res.success) {
        toast.error(res.error.message);
        return;
      }
      setAttachments((prev) => [...prev, res.data]);
      toast.success(`Uploaded "${res.data.fileName}" to private storage.`);
    } finally {
      setIsUploading(false);
    }
  }

  function addExternalLink() {
    const label = linkLabel.trim();
    const url = linkUrl.trim();
    if (!label || !url) {
      toast.error("Provide both a label and a valid https:// URL.");
      return;
    }
    if (externalLinks.length >= 5) {
      toast.error("Maximum 5 external links per deliverable version.");
      return;
    }
    try {
      const parsed = new URL(url);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
        toast.error("External link must begin with http:// or https://.");
        return;
      }
    } catch {
      toast.error("Please enter a valid URL including https://.");
      return;
    }

    setExternalLinks((prev) => [...prev, { label, url }]);
    setLinkLabel("");
    setLinkUrl("");
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFieldErrors({});

    startTransition(async () => {
      const res = await submitDeliverableAction({
        milestoneId,
        description,
        submissionNotes,
        externalLinks,
        attachments,
      });

      if (!res.success) {
        if (res.error.fieldErrors) setFieldErrors(res.error.fieldErrors);
        toast.error(res.error.message);
        return;
      }

      toast.success(
        `Deliverable v${res.data.versionNumber} submitted for client review.`
      );
      setDescription("");
      setSubmissionNotes("");
      setExternalLinks([]);
      setAttachments([]);
      router.refresh();
    });
  }

  return (
    <Card className="p-6">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-near-black">
            {isResubmission
              ? `Submit Revision (v${nextVersion})`
              : `Submit Deliverable (v${nextVersion})`}
          </h2>
          <p className="text-xs text-muted">
            Previous versions remain preserved in the audit timeline. Uploaded
            files are stored privately and only accessible to project participants.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <Textarea
          label="Deliverable Summary"
          required
          rows={4}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Describe what was completed, tested, and included in this submission..."
          hint="Minimum 20 characters."
          error={fieldErrors.description?.[0]}
        />

        <Textarea
          label={
            isResubmission
              ? "Revision Notes (Addressing Client Feedback)"
              : "Submission Notes (Optional)"
          }
          rows={2}
          value={submissionNotes}
          onChange={(e) => setSubmissionNotes(e.target.value)}
          placeholder="Walkthrough instructions, staging credentials reference, or notes on specific fixes..."
          error={fieldErrors.submissionNotes?.[0]}
        />

        <div className="rounded-lg border border-charcoal/15 bg-paper p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-sm font-medium text-near-black">
              <Link2 className="h-4 w-4 text-muted" aria-hidden="true" />
              External Links ({externalLinks.length}/5)
            </span>
          </div>

          {externalLinks.length > 0 ? (
            <ul className="space-y-1.5">
              {externalLinks.map((lnk, idx) => (
                <li
                  key={`${lnk.url}-${idx}`}
                  className="flex items-center justify-between gap-2 rounded-md border border-charcoal/10 bg-warm-white px-3 py-1.5 text-xs"
                >
                  <div className="min-w-0 truncate">
                    <span className="font-semibold text-near-black">
                      {lnk.label}:
                    </span>{" "}
                    <span className="text-muted">{lnk.url}</span>
                  </div>
                  <button
                    type="button"
                    aria-label={`Remove ${lnk.label}`}
                    onClick={() =>
                      setExternalLinks((prev) =>
                        prev.filter((_, i) => i !== idx)
                      )
                    }
                    className="rounded p-1 text-muted hover:text-danger"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          ) : null}

          <div className="grid gap-2 sm:grid-cols-[1fr_1.4fr_auto] sm:items-end">
            <Input
              label="Link Label"
              value={linkLabel}
              onChange={(e) => setLinkLabel(e.target.value)}
              placeholder="e.g., Figma Prototype / GitHub PR"
            />
            <Input
              label="URL"
              type="url"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              placeholder="https://..."
            />
            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={addExternalLink}
              disabled={externalLinks.length >= 5}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add Link
            </Button>
          </div>
        </div>

        <div className="rounded-lg border border-charcoal/15 bg-paper p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-sm font-medium text-near-black">
                Private Deliverable Files ({attachments.length}/5)
              </p>
              <p className="text-xs text-muted">
                PDF, PNG, JPEG, WebP, or DOCX. Served only via short-lived
                participant-authorized signed URLs.
              </p>
            </div>
            <label className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-md border border-charcoal/25 bg-warm-white px-3 py-1.5 text-xs font-medium text-near-black hover:bg-paper">
              <FileUp className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isUploading ? "Uploading..." : "Upload File"}</span>
              <input
                type="file"
                className="sr-only"
                accept=".pdf,.png,.jpg,.jpeg,.webp,.docx"
                disabled={isUploading || attachments.length >= 5}
                onChange={handleFileSelect}
              />
            </label>
          </div>

          {attachments.length > 0 ? (
            <ul className="space-y-1.5">
              {attachments.map((file, idx) => (
                <li
                  key={file.storagePath}
                  className="flex items-center justify-between gap-2 rounded-md border border-charcoal/10 bg-warm-white px-3 py-1.5 text-xs"
                >
                  <span className="truncate font-medium text-near-black">
                    {file.fileName} (
                    {Math.max(1, Math.round(file.fileSizeBytes / 1024))} KB)
                  </span>
                  <button
                    type="button"
                    aria-label={`Remove ${file.fileName}`}
                    onClick={() =>
                      setAttachments((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="rounded p-1 text-muted hover:text-danger"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>

        <div className="flex justify-end pt-2">
          <Button
            type="submit"
            variant="primary"
            isLoading={isPending}
            disabled={isUploading}
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            {isResubmission
              ? `Submit Revision v${nextVersion}`
              : `Submit Deliverable v${nextVersion}`}
          </Button>
        </div>
      </form>
    </Card>
  );
}
