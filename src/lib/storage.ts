import { getPublicEnv } from "@/lib/env";

export const STORAGE_BUCKETS = {
  AVATARS: "avatars",
  PROJECT_ATTACHMENTS: "project-attachments",
  DELIVERABLES: "deliverables",
} as const;

export const AVATAR_MAX_BYTES = 2 * 1024 * 1024; // 2 MB
export const AVATAR_ALLOWED_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export const PROJECT_ATTACHMENT_MAX_BYTES = 10 * 1024 * 1024; // 10 MB
export const DELIVERABLE_MAX_BYTES = 25 * 1024 * 1024; // 25 MB

export const DOCUMENT_ALLOWED_MIME_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
  "text/plain",
  "text/markdown",
  "application/zip",
  "application/x-zip-compressed",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
] as const;

/**
 * Builds the public object URL for a stored avatar path.
 */
export function getAvatarPublicUrl(
  avatarPath: string | null | undefined
): string | null {
  if (!avatarPath) return null;
  if (
    avatarPath.startsWith("http://") ||
    avatarPath.startsWith("https://")
  ) {
    return avatarPath;
  }
  const { NEXT_PUBLIC_SUPABASE_URL } = getPublicEnv();
  const cleanPath = avatarPath.replace(/^\/+/, "");
  return `${NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${STORAGE_BUCKETS.AVATARS}/${cleanPath}`;
}
