# -Beta makes a marked test build (BETA / TEST markings all over the app). It is never released
# and gets no latest.json, so it can't end up in the update feed. Releases use the normal build.
param([string]$Notes = "", [switch]$Beta)
$ErrorActionPreference = "Continue"
$root = Split-Path $PSScriptRoot -Parent
$env:PATH = "C:\Users\Administrator\Downloads\winlibs\mingw64\bin;$env:USERPROFILE\.cargo\bin;$env:PATH"
$ver = (Get-Content "$root\src-tauri\tauri.conf.json" -Raw | ConvertFrom-Json).version

Push-Location $root
$env:VITE_MOONY_BETA = if ($Beta) { "1" } else { "" }
# The app is built with MSVC too: Rust programs built with the GNU toolchain get flagged by Windows Defender far more often.
$env:RUSTUP_TOOLCHAIN = "stable-x86_64-pc-windows-msvc"
npx tauri build --target x86_64-pc-windows-msvc
$env:RUSTUP_TOOLCHAIN = ""
$failed = $LASTEXITCODE
$env:VITE_MOONY_BETA = ""
if ($failed) { throw "Moony build failed" }
Pop-Location

# Build the setup with the MSVC toolchain so the WebView2 loader is linked in statically.
# The GNU build imports WebView2Loader.dll, which most PCs do not have, and the setup then fails to start.
Push-Location $PSScriptRoot
$env:MOONY_EXE = "$root\src-tauri\target\x86_64-pc-windows-msvc\release\moony.exe"
cargo +stable-x86_64-pc-windows-msvc build --release --target x86_64-pc-windows-msvc
if ($LASTEXITCODE) { throw "Setup build failed" }
Pop-Location

$out = if ($Beta) { "$root\release2\v$ver\beta" } else { "$root\release2\v$ver" }
New-Item -ItemType Directory -Force $out | Out-Null
$setup = if ($Beta) { "$out\Moony-Setup-$ver-BETA.exe" } else { "$out\Moony-Setup-$ver.exe" }
Copy-Item "$PSScriptRoot\target\x86_64-pc-windows-msvc\release\moony-setup.exe" $setup -Force
$sha = (Get-FileHash $setup -Algorithm SHA256).Hash.ToLower()
$size = (Get-Item $setup).Length
if ($Beta) { "Built BETA test build $setup ($([math]::Round($size / 1MB, 1)) MB). Not for release."; return }
[ordered]@{
  version = $ver
  url = "https://github.com/saintfeeling/moony/releases/download/v$ver/Moony-Setup-$ver.exe"
  sha256 = $sha
  size = $size
  notes = $Notes
} | ConvertTo-Json | ForEach-Object { [IO.File]::WriteAllText("$out\latest.json", $_) }
"Built $setup ($([math]::Round($size / 1MB, 1)) MB, sha256 $sha)"
