# Starts the engine with a model of the models folder and opens the chat in the browser.
param([string]$Model)
. (Join-Path $PSScriptRoot 'common.ps1')

if (-not (Test-Path -LiteralPath $python)) { Stop-Here 'Run Install.cmd first.' '먼저 Install.cmd를 실행하세요.' }
& $python -I -c 'pass'
if ($LASTEXITCODE -ne 0) { Stop-Here 'This folder was moved. Run Install.cmd once more.' '폴더 위치가 바뀌었습니다. Install.cmd를 한 번 더 실행하세요.' }
$card = Find-Card

if (-not $Model) {
    $found = @(Get-ChildItem -LiteralPath $modelDir -Filter '*.basalt' -File -ErrorAction SilentlyContinue | Sort-Object Name)
    if (-not $found) { Stop-Here "There is no .basalt file in $modelDir. Install.cmd can download one." "$modelDir 폴더에 .basalt 파일이 없습니다. Install.cmd에서 받을 수 있습니다." }
    $pick = 1
    if ($found.Count -gt 1) {
        Write-Host ''
        for ($i = 0; $i -lt $found.Count; $i++) { Write-Host ('  {0}  {1}' -f ($i + 1), $found[$i].BaseName) }
        do {
            $answer = Read-Host (Text 'Which model? (Enter = 1)' '어떤 모델을 켤까요? (Enter = 1)')
            $pick = if ($answer) { $answer -as [int] } else { 1 }
        } until ($pick -ge 1 -and $pick -le $found.Count)
    }
    $Model = $found[$pick - 1].FullName
}

# The options each kind of model is fastest with. An empty name is a Qwen4 pack.
$kind = & $python -I -X utf8 -c "import json, sys; sys.path.insert(0, sys.argv[1]); from tools.model_file import ModelFile; print(json.loads(ModelFile(sys.argv[2]).read('meta')).get('arch') or 'qwen4exp')" $root $Model
if ($LASTEXITCODE -ne 0) { Stop-Here "This file cannot be read: $Model" "읽을 수 없는 파일입니다: $Model" }
$options = @{ qwen4exp = '--kv', 'int8', '--spec', '32'; gemma4 = '--kv', 'fp8', '--spec', '16' }[$kind]

$port = 8080
while ($port -lt 8100) {
    $probe = New-Object Net.Sockets.TcpListener ([Net.IPAddress]::Loopback, $port)
    try { $probe.Start(); $probe.Stop(); break } catch { $port++ }
}

Step ('Starting ' + [IO.Path]::GetFileNameWithoutExtension($Model)) ('켜는 중: ' + [IO.Path]::GetFileNameWithoutExtension($Model))
Say "The browser opens by itself when the model is loaded: http://127.0.0.1:$port" "모델을 다 읽으면 브라우저가 저절로 열립니다: http://127.0.0.1:$port"
Say 'Keep this window open. Ctrl+C stops the engine.' '이 창은 열어 두세요. 끌 때는 Ctrl+C를 누릅니다.'
Write-Host ''
& $engine serve --model $Model --gpu $card.Index --max-context 32768 --port $port --open @options
exit $LASTEXITCODE
