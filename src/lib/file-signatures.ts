export type SupportedImageMime = "image/jpeg" | "image/png" | "image/webp";

/**
 * Inspects file magic bytes to verify an image truly matches PNG, JPEG, or WEBP
 * rather than trusting client-supplied MIME headers or extensions.
 */
export function detectImageSignature(
  bytes: Uint8Array
): SupportedImageMime | null {
  if (bytes.length < 12) return null;

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "image/png";
  }

  // WEBP: RIFF....WEBP
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "image/webp";
  }

  return null;
}

export function extensionForImageMime(mime: SupportedImageMime): string {
  switch (mime) {
    case "image/jpeg":
      return "jpg";
    case "image/png":
      return "png";
    case "image/webp":
      return "webp";
  }
}

const MIME_TO_EXT: Record<string, string> = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "text/plain": "txt",
  "text/markdown": "md",
  "application/zip": "zip",
  "application/x-zip-compressed": "zip",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
    "docx",
};

/**
 * Validates document/archive uploads against declared MIME and magic bytes
 * where binary headers exist (PDF, ZIP/DOCX, JPEG, PNG, WEBP).
 */
export function verifyDocumentPayload(
  declaredMime: string,
  bytes: Uint8Array
): { valid: boolean; extension: string; normalizedMime: string } {
  const extension = MIME_TO_EXT[declaredMime];
  if (!extension) {
    return { valid: false, extension: "", normalizedMime: "" };
  }

  if (declaredMime.startsWith("image/")) {
    const imgSig = detectImageSignature(bytes);
    if (imgSig !== declaredMime) {
      return { valid: false, extension: "", normalizedMime: "" };
    }
    return { valid: true, extension, normalizedMime: declaredMime };
  }

  if (declaredMime === "application/pdf") {
    const isPdf =
      bytes.length >= 4 &&
      bytes[0] === 0x25 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x44 &&
      bytes[3] === 0x46; // %PDF
    return isPdf
      ? { valid: true, extension, normalizedMime: declaredMime }
      : { valid: false, extension: "", normalizedMime: "" };
  }

  if (
    declaredMime === "application/zip" ||
    declaredMime === "application/x-zip-compressed" ||
    declaredMime ===
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ) {
    const isZip =
      bytes.length >= 4 &&
      bytes[0] === 0x50 &&
      bytes[1] === 0x4b &&
      (bytes[2] === 0x03 || bytes[2] === 0x05 || bytes[2] === 0x07); // PK..
    return isZip
      ? { valid: true, extension, normalizedMime: declaredMime }
      : { valid: false, extension: "", normalizedMime: "" };
  }

  // Plain text / markdown: reject null-byte binary masquerading
  const hasNullByte = bytes.slice(0, 1024).some((b) => b === 0);
  if (hasNullByte) {
    return { valid: false, extension: "", normalizedMime: "" };
  }
  return { valid: true, extension, normalizedMime: declaredMime };
}

