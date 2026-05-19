"use client";

import { resizeImageForUpload } from "@/lib/resize-image";
import { FormEvent, useRef, useState } from "react";

type Status = "idle" | "loading" | "success" | "error";

export function TyreUploader() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [tyreSize, setTyreSize] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  function resetResult() {
    setTyreSize(null);
    setErrorMessage(null);
    setStatus("idle");
  }

  function handleFileChange(file: File | null) {
    resetResult();

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    if (!file) {
      setSelectedFile(null);
      setPreviewUrl(null);
      return;
    }

    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!selectedFile) {
      setStatus("error");
      setErrorMessage("Choose a tyre photo first.");
      return;
    }

    setStatus("loading");
    setTyreSize(null);
    setErrorMessage(null);

    try {
      const resized = await resizeImageForUpload(selectedFile);
      const body = new FormData();
      body.append("image", resized);

      const response = await fetch("/api/analyze", {
        method: "POST",
        body,
      });

      const payload = (await response.json()) as {
        tyreSize?: string;
        error?: string;
      };

      if (!response.ok || !payload.tyreSize) {
        setStatus("error");
        setErrorMessage(payload.error ?? "Could not read tyre size.");
        return;
      }

      setTyreSize(payload.tyreSize);
      setStatus("success");
    } catch {
      setStatus("error");
      setErrorMessage("Network error. Check your connection and try again.");
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex w-full max-w-lg flex-col gap-8">
      <label
        htmlFor="tyre-image"
        className="flex min-h-56 cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-zinc-300 bg-zinc-50 px-6 py-10 transition hover:border-zinc-400 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:hover:border-zinc-500 dark:hover:bg-zinc-800"
      >
        <span className="text-sm font-medium text-zinc-700 dark:text-zinc-200">
          Upload a sidewall photo
        </span>
        <span className="text-xs text-zinc-500 dark:text-zinc-400">
          JPEG, PNG, or WebP · resized before upload
        </span>
        <input
          ref={inputRef}
          id="tyre-image"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          onChange={(event) => {
            const file = event.target.files?.[0] ?? null;
            handleFileChange(file);
          }}
        />
      </label>

      {previewUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={previewUrl}
          alt="Tyre preview"
          className="max-h-64 w-full rounded-xl object-contain"
        />
      ) : null}

      <button
        type="submit"
        disabled={!selectedFile || status === "loading"}
        className="h-12 rounded-full bg-zinc-900 px-6 text-sm font-medium text-white transition enabled:hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:enabled:hover:bg-zinc-300"
      >
        {status === "loading" ? "Reading size…" : "Detect size"}
      </button>

      {status === "loading" ? (
        <p className="text-center text-sm text-zinc-500">
          This can take 20–60 seconds.
        </p>
      ) : null}

      {status === "success" && tyreSize ? (
        <p
          className="text-center font-mono text-5xl font-semibold tracking-wide text-zinc-900 dark:text-zinc-50"
          aria-live="polite"
        >
          {tyreSize}
        </p>
      ) : null}

      {status === "error" && errorMessage ? (
        <p
          className="text-center text-sm text-red-600 dark:text-red-400"
          role="alert"
        >
          {errorMessage}
        </p>
      ) : null}
    </form>
  );
}
