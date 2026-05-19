import { detectTyreSizeFromImage } from "@/lib/ollama";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { NextResponse } from "next/server";

export const maxDuration = 60;

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const { allowed } = await checkRateLimit(ip);

  if (!allowed) {
    return NextResponse.json(
      { error: "Too many requests. Try again later." },
      { status: 429 },
    );
  }

  let formData: FormData;

  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid form data." }, { status: 400 });
  }

  const image = formData.get("image");

  if (!(image instanceof File)) {
    return NextResponse.json({ error: "Image is required." }, { status: 400 });
  }

  try {
    const tyreSize = await detectTyreSizeFromImage(image);

    if (!tyreSize) {
      return NextResponse.json(
        { error: "Could not read tyre size from this image." },
        { status: 422 },
      );
    }

    return NextResponse.json({ tyreSize });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "OLLAMA_NOT_CONFIGURED") {
        return NextResponse.json(
          { error: "Inference service is not configured." },
          { status: 503 },
        );
      }

      if (
        error.message === "OLLAMA_UNAVAILABLE" ||
        error.message === "OLLAMA_UNAUTHORIZED"
      ) {
        return NextResponse.json(
          { error: "Inference server is unavailable." },
          { status: 503 },
        );
      }

      if (
        error.message.includes("Upload a JPEG") ||
        error.message.includes("4MB")
      ) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }

      if (error.name === "TimeoutError" || error.name === "AbortError") {
        return NextResponse.json(
          { error: "Inference timed out. Try again." },
          { status: 504 },
        );
      }
    }

    return NextResponse.json(
      { error: "Something went wrong. Try again." },
      { status: 500 },
    );
  }
}
