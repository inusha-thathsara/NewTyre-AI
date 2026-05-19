# Starts Ollama proxy + Next.js dev server for local testing.
# Requires Ollama running on http://127.0.0.1:11434

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

$env:OLLAMA_PROXY_SECRET = "local-dev-secret-change-me"
$env:OLLAMA_UPSTREAM = "http://127.0.0.1:11434"

Write-Host "Starting Ollama proxy on http://127.0.0.1:11435 ..."
Start-Process powershell -ArgumentList @(
  "-NoExit",
  "-Command",
  "Set-Location '$root'; `$env:OLLAMA_PROXY_SECRET='local-dev-secret-change-me'; `$env:OLLAMA_UPSTREAM='http://127.0.0.1:11434'; npm run proxy"
)

Start-Sleep -Seconds 2
Write-Host "Starting Next.js at http://localhost:3000 ..."
npm run dev
