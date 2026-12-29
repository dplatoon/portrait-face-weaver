import { editImage, GatewayError } from "@lovable.dev/ai-gateway";
import { FACE_REFERENCE_PROMPT } from "./face-reference";

export type FaceReferenceResult =
  | { image: string; error?: never }
  | { image?: never; error: string };

function getFriendlyError(error: unknown) {
  if (!(error instanceof GatewayError)) return "We could not create the image. Please try again with different photos.";
  if (error.code === "payment_required") return "AI credits are needed before more images can be created.";
  if (error.code === "rate_limited") return "Image generation is busy right now. Please wait a moment and try again.";
  if (error.code === "request_rejected") return "These images could not be processed. Try a clearer face photo or a different reference image.";
  if (error.code === "permission_denied") return "Image generation is not available for this workspace right now.";
  if (error.code === "network_error" || error.code === "timeout" || error.outcome === "unknown") {
    return "The image request may still be processing. Please wait before trying again.";
  }
  return "We could not create the image. Please try again with different photos.";
}

export async function createFaceReferenceImage(
  reference: File,
  face: File,
  customInstructions: string,
): Promise<FaceReferenceResult> {
  try {
    const result = await editImage({
      model: "openai/gpt-image-2.5-sunburst",
      image: [reference, face],
      prompt: customInstructions.trim()
        ? `${FACE_REFERENCE_PROMPT}\n\nAdditional user direction: ${customInstructions.trim()}`
        : FACE_REFERENCE_PROMPT,
      size: "auto",
      quality: "high",
      output_format: "png",
    });
    const generated = result.data?.[0];
    if (generated?.b64_json) return { image: `data:image/png;base64,${generated.b64_json}` };
    if (generated?.url) return { image: generated.url };
    return { error: "No image was returned. Please try again with different photos." };
  } catch (error) {
    if (error instanceof GatewayError) console.error("Face reference generation failed", error.toJSON());
    else console.error("Face reference generation failed", error);
    return { error: getFriendlyError(error) };
  }
}
