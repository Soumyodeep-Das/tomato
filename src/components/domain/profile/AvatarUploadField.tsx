"use client";

import { Camera, Loader2, Trash2 } from "lucide-react";
import { useId, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { AVATAR_MAX_BYTES, getAvatarPublicUrl } from "@/lib/storage";
import { uploadAvatarAction } from "@/server/actions/storage";

export interface AvatarUploadFieldProps {
  value: string | null;
  onChange: (nextPath: string | null) => void;
  displayName?: string;
}

export function AvatarUploadField({
  value,
  onChange,
  displayName,
}: AvatarUploadFieldProps) {
  const inputId = useId();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const previewUrl = getAvatarPublicUrl(value);
  const initials = (displayName ?? "T")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.size > AVATAR_MAX_BYTES) {
      toast.error("Profile image must be 2 MB or smaller.");
      event.target.value = "";
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const result = await uploadAvatarAction(formData);

      if (!result.success) {
        toast.error(result.error.message);
        return;
      }

      onChange(result.data.path);
      toast.success("Profile photo uploaded.");
    } catch {
      toast.error("Unable to upload profile photo.");
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-4 rounded-xl border border-charcoal/15 bg-paper p-4">
      <div className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border border-charcoal/20 bg-warm-white text-lg font-bold text-near-black">
        {previewUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={previewUrl}
            alt={displayName ? `${displayName} avatar` : "Profile avatar"}
            className="h-full w-full object-cover"
          />
        ) : (
          <span>{initials || "T"}</span>
        )}
      </div>

      <div className="flex-1 min-w-48">
        <label
          htmlFor={inputId}
          className="block text-sm font-medium text-near-black"
        >
          Profile photo (optional)
        </label>
        <p className="mt-0.5 text-xs text-muted">
          JPEG, PNG, or WebP up to 2 MB.
        </p>

        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            id={inputId}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileChange}
            disabled={uploading}
            className="sr-only"
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
          >
            {uploading ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                <span>Uploading...</span>
              </>
            ) : (
              <>
                <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{previewUrl ? "Replace photo" : "Upload photo"}</span>
              </>
            )}
          </Button>
          {previewUrl ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={uploading}
              onClick={() => onChange(null)}
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Remove</span>
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
