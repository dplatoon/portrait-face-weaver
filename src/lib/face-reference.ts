export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
export const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

export type FaceReferenceRole = "reference" | "face";

export function getImageValidationError(file: Pick<File, "size" | "type">, role: FaceReferenceRole) {
  const label = role === "reference" ? "Reference image" : "Face photo";

  if (!ACCEPTED_IMAGE_TYPES.some((type) => type === file.type)) {
    return `${label} must be a JPG, PNG, or WebP image.`;
  }

  if (file.size > MAX_IMAGE_BYTES) {
    return `${label} must be 10 MB or smaller.`;
  }

  return null;
}

export const FACE_REFERENCE_PROMPT = `Create one photorealistic image using two uploaded images.
Image 1 is the reference image: preserve its pose, body position, clothing, background, camera angle, framing, lighting, color grade, and overall style.
Image 2 is the face source: transfer the person's facial identity onto the main person in Image 1, keeping their facial structure, eye shape, nose, lips, skin tone, distinctive features, and natural expression as faithfully as possible.
Blend the face naturally into the reference with matching head angle, perspective, lighting, shadows, skin texture, and color balance. Keep the body and scene from Image 1 unchanged except where needed for a realistic face transfer. Do not add text, borders, extra people, or watermarks.`;
