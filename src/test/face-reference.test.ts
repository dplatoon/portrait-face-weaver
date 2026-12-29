import { describe, expect, it } from "vitest";
import { getImageValidationError, MAX_IMAGE_BYTES } from "@/lib/face-reference";

describe("face reference image uploads", () => {
  it("accepts JPG, PNG, and WebP images up to 10 MB", () => {
    expect(getImageValidationError({ type: "image/webp", size: MAX_IMAGE_BYTES }, "face")).toBeNull();
  });

  it("rejects unsupported image formats", () => {
    expect(getImageValidationError({ type: "image/gif", size: 1000 }, "reference")).toBe(
      "Reference image must be a JPG, PNG, or WebP image.",
    );
  });

  it("rejects images over 10 MB", () => {
    expect(getImageValidationError({ type: "image/png", size: MAX_IMAGE_BYTES + 1 }, "face")).toBe(
      "Face photo must be 10 MB or smaller.",
    );
  });
});
