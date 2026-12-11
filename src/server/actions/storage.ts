"use server";

import { randomUUID } from "node:crypto";
import {
  detectImageSignature,
  extensionForImageMime,
  verifyDocumentPayload,
} from "@/lib/file-signatures";
import {
  AVATAR_ALLOWED_MIME_TYPES,
  AVATAR_MAX_BYTES,
  DELIVERABLE_MAX_BYTES,
  DOCUMENT_ALLOWED_MIME_TYPES,
  getAvatarPublicUrl,
  PROJECT_ATTACHMENT_MAX_BYTES,
  STORAGE_BUCKETS,
} from "@/lib/storage";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireActionAuth, requireOnboardedAction } from "@/server/auth";
import {
  actionFail,
  actionOk,
  type ActionResult,
  mapErrorToActionResult,
} from "@/server/errors";

/**
 * Validates and uploads a user avatar to Supabase Storage under a user-scoped UUID path.
 */
export async function uploadAvatarAction(
  formData: FormData
): Promise<ActionResult<{ path: string; publicUrl: string }>> {
  try {
    const { authUser } = await requireActionAuth();
    const file = formData.get("file");

    if (!(file instanceof File) || file.size === 0) {
      return actionFail("VALIDATION_ERROR", "Please select an image file.");
    }

    if (file.size > AVATAR_MAX_BYTES) {
      return actionFail(
        "VALIDATION_ERROR",
        "Profile image must be 2 MB or smaller."
      );
    }

    if (
      !AVATAR_ALLOWED_MIME_TYPES.includes(
        file.type as (typeof AVATAR_ALLOWED_MIME_TYPES)[number]
      )
    ) {
      return actionFail(
        "VALIDATION_ERROR",
        "Only JPEG, PNG, and WebP images are supported."
      );
    }

    const buffer = new Uint8Array(await file.arrayBuffer());
    const detectedMime = detectImageSignature(buffer);
    if (!detectedMime) {
      return actionFail(
        "VALIDATION_ERROR",
        "The uploaded file does not appear to be a valid JPEG, PNG, or WebP image."
      );
    }

    const ext = extensionForImageMime(detectedMime);
    const objectPath = `${authUser.id}/${randomUUID()}.${ext}`;

    const admin = createAdminClient();

    // Ensure avatars bucket exists (idempotent check)
    const { error: bucketCheckError } = await admin.storage.getBucket(
      STORAGE_BUCKETS.AVATARS
    );
    if (bucketCheckError) {
      await admin.storage.createBucket(STORAGE_BUCKETS.AVATARS, {
        public: true,
        fileSizeLimit: AVATAR_MAX_BYTES,
        allowedMimeTypes: [...AVATAR_ALLOWED_MIME_TYPES],
      });
    }

    const { error: uploadError } = await admin.storage
      .from(STORAGE_BUCKETS.AVATARS)
      .upload(objectPath, buffer, {
        contentType: detectedMime,
        upsert: false,
      });

    if (uploadError) {
      return actionFail(
        "INTERNAL_ERROR",
        "Unable to store profile image right now."
      );
    }

    const publicUrl = getAvatarPublicUrl(objectPath);
    if (!publicUrl) {
      return actionFail("INTERNAL_ERROR", "Unable to resolve avatar URL.");
    }

    return actionOk({ path: objectPath, publicUrl });
  } catch (err) {
    return mapErrorToActionResult(err, "Avatar upload failed.");
  }
}

async function uploadPrivateDocument(params: {
  bucket: string;
  objectPrefix: string;
  file: FormDataEntryValue | null;
  maxBytes: number;
}): Promise<{
  fileName: string;
  storagePath: string;
  mimeType: string;
  fileSizeBytes: number;
}> {
  if (!(params.file instanceof File) || params.file.size === 0) {
    throw new Error("Please select a valid file.");
  }
  if (params.file.size > params.maxBytes) {
    throw new Error(
      `File exceeds maximum allowed size (${Math.round(params.maxBytes / (1024 * 1024))} MB).`
    );
  }
  if (
    !DOCUMENT_ALLOWED_MIME_TYPES.includes(
      params.file.type as (typeof DOCUMENT_ALLOWED_MIME_TYPES)[number]
    )
  ) {
    throw new Error("Unsupported file type.");
  }

  const buffer = new Uint8Array(await params.file.arrayBuffer());
  const verified = verifyDocumentPayload(params.file.type, buffer);
  if (!verified.valid) {
    throw new Error("File contents do not match its declared file type.");
  }

  const objectPath = `${params.objectPrefix}/${randomUUID()}.${verified.extension}`;
  const admin = createAdminClient();

  const { error: bucketErr } = await admin.storage.getBucket(params.bucket);
  if (bucketErr) {
    await admin.storage.createBucket(params.bucket, {
      public: false,
      fileSizeLimit: params.maxBytes,
      allowedMimeTypes: [...DOCUMENT_ALLOWED_MIME_TYPES],
    });
  }

  const { error: uploadErr } = await admin.storage
    .from(params.bucket)
    .upload(objectPath, buffer, {
      contentType: verified.normalizedMime,
      upsert: false,
    });

  if (uploadErr) {
    throw new Error("Unable to store uploaded file.");
  }

  return {
    fileName: params.file.name.slice(0, 200),
    storagePath: objectPath,
    mimeType: verified.normalizedMime,
    fileSizeBytes: params.file.size,
  };
}

export async function uploadProjectAttachmentAction(
  formData: FormData
): Promise<
  ActionResult<{
    fileName: string;
    storagePath: string;
    mimeType: string;
    fileSizeBytes: number;
  }>
> {
  try {
    const { profile } = await requireOnboardedAction("client");
    const uploaded = await uploadPrivateDocument({
      bucket: STORAGE_BUCKETS.PROJECT_ATTACHMENTS,
      objectPrefix: `client/${profile.id}`,
      file: formData.get("file"),
      maxBytes: PROJECT_ATTACHMENT_MAX_BYTES,
    });
    return actionOk(uploaded);
  } catch (err) {
    if (err instanceof Error && !("code" in err)) {
      return actionFail("VALIDATION_ERROR", err.message);
    }
    return mapErrorToActionResult(err, "Project attachment upload failed.");
  }
}

export async function uploadDeliverableFileAction(
  formData: FormData
): Promise<
  ActionResult<{
    fileName: string;
    storagePath: string;
    mimeType: string;
    fileSizeBytes: number;
  }>
> {
  try {
    const { profile } = await requireOnboardedAction("freelancer");
    const uploaded = await uploadPrivateDocument({
      bucket: STORAGE_BUCKETS.DELIVERABLES,
      objectPrefix: `freelancer/${profile.id}`,
      file: formData.get("file"),
      maxBytes: DELIVERABLE_MAX_BYTES,
    });
    return actionOk(uploaded);
  } catch (err) {
    if (err instanceof Error && !("code" in err)) {
      return actionFail("VALIDATION_ERROR", err.message);
    }
    return mapErrorToActionResult(err, "Deliverable upload failed.");
  }
}
