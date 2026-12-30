# Puts everything Dolmen needs into this folder: Python, NVIDIA's cuBLAS and a model.
# Run it again to continue a download, repair the folder or add a model.
param([ValidateSet('', 'mistral', 'qwen', 'gemma', 'none')][string]$Model = '', [switch]$NoStart)
. (Join-Path $PSScriptRoot 'common.ps1')

$uv = @{
    Url = 'https://github.com/astral-sh/uv/releases/download/0.13.15/uv-x86_64-pc-windows-msvc.zip'
    Size = 16060919; Sha = 'acd56d3aa1f34368c52f7f5d3230abdf3e17f43247c396c0096821f5219b5c6c'
}
$cublas = @{
    Url = 'https://developer.download.nvidia.com/compute/cuda/redist/libcublas/windows-x86_64/libcublas-windows-x86_64-13.0.2.14-archive.zip'
    Size = 401229263; Sha = 'b03fd06fb14fa33e27fc441433fe74ccee9738b62c62a08d39960cb0ce9f1d14'
}
$models = @(
    @{ Key = 'mistral'; Name = 'Mistral 5 Nano 95B'; Note = (Text 'the largest one for this kind of PC' '이 정도 PC에서 돌릴 수 있는 가장 큰 모델')
       Page = 'jesdga/Mistral-5-Nano-Basalt'; Commit = '3a5683425369909fd2b9cb48fb8793567c6e156b'; File = 'Mistral-5-Nano-Preview-MXFP4.basalt'
       Size = 59214119810; Sha = 'a4112e8130f4ac34979a4e3b41ef93327786e5cb85a8ccc64d8a25a653fcc200' }
    @{ Key = 'qwen'; Name = 'Qwen4 35B A3B'; Note = (Text 'fast everyday use' '빠르게 매일 쓰기')
       Page = 'jesdga/Qwen4-35B-A3B-Basalt'; Commit = 'e986e975935d96b01f491dd9f9bf4ca9dce112d5'; File = 'Qwen4-35B-A3B-NVFP4.basalt'
       Size = 34384266513; Sha = '09bc931b1a7b8e2544fcc2b9d8c567f72e778fd4b4cbad0d7c21f7a74e3d07c0' }
    @{ Key = 'gemma'; Name = 'Gemma 4 26B A4B'; Note = (Text 'small and quick to load' '작고 빨리 켜짐')
       Page = 'jesdga/Gemma-4-Basalt'; Commit = '7e2073bb9cfd8e5cc94765656d95c03668c3b676'; File = 'Gemma-4-26B-A4B-it-NVFP4-F8.basalt'
       Size = 18425226881; Sha = '47b5c5a4fcabee663544a4a6b1f7551bfe780b4925b02b6f1cd0ff5ae8e2db9d' }
)

function Length-Of($file) { if (Test-Path -LiteralPath $file) { (Get-Item -LiteralPath $file).Length } else { 0 } }

# Downloads to FILE.part, goes on where an earlier try stopped, and only keeps a file whose SHA-256 is right.
function Get-Checked($what, $file) {
    if ((Length-Of $file) -eq $what.Size) { return }
    $part = "$file.part"
    $failed = 0
    while (($have = Length-Of $part) -lt $what.Size) {
        & "$env:SystemRoot\System32\curl.exe" --fail --location --connect-timeout 30 --speed-limit 1000 --speed-time 60 --continue-at - --output $part $what.Url
        if ((Length-Of $part) -gt $have) { $failed = 0 } else { $failed++ }
        if ($failed -ge 5) { Stop-Here 'The download stopped. Run Install.cmd again, and it goes on from here.' '다운로드가 멈췄습니다. Install.cmd를 다시 실행하면 이어서 받습니다.' }
        if ((Length-Of $part) -lt $what.Size) { Start-Sleep -Seconds 3 }
    }
    if ($what.Size -gt 5GB) { Say 'Checking the file. This takes a few minutes.' '받은 파일을 확인합니다. 몇 분 걸립니다.' }
    if ((Get-FileHash -LiteralPath $part).Hash -ne $what.Sha) {
        Remove-Item -LiteralPath $part -Force
        Stop-Here 'The downloaded file was damaged and has been removed. Run Install.cmd again.' '받은 파일이 손상되어 지웠습니다. Install.cmd를 다시 실행하세요.'
    }
    Move-Item -LiteralPath $part -Destination $file -Force
}

if (-not (Test-Path -LiteralPath $engine)) {
    Stop-Here 'This is the source code, without the engine. Get the ZIP from https://github.com/KUMAVINI/Dolmen/releases/latest' '이 폴더에는 소스 코드만 있고 엔진이 없습니다. https://github.com/KUMAVINI/Dolmen/releases/latest 에서 ZIP을 받으세요.'
}
$card = Find-Card
$ram = [math]::Round((Get-CimInstance Win32_ComputerSystem).TotalPhysicalMemory / 1GB)
$free = (New-Object IO.DriveInfo ([IO.Path]::GetPathRoot($root))).AvailableFreeSpace

# Everything is asked here, so the rest can run alone.
foreach ($m in $models) {
    $m.Url = "https://huggingface.co/$($m.Page)/resolve/$($m.Commit)/$($m.File)"
    $m.Path = Join-Path $modelDir $m.File
    $m.Here = (Length-Of $m.Path) -eq $m.Size
    $m.Fits = $m.Here -or ($free + (Length-Of "$($m.Path).part") -gt $m.Size + 3GB)
}
Write-Host ''
Write-Host "  Dolmen   $($card.Name) $($card.Memory) GB, RAM $ram GB, $(Text 'free space' '남은 공간') $([math]::Floor($free / 1GB)) GB"
if (-not $Model) {
    $best = if ($ram -ge 30 -and $models[0].Fits) { 1 } elseif ($models[2].Fits) { 3 } else { 4 }
    Write-Host ''
    for ($i = 1; $i -le 3; $i++) {
        $m = $models[$i - 1]
        $state = if ($m.Here) { Text '(already here)' '(이미 있음)' } elseif (-not $m.Fits) { Text '(not enough space)' '(공간 부족)' } elseif ($i -eq $best) { Text '(recommended)' '(추천)' }
        Write-Host ('  {0}  {1,-20} {2,3} GB  {3} {4}' -f $i, $m.Name, [math]::Round($m.Size / 1GB), $m.Note, $state)
    }
    Say '  4  No download          I have a .basalt file' '  4  받지 않음            .basalt 파일이 이미 있음'
    Write-Host ''
    Say 'Models come from Hugging Face, cuBLAS (400 MB) from NVIDIA, each under its own terms:' '모델은 Hugging Face에서, cuBLAS(400MB)는 NVIDIA에서 받으며 각자의 이용 조건을 따릅니다.'
    Write-Host '  https://huggingface.co/jesdga    https://docs.nvidia.com/cuda/eula/'
    Write-Host ''
    do {
        $answer = Read-Host (Text "Which model? (Enter = $best)" "어떤 모델을 받을까요? (Enter = $best)")
        $pick = if ($answer) { $answer -as [int] } else { $best }
        $ok = $pick -ge 1 -and $pick -le 4 -and ($pick -eq 4 -or $models[$pick - 1].Fits)
    } until ($ok)
    $Model = @('mistral', 'qwen', 'gemma', 'none')[$pick - 1]
}
$chosen = $models | Where-Object { $_.Key -eq $Model }
if ($chosen -and -not $chosen.Fits) { Stop-Here "$($chosen.Name) does not fit on this drive." "이 드라이브에 공간이 부족합니다: $($chosen.Name)" }

# The PC stays awake until this window closes.
Add-Type -Namespace Dolmen -Name Power -MemberDefinition '[DllImport("kernel32.dll")] public static extern uint SetThreadExecutionState(uint flags);'
[void][Dolmen.Power]::SetThreadExecutionState([uint32]'0x80000001')

$tools = Join-Path $root '.uv'
New-Item -ItemType Directory -Force -Path $tools, $modelDir | Out-Null

Step '1/3  Python' '1/3  파이썬'
$uvExe = Join-Path $tools 'uv.exe'
if (-not (Test-Path -LiteralPath $uvExe)) {
    $zip = Join-Path $tools 'uv.zip'
    Get-Checked $uv $zip
    Expand-Archive -LiteralPath $zip -DestinationPath $tools -Force
    Remove-Item -LiteralPath $zip -Force
}
# Python and its packages stay in this folder too.
$env:UV_PYTHON_INSTALL_DIR = Join-Path $tools 'python'
$env:UV_CACHE_DIR = Join-Path $tools 'cache'
$env:UV_NO_CONFIG = '1'
Remove-Item Env:UV_PROJECT_ENVIRONMENT, Env:VIRTUAL_ENV -ErrorAction SilentlyContinue
& $uvExe sync --project $root --frozen --no-default-groups --managed-python --python 3.12
if ($LASTEXITCODE -ne 0) { Stop-Here 'Python could not be set up. Check the internet connection and run Install.cmd again.' '파이썬을 준비하지 못했습니다. 인터넷 연결을 확인하고 Install.cmd를 다시 실행하세요.' }
Remove-Item -LiteralPath $env:UV_CACHE_DIR -Recurse -Force -ErrorAction SilentlyContinue

Step '2/3  cuBLAS' '2/3  cuBLAS'
$bin = Join-Path $root 'bin'
$libraries = 'cublas64_13.dll', 'cublasLt64_13.dll'
if ($libraries | Where-Object { -not (Test-Path -LiteralPath (Join-Path $bin $_)) }) {
    $zip = Join-Path $tools 'cublas.zip'
    $unpacked = Join-Path $tools 'cublas'
    Get-Checked $cublas $zip
    New-Item -ItemType Directory -Force -Path $unpacked | Out-Null
    & "$env:SystemRoot\System32\tar.exe" -xf $zip -C $unpacked --strip-components 1
    if ($LASTEXITCODE -ne 0) { Stop-Here 'cuBLAS could not be unpacked. Is the drive full?' 'cuBLAS 압축을 풀지 못했습니다. 드라이브 공간을 확인하세요.' }
    foreach ($name in $libraries) { Move-Item -LiteralPath (Join-Path $unpacked "bin\x64\$name") -Destination $bin -Force }
    Move-Item -LiteralPath (Join-Path $unpacked 'LICENSE') -Destination (Join-Path $bin 'cublas-LICENSE.txt') -Force
    Remove-Item -LiteralPath $unpacked, $zip -Recurse -Force
}
$before = [Console]::OutputEncoding
[Console]::OutputEncoding = New-Object Text.UTF8Encoding $false
$report = (& $engine doctor --json) -join "`n" | ConvertFrom-Json
[Console]::OutputEncoding = $before
# A port in use is no problem: Start.cmd takes the next one.
$problems = @($report.checks | Where-Object { $_.status -eq 'fail' -and $_.id -ne 'port' })
if (-not $report -or $problems) {
    $problems | ForEach-Object { Write-Host ('  ' + $_.message) }
    Stop-Here 'The engine cannot run on this PC yet. See the lines above.' '아직 이 PC에서 엔진을 켤 수 없습니다. 위 내용을 확인하세요.'
}
Say 'The engine is ready.' '엔진 준비가 끝났습니다.'

Step '3/3  Model' '3/3  모델'
if ($chosen) {
    Say "$($chosen.Name). If it is interrupted, run Install.cmd again, and it goes on from there." "$($chosen.Name). 중간에 끊기면 Install.cmd를 다시 실행하세요. 이어서 받습니다."
    Get-Checked $chosen $chosen.Path
}
Write-Host ''
Write-Host (Text 'Installed. Next time, open Start.cmd.' '설치가 끝났습니다. 다음부터는 Start.cmd만 누르면 됩니다.') -ForegroundColor Green
if ($NoStart) { exit 0 }
if (-not $chosen -and -not (Get-ChildItem -LiteralPath $modelDir -Filter '*.basalt' -File)) {
    Say "Put your .basalt file into $modelDir, then open Start.cmd." ".basalt 파일을 $modelDir 폴더에 넣고 Start.cmd를 누르세요."
    Read-Host (Text 'Enter closes this window' 'Enter를 누르면 닫힙니다') | Out-Null
    exit 0
}
[void][Dolmen.Power]::SetThreadExecutionState([uint32]'0x80000000')
if ($chosen) { & (Join-Path $PSScriptRoot 'start.ps1') -Model $chosen.Path } else { & (Join-Path $PSScriptRoot 'start.ps1') }
exit $LASTEXITCODE
