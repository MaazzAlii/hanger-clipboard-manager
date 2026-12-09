param(
    [ValidateSet("rust", "msvc", "webview2", "all")]
    [string]$Component = "all",
    [switch]$Approve
)

$ErrorActionPreference = "Stop"

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$logsDir = Join-Path $scriptDir "logs"
if (-not (Test-Path $logsDir)) {
    New-Item -ItemType Directory -Path $logsDir -Force | Out-Null
}

$logFile = Join-Path $logsDir ("install-" + (Get-Date -Format "yyyyMMdd-HHmmss") + ".log")

function Write-Log {
    param([string]$Message, [string]$Level = "INFO")
    $line = "[{0}] [{1}] {2}" -f (Get-Date -Format "yyyy-MM-dd HH:mm:ss"), $Level, $Message
    Add-Content -Path $logFile -Value $line
    Write-Output $line
}

if (-not $Approve) {
    Write-Log "Installation aborted: -Approve flag is required to download and install system dependencies." "WARN"
    Write-Output "Re-run with -Approve after reviewing what will be installed (Component: $Component)."
    exit 2
}

# Disk space check (require at least 4 GB free on system drive for MSVC/Rust/WebView2)
$sysDrive = $env:SystemDrive.TrimEnd(":")
$driveInfo = Get-PSDrive -Name $sysDrive -ErrorAction SilentlyContinue
if ($driveInfo -and ($driveInfo.Free / 1GB) -lt 4) {
    $freeGb = [math]::Round($driveInfo.Free / 1GB, 2)
    Write-Log "Insufficient disk space on ${sysDrive}: (${freeGb} GB free, need at least 4 GB)." "ERROR"
    exit 1
}

function Test-IsAdmin {
    $identity = [Security.Principal.WindowsIdentity]::GetCurrent()
    $principal = New-Object Security.Principal.WindowsPrincipal($identity)
    return $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
}

function Invoke-VerifiedDownload {
    param(
        [string]$Url,
        [string]$OutFile,
        [string]$Sha256Url = ""
    )
    Write-Log "Downloading $Url -> $OutFile"
    [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
    Invoke-WebRequest -Uri $Url -OutFile $OutFile -UseBasicParsing

    if ($Sha256Url) {
        $resp = Invoke-WebRequest -Uri $Sha256Url -UseBasicParsing
        $rawText = if ($resp.Content -is [byte[]]) { [System.Text.Encoding]::UTF8.GetString($resp.Content) } else { [string]$resp.Content }
        $expectedRaw = $rawText.Trim()
        $expectedHash = ($expectedRaw -split '\s+')[0].ToUpperInvariant()
        $actualHash = (Get-FileHash -Path $OutFile -Algorithm SHA256).Hash.ToUpperInvariant()
        if ($actualHash -ne $expectedHash) {
            Write-Log "SHA-256 mismatch for $OutFile (Expected: $expectedHash, Actual: $actualHash)" "ERROR"
            Remove-Item -Path $OutFile -Force -ErrorAction SilentlyContinue
            throw "SHA-256 verification failed for $OutFile"
        }
        Write-Log "Verified SHA-256 checksum: $actualHash"
        return
    }

    $sig = Get-AuthenticodeSignature -FilePath $OutFile
    if ($sig.Status -ne "Valid") {
        Write-Log "Authenticode signature verification failed for $OutFile (Status: $($sig.Status))" "ERROR"
        Remove-Item -Path $OutFile -Force -ErrorAction SilentlyContinue
        throw "Authenticode signature invalid for $OutFile"
    }
    Write-Log "Verified Authenticode signature: $($sig.SignerCertificate.Subject)"
}

function Install-Rust {
    Write-Log "Starting Rust (rustup) installation..."
    $rustupExe = Join-Path $env:TEMP "rustup-init.exe"
    Invoke-VerifiedDownload -Url "https://static.rust-lang.org/rustup/dist/x86_64-pc-windows-msvc/rustup-init.exe" -OutFile $rustupExe -Sha256Url "https://static.rust-lang.org/rustup/dist/x86_64-pc-windows-msvc/rustup-init.exe.sha256"
    $proc = Start-Process -FilePath $rustupExe -ArgumentList "-y", "--default-toolchain", "stable" -Wait -PassThru -NoNewWindow
    Remove-Item -Path $rustupExe -Force -ErrorAction SilentlyContinue
    if ($proc.ExitCode -ne 0) {
        throw "rustup-init.exe exited with code $($proc.ExitCode)"
    }
    Write-Log "Rust installation completed."
}

function Install-Msvc {
    Write-Log "Starting Visual Studio Build Tools (MSVC + Windows SDK) installation..."
    if (-not (Test-IsAdmin)) {
        Write-Log "MSVC Build Tools requires Administrator privileges (UAC). Requesting elevation..." "WARN"
    }
    $vsExe = Join-Path $env:TEMP "vs_buildtools.exe"
    Invoke-VerifiedDownload -Url "https://aka.ms/vs/17/release/vs_buildtools.exe" -OutFile $vsExe
    $args = @(
        "--quiet", "--wait", "--norestart", "--nocache",
        "--add", "Microsoft.VisualStudio.Workload.VCTools",
        "--includeRecommended"
    )
    $proc = Start-Process -FilePath $vsExe -ArgumentList $args -Verb RunAs -Wait -PassThru
    Remove-Item -Path $vsExe -Force -ErrorAction SilentlyContinue
    if ($proc.ExitCode -ne 0 -and $proc.ExitCode -ne 3010) {
        throw "vs_buildtools.exe exited with code $($proc.ExitCode)"
    }
    Write-Log "MSVC Build Tools installation completed (exit code $($proc.ExitCode))."
}

function Install-WebView2 {
    Write-Log "Starting Microsoft Edge WebView2 Evergreen Runtime installation..."
    $wv2Exe = Join-Path $env:TEMP "MicrosoftEdgeWebview2Setup.exe"
    Invoke-VerifiedDownload -Url "https://go.microsoft.com/fwlink/p/?LinkId=2124703" -OutFile $wv2Exe
    $proc = Start-Process -FilePath $wv2Exe -ArgumentList "/silent", "/install" -Verb RunAs -Wait -PassThru
    Remove-Item -Path $wv2Exe -Force -ErrorAction SilentlyContinue
    if ($proc.ExitCode -ne 0) {
        throw "WebView2 installer exited with code $($proc.ExitCode)"
    }
    Write-Log "WebView2 Runtime installation completed."
}

try {
    Write-Log "=== HangerClipboard Dependency Installer (Component: $Component) ==="
    if ($Component -eq "rust" -or $Component -eq "all") { Install-Rust }
    if ($Component -eq "msvc" -or $Component -eq "all") { Install-Msvc }
    if ($Component -eq "webview2" -or $Component -eq "all") { Install-WebView2 }
    Write-Log "All requested installations completed successfully."
    exit 0
} catch {
    Write-Log "Installation failed: $($_.Exception.Message)" "ERROR"
    exit 1
}
