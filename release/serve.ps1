$ErrorActionPreference = "Stop"

$root = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot "app"))
if (-not (Test-Path (Join-Path $root "index.html"))) {
  $repoRoot = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot ".."))
  $packageJson = Join-Path $repoRoot "package.json"

  if (-not (Test-Path $packageJson)) {
    Write-Host "Could not find app/index.html or package.json."
    Write-Host "Download the whole repository, then run this launcher again."
    Read-Host "Press Enter to exit"
    exit 1
  }

  $npm = Get-Command npm.cmd -ErrorAction SilentlyContinue
  if (-not $npm) {
    Write-Host "The app needs Node.js and npm to build the first time."
    Write-Host "Install Node.js from https://nodejs.org, then run this launcher again."
    Read-Host "Press Enter to exit"
    exit 1
  }

  Push-Location $repoRoot
  try {
    if (-not (Test-Path (Join-Path $repoRoot "node_modules"))) {
      & $npm.Source install
      if ($LASTEXITCODE -ne 0) {
        throw "npm install failed."
      }
    }

    & $npm.Source run build
    if ($LASTEXITCODE -ne 0) {
      throw "npm run build failed."
    }
  } finally {
    Pop-Location
  }

  if (-not (Test-Path (Join-Path $root "index.html"))) {
    Write-Host "Build finished, but release/app/index.html was not created."
    Read-Host "Press Enter to exit"
    exit 1
  }
}

function Get-ContentType {
  param([string] $Path)

  switch ([System.IO.Path]::GetExtension($Path).ToLowerInvariant()) {
    ".html" { "text/html; charset=utf-8" }
    ".js" { "text/javascript; charset=utf-8" }
    ".css" { "text/css; charset=utf-8" }
    ".json" { "application/json; charset=utf-8" }
    ".svg" { "image/svg+xml" }
    ".png" { "image/png" }
    ".jpg" { "image/jpeg" }
    ".jpeg" { "image/jpeg" }
    ".ico" { "image/x-icon" }
    default { "application/octet-stream" }
  }
}

$listener = [System.Net.HttpListener]::new()
$port = 51731

while ($true) {
  try {
    $listener.Prefixes.Clear()
    $listener.Prefixes.Add("http://127.0.0.1:$port/")
    $listener.Start()
    break
  } catch {
    $port += 1
    if ($port -gt 51750) {
      throw "Could not find a free local port between 51731 and 51750."
    }
  }
}

$url = "http://127.0.0.1:$port/"
if ($env:WITCHFIRE_NO_OPEN -ne "1") {
  Start-Process $url
}
Write-Host "Witchfire Ascension Bead Calculator is running at $url"
Write-Host "Close this window to stop the app."

try {
  while ($listener.IsListening) {
    $context = $listener.GetContext()
    $requestPath = [System.Uri]::UnescapeDataString($context.Request.Url.AbsolutePath.TrimStart("/"))

    if ([string]::IsNullOrWhiteSpace($requestPath)) {
      $requestPath = "index.html"
    }

    $candidate = [System.IO.Path]::GetFullPath((Join-Path $root $requestPath))
    if (-not $candidate.StartsWith($root, [System.StringComparison]::OrdinalIgnoreCase)) {
      $context.Response.StatusCode = 403
      $context.Response.Close()
      continue
    }

    if (-not (Test-Path $candidate -PathType Leaf)) {
      $candidate = Join-Path $root "index.html"
    }

    $bytes = [System.IO.File]::ReadAllBytes($candidate)
    $context.Response.ContentType = Get-ContentType $candidate
    $context.Response.ContentLength64 = $bytes.Length
    $context.Response.OutputStream.Write($bytes, 0, $bytes.Length)
    $context.Response.Close()
  }
} finally {
  $listener.Stop()
  $listener.Close()
}
