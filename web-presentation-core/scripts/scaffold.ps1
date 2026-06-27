param(
  [string]$Target = "presentation",
  [string]$Theme = "midnight-press",
  [switch]$ListThemes
)

$ErrorActionPreference = "Stop"

$PackageDir = Resolve-Path (Join-Path $PSScriptRoot "..")
$Templates = Join-Path $PackageDir "templates"
$ThemesDir = Join-Path $PackageDir "themes"

function Get-ThemeMeta([string]$Dir) {
  $metaPath = Join-Path $Dir "theme.json"
  if (-not (Test-Path -LiteralPath $metaPath)) { return $null }
  return Get-Content -Raw -Encoding UTF8 -LiteralPath $metaPath | ConvertFrom-Json
}

if ($ListThemes) {
  Write-Output "Available themes from ${ThemesDir}:"
  Write-Output ""
  Get-ChildItem -LiteralPath $ThemesDir -Directory | ForEach-Object {
    $meta = Get-ThemeMeta $_.FullName
    if ($null -eq $meta) { return }
    "{0,-18} {1}`n  {2}`n" -f $meta.id, $meta.name, $meta.description
  }
  Write-Output "Use -Theme <id> to select one. Default: midnight-press."
  exit 0
}

$ThemeDir = Join-Path $ThemesDir $Theme
$ThemeTokens = Join-Path $ThemeDir "tokens.css"
if (-not (Test-Path -LiteralPath $ThemeTokens)) {
  Write-Error "Theme '$Theme' was not found. Available themes: $((Get-ChildItem -LiteralPath $ThemesDir -Directory | Select-Object -ExpandProperty Name) -join ', ')"
}

if ((Test-Path -LiteralPath $Target) -and ((Get-ChildItem -LiteralPath $Target -Force | Measure-Object).Count -gt 0)) {
  Write-Error "Target directory '$Target' already exists and is not empty."
}

if (-not (Get-Command npm -ErrorAction SilentlyContinue)) {
  Write-Error "npm is required, but it was not found in PATH."
}

$TargetPath = [System.IO.Path]::GetFullPath((Join-Path (Get-Location) $Target))
$TargetParent = Split-Path -Parent $TargetPath
$TargetLeaf = Split-Path -Leaf $TargetPath

Write-Output "> Creating Vite + React + TS project in $TargetPath"
Write-Output "> Theme: $Theme"
Push-Location $TargetParent
try {
  npm create vite@latest $TargetLeaf -- --template react-ts
}
finally {
  Pop-Location
}

Push-Location $TargetPath
try {
  Write-Output "> Installing dependencies..."
  npm install --no-audit --no-fund | Out-Null

  Write-Output "> Replacing default boilerplate with presentation scaffold"
  $removeFiles = @(
    "src/App.tsx",
    "src/App.css",
    "src/main.tsx",
    "src/index.css",
    "src/assets/react.svg",
    "public/vite.svg",
    "README.md"
  )
  foreach ($file in $removeFiles) {
    if (Test-Path -LiteralPath $file) {
      Remove-Item -LiteralPath $file -Force
    }
  }
  if (Test-Path -LiteralPath "src/assets") {
    Remove-Item -LiteralPath "src/assets" -Recurse -Force
  }

  $dirs = @(
    "src/styles",
    "src/hooks",
    "src/components",
    "src/registry",
    "src/chapters/01-example"
  )
  foreach ($dir in $dirs) {
    New-Item -ItemType Directory -Force -Path $dir | Out-Null
  }

  Copy-Item -LiteralPath (Join-Path $Templates "vite.config.ts") -Destination "."
  Copy-Item -LiteralPath (Join-Path $Templates "index.html") -Destination "."

  Copy-Item -LiteralPath (Join-Path $Templates "src/main.tsx") -Destination "src/main.tsx"
  Copy-Item -LiteralPath (Join-Path $Templates "src/App.tsx") -Destination "src/App.tsx"

  Copy-Item -LiteralPath $ThemeTokens -Destination "src/styles/tokens.css"
  Copy-Item -LiteralPath (Join-Path $Templates "src/styles/base.css") -Destination "src/styles/base.css"
  Copy-Item -LiteralPath (Join-Path $Templates "src/styles/animations.css") -Destination "src/styles/animations.css"
  Copy-Item -LiteralPath (Join-Path $Templates "src/styles/fonts.css") -Destination "src/styles/fonts.css"

  Copy-Item -LiteralPath (Join-Path $Templates "src/hooks/useStageScale.ts") -Destination "src/hooks/useStageScale.ts"
  Copy-Item -LiteralPath (Join-Path $Templates "src/hooks/useStepper.ts") -Destination "src/hooks/useStepper.ts"

  Copy-Item -LiteralPath (Join-Path $Templates "src/components/Stage.tsx") -Destination "src/components/Stage.tsx"
  Copy-Item -LiteralPath (Join-Path $Templates "src/components/MaskReveal.tsx") -Destination "src/components/MaskReveal.tsx"
  Copy-Item -LiteralPath (Join-Path $Templates "src/components/ProgressBar.tsx") -Destination "src/components/ProgressBar.tsx"
  Copy-Item -LiteralPath (Join-Path $Templates "src/components/ProgressBar.css") -Destination "src/components/ProgressBar.css"

  Copy-Item -LiteralPath (Join-Path $Templates "src/registry/types.ts") -Destination "src/registry/types.ts"
  Copy-Item -LiteralPath (Join-Path $Templates "src/registry/chapters.ts") -Destination "src/registry/chapters.ts"

  Copy-Item -LiteralPath (Join-Path $Templates "src/chapters/01-example/Example.tsx") -Destination "src/chapters/01-example/Example.tsx"
  Copy-Item -LiteralPath (Join-Path $Templates "src/chapters/01-example/Example.css") -Destination "src/chapters/01-example/Example.css"
  Copy-Item -LiteralPath (Join-Path $Templates "src/chapters/01-example/steps.ts") -Destination "src/chapters/01-example/steps.ts"

  Set-Content -Encoding UTF8 -LiteralPath ".theme" -Value $Theme

  Write-Output "> Running typecheck..."
  npx tsc --noEmit

  Write-Output ""
  Write-Output "Done. Next:"
  Write-Output "  1. cd $TargetPath"
  Write-Output "  2. npm run dev"
  Write-Output ""
  Write-Output "Current theme: $Theme (see .theme)"
  Write-Output ""
  Write-Output "Use: click the stage or press ArrowRight / Space to advance; hover bottom edge for progress."
}
finally {
  Pop-Location
}
