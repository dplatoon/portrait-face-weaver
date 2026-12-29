import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { getImageValidationError } from "./face-reference";
import { createFaceReferenceImage } from "./face-reference.server";

const imageInputSchema = z.object({
  reference: z.instanceof(File),
  face: z.instanceof(File),
  customInstructions: z.string().max(500),
}).superRefine((input, context) => {
  const referenceError = getImageValidationError(input.reference, "reference");
  const faceError = getImageValidationError(input.face, "face");

  if (referenceError) context.addIssue({ code: "custom", message: referenceError, path: ["reference"] });
  if (faceError) context.addIssue({ code: "custom", message: faceError, path: ["face"] });
});

export const generateFaceReferenceImage = createServerFn({ method: "POST" })
  .inputValidator((data) => {
    if (!(data instanceof FormData)) throw new Error("Please choose both images before generating.");
    return imageInputSchema.parse({
      reference: data.get("reference"),
      face: data.get("face"),
      customInstructions: data.get("customInstructions") ?? "",
    });
  })
  .handler(async ({ data }) =>
    createFaceReferenceImage(data.reference, data.face, data.customInstructions),
  );
