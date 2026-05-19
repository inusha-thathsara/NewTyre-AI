import { TyreUploader } from "@/components/tyre-uploader";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-6 py-16">
      <header className="mb-10 flex max-w-lg flex-col items-center gap-3 text-center">
        <h1 className="text-3xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
          Tyre size detection
        </h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Upload a sidewall photo. You will receive a 9-character size only,
          e.g. 225/55R17.
        </p>
      </header>
      <TyreUploader />
    </main>
  );
}
