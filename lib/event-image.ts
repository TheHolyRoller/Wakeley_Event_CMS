export const EVENT_IMAGE_MAX_BYTES = 4 * 1024 * 1024;

export const EVENT_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
] as const;

export const EVENT_IMAGE_ACCEPT = EVENT_IMAGE_TYPES.join(",");

export function eventImageError(file: File) {
  if (
    !EVENT_IMAGE_TYPES.includes(file.type as (typeof EVENT_IMAGE_TYPES)[number])
  ) {
    return "Image must be a JPEG, PNG, WebP, or GIF.";
  }

  if (file.size > EVENT_IMAGE_MAX_BYTES) {
    return "Image must be 4 MB or smaller.";
  }

  return null;
}
