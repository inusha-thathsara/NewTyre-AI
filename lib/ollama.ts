import {
  TYRE_SIZE_RETRY_PROMPT,
  TYRE_SIZE_SYSTEM_PROMPT,
} from "@/lib/prompts";
import { extractTyreSize } from "@/lib/parse-tyre-size";

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

const MAX_IMAGE_BYTES = 4 * 1024 * 1024;

type OllamaChatResponse = {
  message?: {
    content?: string;
  };
};

function getOllamaConfig() {
  const baseUrl = process.env.OLLAMA_BASE_URL?.replace(/\/$/, "");
  const apiKey = process.env.OLLAMA_API_KEY;
  const model = process.env.OLLAMA_MODEL;

  if (!baseUrl || !apiKey || !model) {
    throw new Error("OLLAMA_NOT_CONFIGURED");
  }

  return { baseUrl, apiKey, model };
}

async function callOllamaChat(
  base64Image: string,
  userContent: string,
): Promise<string> {
  const { baseUrl, apiKey, model } = getOllamaConfig();

  const response = await fetch(`${baseUrl}/api/chat`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      stream: false,
      options: {
        temperature: 0,
        num_predict: 12,
      },
      messages: [
        {
          role: "system",
          content: TYRE_SIZE_SYSTEM_PROMPT,
        },
        {
          role: "user",
          content: userContent,
          images: [base64Image],
        },
      ],
    }),
    signal: AbortSignal.timeout(55_000),
  });

  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      throw new Error("OLLAMA_UNAUTHORIZED");
    }
    throw new Error("OLLAMA_UNAVAILABLE");
  }

  const data = (await response.json()) as OllamaChatResponse;
  return data.message?.content?.trim() ?? "";
}

export function validateImageFile(file: File): string | null {
  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    return "Upload a JPEG, PNG, or WebP image.";
  }

  if (file.size > MAX_IMAGE_BYTES) {
    return "Image must be 4MB or smaller.";
  }

  return null;
}

export async function detectTyreSizeFromImage(
  file: File,
): Promise<string | null> {
  const validationError = validateImageFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const base64Image = buffer.toString("base64");

  let raw = await callOllamaChat(
    base64Image,
    "Read the tyre sidewall in this image. Output the size only.",
  );

  let tyreSize = extractTyreSize(raw);

  if (!tyreSize) {
    raw = await callOllamaChat(base64Image, TYRE_SIZE_RETRY_PROMPT);
    tyreSize = extractTyreSize(raw);
  }

  return tyreSize;
}
