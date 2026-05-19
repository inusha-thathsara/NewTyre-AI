# NewTyre-AI

Next.js app that sends a tyre sidewall image to **Gemma 4 via Ollama** on your PC and returns **only** a 9-character size (e.g. `225/55R17`). No explanations or extra text.

Repository: [github.com/inusha-thathsara/NewTyre-AI](https://github.com/inusha-thathsara/NewTyre-AI)

Deploy the web UI on **Vercel**; run **Ollama** on your own machine.

## How it works

```mermaid
flowchart LR
  Browser[Browser] --> Vercel[Vercel /api/analyze]
  Vercel --> Tunnel[Cloudflare Tunnel]
  Tunnel --> Proxy[Local auth proxy :11435]
  Proxy --> Ollama[Ollama :11434]
```

**Production:** `Browser → Vercel → tunnel → proxy → Ollama`  
**Local dev:** `Browser → localhost:3000 → proxy → Ollama` (no tunnel)

## Prerequisites

- [Node.js](https://nodejs.org/) 20+
- [Ollama](https://ollama.com/) with a vision-capable Gemma 4 model (e.g. `gemma4:e4b`)
- Windows PowerShell (commands below use PowerShell syntax)

## Quick start (local)

1. **Copy environment file**

   ```powershell
   copy .env.example .env.local
   ```

   For local testing, set in `.env.local`:

   | Variable | Value |
   |----------|--------|
   | `OLLAMA_BASE_URL` | `http://127.0.0.1:11435` |
   | `OLLAMA_API_KEY` | same as `OLLAMA_PROXY_SECRET` below |
   | `OLLAMA_MODEL` | your model from `ollama list` (e.g. `gemma4:e4b`) |

2. **Confirm Ollama is running**

   ```powershell
   ollama list
   ```

3. **Terminal 1 — auth proxy** (forwards to Ollama; do **not** expose port `11434` publicly)

   ```powershell
   $env:OLLAMA_PROXY_SECRET = "local-dev-secret-change-me"
   $env:OLLAMA_UPSTREAM = "http://127.0.0.1:11434"
   npm run proxy
   ```

   Proxy listens on `http://127.0.0.1:11435`.

4. **Terminal 2 — Next.js**

   ```powershell
   npm install
   npm run dev
   ```

   Open **http://localhost:3000**, upload a sidewall photo, click **Detect size**. Inference often takes **20–60 seconds**.

**One-command start** (opens proxy in a new PowerShell window):

```powershell
.\scripts\start-local.ps1
```

## Production setup

### 1. Local PC — Ollama + proxy

```powershell
ollama list
# Use your gemma4 tag for OLLAMA_MODEL

$env:OLLAMA_PROXY_SECRET = "your-long-random-secret"
$env:OLLAMA_UPSTREAM = "http://127.0.0.1:11434"
npm run proxy
```

Keep this running while the site is live. Your PC and home internet must stay on for public users.

### 2. Cloudflare Tunnel

Point the tunnel at the **proxy**, not raw Ollama:

```powershell
cloudflared tunnel --url http://127.0.0.1:11435
```

Use the HTTPS hostname (no trailing slash) as `OLLAMA_BASE_URL` in Vercel.

### 3. Vercel environment variables

| Variable | Description |
|----------|-------------|
| `OLLAMA_BASE_URL` | Tunnel HTTPS URL (e.g. `https://ollama-home.example.com`) |
| `OLLAMA_API_KEY` | Same value as `OLLAMA_PROXY_SECRET` on your PC |
| `OLLAMA_MODEL` | Exact name from `ollama list` (e.g. `gemma4:e4b`) |

Optional — rate limit (10 requests / hour / IP): [Upstash Redis](https://upstash.com/) free tier, then set `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`. If unset, rate limiting is disabled.

### 4. Deploy

```powershell
npm run build
npx vercel
```

**Vercel plan:** Vision inference often exceeds Hobby’s **10s** function limit. Use **Vercel Pro** — this repo sets `maxDuration: 60` in [`vercel.json`](vercel.json).

## Output format

The API and UI only expose a validated tyre size:

- **Exactly 9 characters**
- Pattern: `^\d{3}/\d{2}R\d{2}$` (e.g. `225/55R17`)

## API

`POST /api/analyze` — `multipart/form-data`, field name `image` (JPEG, PNG, or WebP; max 4MB; resized client-side before upload).

**Success (200)**

```json
{ "tyreSize": "225/55R17" }
```

**Errors** — `{ "error": "..." }` only (never raw model output):

| Status | Meaning |
|--------|---------|
| 400 | Missing/invalid image or wrong type |
| 422 | Size could not be read from the image |
| 429 | Rate limit exceeded (when Upstash is configured) |
| 503 | Ollama/proxy unreachable or misconfigured |
| 504 | Inference timed out (~55s) |

## Project layout

```
app/
  page.tsx              # Upload UI
  api/analyze/route.ts  # Proxy to Ollama
components/
  tyre-uploader.tsx     # Client upload + resize
lib/
  ollama.ts             # Ollama client + retry
  parse-tyre-size.ts    # 9-char validation
  prompts.ts            # Model instructions
  rate-limit.ts         # Optional Upstash limiter
  resize-image.ts       # Client-side compression
scripts/
  ollama-proxy.mjs      # Local auth proxy
  start-local.ps1       # Dev convenience script
```

## npm scripts

| Script | Description |
|--------|-------------|
| `npm run dev` | Next.js dev server |
| `npm run build` | Production build |
| `npm run proxy` | Local Ollama auth proxy (`OLLAMA_PROXY_SECRET` required) |
| `npm run lint` | ESLint |

## Troubleshooting

| Symptom | Fix |
|---------|-----|
| “Inference server is unavailable” | Start `npm run proxy`; confirm Ollama on `11434` (`curl http://127.0.0.1:11434/api/tags`) |
| 401 from proxy | `OLLAMA_API_KEY` in `.env.local` must match `OLLAMA_PROXY_SECRET` when starting the proxy |
| Request times out | Normal on slow hardware; use Vercel Pro locally irrelevant — wait or use a smaller/faster model |
| PowerShell env var errors | Use `$env:NAME = "value"` (spaces around `=`), not `$env:NAME="value"` with `&&` |
| `.env.local` not loaded | Restart `npm run dev` after creating or editing the file |

## Security

- Never port-forward Ollama (`11434`) to the internet.
- Use a long random `OLLAMA_PROXY_SECRET` in production.
- Optional: Cloudflare Access on the tunnel in addition to the bearer token.
