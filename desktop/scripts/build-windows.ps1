$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

$vcvars = "${env:ProgramFiles(x86)}\Microsoft Visual Studio\2022\BuildTools\VC\Auxiliary\Build\vcvars64.bat"
if (-not (Test-Path $vcvars)) {
  $vcvars = "${env:ProgramFiles}\Microsoft Visual Studio\2022\Community\VC\Auxiliary\Build\vcvars64.bat"
}
if (-not (Test-Path $vcvars)) {
  throw "MSVC vcvars64.bat not found. Install VS 2022 Build Tools with C++ workload."
}

$env:Path = "$env:USERPROFILE\.cargo\bin;$env:Path"

cmd /c "call `"$vcvars`" && npm run tauri:build"
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

$releaseDir = Join-Path $root "release"
New-Item -ItemType Directory -Force -Path $releaseDir | Out-Null

$candidates = @(
  (Join-Path $root "src-tauri\target\release\lumora.exe"),
  (Join-Path $env:TEMP "cursor-sandbox-cache\*\cargo-target\release\lumora.exe")
)

$exe = Get-ChildItem -Path (Join-Path $root "src-tauri\target\release") -Filter "lumora.exe" -ErrorAction SilentlyContinue |
  Select-Object -First 1
if (-not $exe) {
  $exe = Get-ChildItem -Path "$env:LOCALAPPDATA\Temp\cursor-sandbox-cache" -Recurse -Filter "lumora.exe" -ErrorAction SilentlyContinue |
    Where-Object { $_.FullName -match "release\\lumora\.exe$" } |
    Sort-Object LastWriteTime -Descending |
    Select-Object -First 1
}
if (-not $exe) {
  # fallback old binary name during transition
  $exe = Get-ChildItem -Path (Join-Path $root "src-tauri\target\release") -Filter "daygrid.exe" -ErrorAction SilentlyContinue |
    Select-Object -First 1
}
if (-not $exe) { throw "lumora.exe not found after build" }

Copy-Item -Force $exe.FullName (Join-Path $releaseDir "Lumora.exe")

$setup = Get-ChildItem -Path $exe.DirectoryName -Recurse -Filter "Lumora_*_x64-setup.exe" -ErrorAction SilentlyContinue |
  Sort-Object LastWriteTime -Descending |
  Select-Object -First 1
if (-not $setup) {
  $setup = Get-ChildItem -Path $exe.DirectoryName -Recurse -Filter "Daygrid_*_x64-setup.exe" -ErrorAction SilentlyContinue |
    Sort-Object LastWriteTime -Descending |
    Select-Object -First 1
}
if ($setup) {
  Copy-Item -Force $setup.FullName (Join-Path $releaseDir $setup.Name)
}

Write-Host "Built:"
Get-ChildItem $releaseDir | ForEach-Object { Write-Host " - $($_.FullName)" }
