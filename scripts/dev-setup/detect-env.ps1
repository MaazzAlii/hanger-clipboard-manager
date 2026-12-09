param(
    [switch]$Pretty
)

$ErrorActionPreference = "SilentlyContinue"

function Get-CommandVersion {
    param(
        [string]$Command,
        [string[]]$Args = @("--version")
    )
    $cmdInfo = Get-Command $Command -ErrorAction SilentlyContinue
    if (-not $cmdInfo) {
        return @{
            installed = $false
            path      = $null
            version   = $null
        }
    }
    $output = & $Command @Args 2>&1 | Select-Object -First 1
    return @{
        installed = $true
        path      = $cmdInfo.Source
        version   = if ($output) { "$output".Trim() } else { "unknown" }
    }
}

function Get-VsInfo {
    $vswherePaths = @(
        "${env:ProgramFiles(x86)}\Microsoft Visual Studio\Installer\vswhere.exe",
        "$env:ProgramFiles\Microsoft Visual Studio\Installer\vswhere.exe"
    )
    $vswhere = $vswherePaths | Where-Object { Test-Path $_ } | Select-Object -First 1

    $vsInstalled = $false
    $vsVersion = $null
    $vsPath = $null
    $clPath = $null

    if ($vswhere) {
        $raw = & $vswhere -latest -products * -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property installationPath 2>&1
        if ($raw -and (Test-Path "$raw")) {
            $vsInstalled = $true
            $vsPath = "$raw".Trim()
            $vsVersion = (& $vswhere -latest -products * -property catalog_productDisplayVersion 2>&1 | Select-Object -First 1)
            if ($vsVersion) { $vsVersion = "$vsVersion".Trim() }
            $clCandidate = Get-ChildItem -Path "$vsPath\VC\Tools\MSVC" -Filter "cl.exe" -Recurse -ErrorAction SilentlyContinue | Select-Object -First 1
            if ($clCandidate) { $clPath = $clCandidate.FullName }
        }
    }

    if (-not $clPath) {
        $clCmd = Get-Command "cl.exe" -ErrorAction SilentlyContinue
        if ($clCmd) {
            $clPath = $clCmd.Source
            $vsInstalled = $true
        }
    }

    return @{
        vswherePath   = $vswhere
        installed     = $vsInstalled
        version       = $vsVersion
        installPath   = $vsPath
        clPath        = $clPath
    }
}

function Get-WindowsSdkInfo {
    $sdkRoots = @(
        "HKLM:\SOFTWARE\Microsoft\Windows Kits\Installed Roots",
        "HKLM:\SOFTWARE\WOW6432Node\Microsoft\Windows Kits\Installed Roots"
    )
    foreach ($root in $sdkRoots) {
        if (Test-Path $root) {
            $props = Get-ItemProperty -Path $root -ErrorAction SilentlyContinue
            if ($props.KitsRoot10) {
                $includeDir = Join-Path $props.KitsRoot10 "Include"
                $versions = @()
                if (Test-Path $includeDir) {
                    $versions = Get-ChildItem -Path $includeDir -Directory -ErrorAction SilentlyContinue |
                        Where-Object { $_.Name -match '^\d+\.\d+\.\d+\.\d+$' } |
                        Sort-Object Name -Descending |
                        Select-Object -ExpandProperty Name
                }
                return @{
                    installed = ($versions.Count -gt 0)
                    root      = $props.KitsRoot10
                    version   = if ($versions.Count -gt 0) { $versions[0] } else { $null }
                }
            }
        }
    }
    return @{
        installed = $false
        root      = $null
        version   = $null
    }
}

function Get-WebView2Info {
    $wv2Keys = @(
        "HKLM:\SOFTWARE\WOW6432Node\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}",
        "HKLM:\SOFTWARE\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}",
        "HKCU:\SOFTWARE\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}"
    )
    foreach ($key in $wv2Keys) {
        if (Test-Path $key) {
            $props = Get-ItemProperty -Path $key -ErrorAction SilentlyContinue
            if ($props.pv) {
                return @{
                    installed = $true
                    version   = "$($props.pv)"
                    location  = $key
                }
            }
        }
    }
    return @{
        installed = $false
        version   = $null
        location  = $null
    }
}

function Get-LocalTauriCli {
    $pkgPath = Join-Path (Get-Location) "package.json"
    $tauriBin = Join-Path (Get-Location) "node_modules\.bin\tauri.cmd"
    $declared = $null
    if (Test-Path $pkgPath) {
        try {
            $pkg = Get-Content $pkgPath -Raw | ConvertFrom-Json
            if ($pkg.devDependencies.'@tauri-apps/cli') {
                $declared = $pkg.devDependencies.'@tauri-apps/cli'
            } elseif ($pkg.dependencies.'@tauri-apps/cli') {
                $declared = $pkg.dependencies.'@tauri-apps/cli'
            }
        } catch {}
    }
    $installed = Test-Path $tauriBin
    $version = $null
    if ($installed) {
        $verOut = & $tauriBin --version 2>&1 | Select-Object -First 1
        if ($verOut) { $version = "$verOut".Trim() }
    }
    return @{
        installed       = $installed
        declaredVersion = $declared
        version         = $version
        path            = if ($installed) { $tauriBin } else { $null }
    }
}

$os = Get-CimInstance -ClassName Win32_OperatingSystem -ErrorAction SilentlyContinue
$vsInfo = Get-VsInfo

$result = [ordered]@{
    timestamp = (Get-Date).ToString("o")
    system    = [ordered]@{
        osName       = if ($os) { $os.Caption.Trim() } else { [System.Environment]::OSVersion.VersionString }
        osVersion    = [System.Environment]::OSVersion.Version.ToString()
        architecture = $env:PROCESSOR_ARCHITECTURE
        is64Bit      = [System.Environment]::Is64BitOperatingSystem
    }
    components = [ordered]@{
        node      = Get-CommandVersion -Command "node" -Args @("--version")
        npm       = Get-CommandVersion -Command "npm" -Args @("--version")
        rustc     = Get-CommandVersion -Command "rustc" -Args @("--version")
        rustup    = Get-CommandVersion -Command "rustup" -Args @("--version")
        cargo     = Get-CommandVersion -Command "cargo" -Args @("--version")
        msvc      = $vsInfo
        winSdk    = Get-WindowsSdkInfo
        webview2  = Get-WebView2Info
        tauriCli  = Get-LocalTauriCli
    }
}

if ($Pretty) {
    $result | ConvertTo-Json -Depth 6
} else {
    $result | ConvertTo-Json -Depth 6 -Compress
}
