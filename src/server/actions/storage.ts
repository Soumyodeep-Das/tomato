"use server";

import { randomUUID } from "node:crypto";
import {
  detectImageSignature,
  extensionForImageMime,
} from "@/lib/file-signatures";
import {
  AVATAR_ALLOWED_MIME_TYPES,
  AVATAR_MAX_BYTES,
  getAvatarPublicUrl,
  STORAGE_BUCKETS,
} from "@/lib/storage";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireActionAuth } from "@/server/auth";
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
