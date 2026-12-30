# What Install.cmd and Start.cmd share.
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$root = Split-Path -Parent $PSScriptRoot
$engine = Join-Path $root 'bin\basalt.exe'
$python = Join-Path $root '.venv\Scripts\python.exe'
$modelDir = Join-Path $root 'models'
$korean = (Get-UICulture).TwoLetterISOLanguageName -eq 'ko'

function Text($en, $ko) { if ($korean) { $ko } else { $en } }
function Say($en, $ko) { Write-Host (Text $en $ko) }
function Step($en, $ko) { Write-Host ''; Write-Host ('> ' + (Text $en $ko)) -ForegroundColor Cyan }
function Stop-Here($en, $ko) { Write-Host ''; Write-Host (Text $en $ko) -ForegroundColor Yellow; exit 1 }

# The first card this engine runs on: Blackwell, which NVIDIA numbers 12.0.
function Find-Card {
    $smi = Join-Path $env:SystemRoot 'System32\nvidia-smi.exe'
    if (-not (Test-Path -LiteralPath $smi)) {
        Stop-Here 'No NVIDIA driver was found. Dolmen needs an NVIDIA RTX 50 series card.' 'NVIDIA 드라이버가 없습니다. Dolmen에는 NVIDIA RTX 50 시리즈 그래픽카드가 필요합니다.'
    }
    $names = @()
    foreach ($line in @(& $smi '--query-gpu=index,name,driver_version,compute_cap,memory.total' '--format=csv,noheader,nounits')) {
        $f = @($line -split ',' | ForEach-Object { $_.Trim() })
        if ($f.Count -lt 5) { continue }
        $names += $f[1]
        if (($f[3] -as [version]) -lt [version]'12.0') { continue }
        if ([int]($f[2] -split '\.')[0] -lt 580) {
            Stop-Here "The NVIDIA driver $($f[2]) is too old. Install version 580 or newer: https://www.nvidia.com/drivers" "NVIDIA 드라이버가 너무 오래됐습니다($($f[2])). 580 이상을 설치하세요: https://www.nvidia.com/drivers"
        }
        return [pscustomobject]@{ Index = $f[0]; Name = $f[1] -replace '^NVIDIA (GeForce )?', ''; Memory = [math]::Round([int]$f[4] / 1024) }
    }
    $found = $names -join ', '
    Stop-Here "Dolmen needs an NVIDIA RTX 50 series card. Found: $found" "Dolmen에는 NVIDIA RTX 50 시리즈 그래픽카드가 필요합니다. 이 PC: $found"
}
