param(
  [string]$ProjectId = "martingale",
  [string]$Voice = "",
  [int]$Rate = 0,
  [int]$PauseMs = 260,
  [string]$CuesPath = ""
)

$ErrorActionPreference = "Stop"
$OutputEncoding = [System.Text.Encoding]::UTF8
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

throw @"
Local Windows System.Speech dubbing is disabled for formal deliverables.

Use the MiniMax API workflow instead:
  npm run generate:dubbing -- --project $ProjectId

For post-processing-only fixes, use the MiniMax script's --rebuild-local mode only when
existing MiniMax/API cue audio is already present locally.
"@
