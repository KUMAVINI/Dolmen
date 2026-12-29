<p align="center"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/kimberlite-banner-dark.svg"><img src="assets/kimberlite-banner-light.svg" alt="Kimberlite: big models up from the deep" width="100%"></picture></p>

<p align="center"><a href="README.md">English</a> · <b>한국어</b></p>

**12GB 그래픽카드와 RAM 32GB인 Windows PC에서 95B 모델을 초당 약 28토큰으로 돌립니다.**

**Kimberlite(킴벌라이트)는 [Basalt](https://github.com/jesdga95/basalt)를 개조한 엔진입니다.** Basalt는 Jesús Gulfo와 기여자들이 만들었고, 코드
대부분이 그분들의 것입니다. Kimberlite는 큰 모델이 Windows에서 RAM과 SSD를 쓰는 방식을 바꿨습니다. 메모리보다 큰 모델을 돌리는 PC를 위한
것입니다. 같은 `.basalt` 파일을 추가 압축 없이 그대로 읽습니다.

이름도 Basalt(현무암)를 따라 지었습니다. 킴벌라이트는 땅속 깊은 곳의 다이아몬드를 지표로 끌어올리는 화산암입니다. 이 엔진은 SSD에 있는 큰
모델의 조각을 끌어올립니다.

> 비공식 버전입니다. Basalt나 Strata 제작자가 만들거나 보증한 것이 아닙니다. [Basalt에서 온 것과 바꾼 것](#basalt에서-온-것)

<p align="center"><img src="assets/demo.gif" alt="Kimberlite 첫 화면에서 답변하는 95B 모델, 실제 속도로 녹화" width="820"></p>
<p align="center"><sub>RTX 5070과 RAM 32GB에서 돌린 Mistral 5 Nano 95B. 빨리 감기 없는 실제 속도입니다. 답변 전에 생각하는 37초는 잘라 냈습니다.</sub></p>

## 얼마나 빠른가

<p align="center"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/speed-ko-dark.svg"><img src="assets/speed-ko-light.svg" alt="95B 모델에서 Basalt와 Kimberlite의 속도와 SSD 읽기 양" width="820"></picture></p>

모든 숫자는 PC 한 대에서 쟀습니다: RTX 5070 12GB, Core i7-12700F, DDR4-3200 32GB, WD Blue SN570 NVMe SSD, Windows 11.
같은 모델 파일, 같은 질문이고 옵션도 두 엔진에 똑같이 줬습니다([6단계](#6-켜기)의 옵션).

| 모델 | 크기 | Basalt 0.12 | Kimberlite | |
|---|---:|---:|---:|---|
| **Mistral 5 Nano 95B** | 55GB | 초당 24.5토큰 | **초당 28.3토큰** | **+15%** |
| Qwen4 35B A3B, 일상 질문 | 32GB | 173 | 179 | 거의 같음, 한국어 +6% |
| Qwen4 35B A3B, 형식이 정해진 글 | 32GB | 612 | **1,001** | **+64%** |
| Gemma 4 26B A4B, 일상 질문 | 17GB | 145 | 141 | 거의 같음 |
| Gemma 4 26B A4B, 형식이 정해진 글 | 17GB | 331 | 326 | 거의 같음 |

<details>
<summary>어떻게 쟀는지, 그리고 이 표에 없는 것</summary>

- **95B:** 조정할 때 쓰지 않은 질문 10개(한국어, 영어, 코드)로 답변 250토큰씩, Basalt와 번갈아 순서도 바꿔 가며 엔진마다 다섯 번
  쟀습니다. 질문별로 평균을 내면 모든 질문에서 Kimberlite가 2~29% 빨랐습니다.
- **RAM이 비어 있어야 합니다.** 다섯 번 비교한 차이는 2~29%였습니다. 남은 RAM이 같은 상태로 시작한 두 번은 모두 17%였습니다. 나머지
  세 번은 남은 RAM이 2GB쯤 달랐습니다. Kimberlite가 적었던 한 번은 2%, 많았던 두 번은 13%와 29%입니다. 표는 다섯 번을 모두 평균 낸
  값입니다.
- **RAM을 더 씁니다.** 95B가 답변하는 동안 남은 RAM은 약 5.5GB였고, Basalt는 6.5GB였습니다.
- **일상 질문:** 질문 18개, 답변 400토큰씩. **형식이 정해진 글:** `basalt-bench`의 `struct` 시험, 한 번씩.
- 긴 글을 읽는 속도는 Basalt와 같습니다.
- 이 PC와 이 세 모델만 시험했습니다. 다른 그래픽카드에서 잰 결과는 이슈로 알려 주세요.

</details>

### RAM 용량에 따라 다릅니다

95B 모델에서 빨라지는 이유는 SSD를 덜 읽기 때문입니다. 그래서 RAM 용량에 따라 효과가 다릅니다.

| RAM | 95B 모델에서 |
|---|---|
| **32GB** | Kimberlite가 노린 환경입니다. 시험한 PC에서 +15%였습니다. |
| **48GB** | SSD에 남는 조각이 적어서 효과도 작아집니다. 재 보지는 않았습니다. |
| **64GB 이상** | 전문가 전체(46GB)가 RAM에 들어갑니다. 이 기능들은 저절로 꺼지고 Basalt처럼 돌아갑니다. 재 보지는 않았습니다. |

RAM과 SSD 기능은 아직 Mistral 5 모델에서만 작동합니다. Qwen4의 길게 이어 쓰기는 RAM 용량과 상관없습니다.

## 무엇이 다른가

MoE 모델은 작은 조각이 많이 모인 모델입니다. 95B 모델은 29개 층마다 전문가(expert)가 512개씩 있고, 토큰 하나에 층마다 10개만 씁니다.
전부를 VRAM 12GB와 RAM 32GB에 담을 수 없어서 일부는 SSD에서 읽어야 하고, 시간은 대부분 여기서 걸립니다.

<p align="center"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/pieces-ko-dark.svg"><img src="assets/pieces-ko-light.svg" alt="95B 모델의 전문가가 있는 곳: 그래픽카드, RAM, SSD" width="820"></picture></p>

- **Windows 파일 캐시를 거치지 않습니다.** Windows는 프로그램이 읽은 것을 따로 한 벌 더 보관해서, 같은 조각이 RAM에 두 번 들어갔습니다.
  Kimberlite는 자기 메모리로 곧장 읽습니다. 답변하는 동안 남은 RAM이 계속 줄던 문제도 없어졌습니다.
- **조각 하나를 한 번에 읽습니다.** 이렇게 읽을 때 Windows는 열려 있는 모델 파일의 읽기를 한 번에 하나씩만 처리합니다. 잘게 나누면
  느려지므로 통째로 읽습니다.
- **RAM을 필요한 층에 더 줍니다.** 앞쪽 층은 뒤쪽 층보다 전문가를 훨씬 자주 바꿉니다. 같은 RAM 안에서 자리를 최대 3.6배까지 더 줍니다.
- **다른 프로그램이 쓸 자리를 남깁니다.** 2GB는 항상 비워 두고, 시작할 때 2GB를 더 남깁니다.
- **Qwen4에서 반복되는 글을 길게 이어 씁니다.** JSON, 표, 파일 고치기처럼 이미 나온 글을 다시 쓸 때, 12GB 그래픽카드에서도 한 번에 최대
  32토큰을 확인합니다. 단어 하나가 바뀌었다고 이어 쓰기가 꺼지지도 않습니다.
- **Qwen4가 한국어도 미리 짐작합니다.** 다음 단어를 짐작하는 목록에 한국어가 거의 없어서 채워 넣었습니다.

모델은 건드리지 않았습니다. 파일에 있는 가중치를 그대로 씁니다.

## Basalt에서 온 것

Kimberlite는 Basalt v0.12.0에서 커밋 6개가 더해진 소스([f3f0a0d](https://github.com/jesdga95/basalt/commit/f3f0a0d9d9c66c4a6e4624ee295224ef11b15c42))로
시작했습니다. Basalt는 [Strata](https://github.com/Niko1221/Strata)에서 시작한 프로젝트입니다.

| 부분 | Basalt에서 온 것 | Kimberlite에서 바꾼 것 |
|---|---|---|
| **엔진** | GPU·CPU 계산 코드, 모든 모델 지원, VRAM·RAM·SSD에 전문가를 나눠 두는 구조, 다음 단어 짐작 | RAM 나누기, SSD 읽기, 길게 이어 쓰기(위에 적은 것들) |
| **모델 파일** | `.basalt` 형식, 변환 도구, Hugging Face에 올라온 모델 파일 | 없음 |
| **서버** | OpenAI·Anthropic API, 설정 | 주소를 열면 우리 화면이 나옵니다. Basalt 콘솔은 `/basalt/`로 옮겼습니다 |
| **웹 화면** | `/basalt/`의 콘솔. 디자인, 기능, 캐릭터까지 원작자가 만든 그대로입니다 | 첫 화면은 새로 만들었고 디자인도 우리 것입니다 |
| **문서** | `docs/` 전체. Basalt라고 적힌 내용은 Kimberlite에도 해당합니다 | 설치 안내와 웹 화면 문서 |
| **이 README** | 설치 단계의 순서 | 글과 그림 |

이 변경이 필요 없거나 Linux, Arm64, 그래픽카드 여러 장을 쓴다면 [Basalt](https://github.com/jesdga95/basalt)를 쓰세요. 그쪽이 원본이고 새 모델도
먼저 들어옵니다. Basalt 콘솔의 하트는 이 프로젝트가 아니라 Basalt 제작자의 후원 페이지로 연결됩니다.

## 사용법

필요한 것:

| | |
|---|---|
| **그래픽카드** | NVIDIA RTX 50 시리즈(Blackwell). 이전 세대는 안 됩니다. |
| **드라이버** | R580 이상 |
| **RAM** | 95B 모델은 32GB |
| **SSD** | NVMe, 95B 모델은 빈 공간 60GB |
| **운영체제** | Windows 10(1903 이상) 또는 11, 64비트 |

### 1. 압축 풀기

[Releases](https://github.com/KUMAVINI/Kimberlite/releases/latest)에서 ZIP을 받아 압축을 풉니다. `bin`과 `serve`가 보이는 폴더를 열고,
빈 곳을 오른쪽 클릭해 **터미널에서 열기**를 누릅니다.

### 2. 파이썬 준비

[uv](https://docs.astral.sh/uv/getting-started/installation/)가 이 폴더 안에서만 쓰는 파이썬을 만들어 줍니다.

```powershell
winget install --id=astral-sh.uv -e
```

터미널을 닫고 같은 폴더에서 다시 연 다음:

```powershell
uv sync
```

### 3. cuBLAS 넣기

NVIDIA 라이브러리라 ZIP에 넣지 않았습니다. CUDA 13 툴킷이 설치돼 있으면 건너뛰세요. 약 400MB를 받습니다.

```powershell
curl.exe -L -o cublas.zip https://developer.download.nvidia.com/compute/cuda/redist/libcublas/windows-x86_64/libcublas-windows-x86_64-13.0.2.14-archive.zip
Expand-Archive cublas.zip cublas
Copy-Item cublas\*\bin\x64\cublas*_13.dll bin
```

### 4. 확인하기

```powershell
.\bin\basalt.exe doctor
```

마지막 줄에 `no problems found`가 나오면 됩니다. FFmpeg 경고는 영상을 읽을 때만 필요한 것이라 무시해도 됩니다.

### 5. 모델 받기

| 모델 | 받는 크기 | 이런 때 |
|---|---:|---|
| Mistral 5 Nano 95B | 55GB | 이 정도 PC에서 돌릴 수 있는 가장 큰 모델 |
| Qwen4 35B A3B | 32GB | 빠르게 매일 쓰기 |
| Gemma 4 26B A4B | 17GB | 작고 빨리 켜짐 |

```powershell
# Mistral 5 Nano 95B
uv tool run --from huggingface-hub hf download jesdga/Mistral-5-Nano-Basalt Mistral-5-Nano-Preview-MXFP4.basalt --local-dir models

# Qwen4 35B A3B
uv tool run --from huggingface-hub hf download jesdga/Qwen4-35B-A3B-Basalt Qwen4-35B-A3B-NVFP4.basalt --local-dir models

# Gemma 4 26B A4B
uv tool run --from huggingface-hub hf download jesdga/Gemma-4-Basalt Gemma-4-26B-A4B-it-NVFP4-F8.basalt --local-dir models
```

### 6. 켜기

```powershell
# Mistral 5 Nano 95B
.\bin\basalt.exe serve --model models\Mistral-5-Nano-Preview-MXFP4.basalt --gpu 0 --max-context 32768

# Qwen4 35B A3B
.\bin\basalt.exe serve --model models\Qwen4-35B-A3B-NVFP4.basalt --gpu 0 --max-context 32768 --kv int8 --spec 32

# Gemma 4 26B A4B
.\bin\basalt.exe serve --model models\Gemma-4-26B-A4B-it-NVFP4-F8.basalt --gpu 0 --max-context 32768 --kv fp8 --spec 16
```

브라우저에서 <http://127.0.0.1:8080>을 열고 대화하면 됩니다. 화면 아래 링크를 누르면 모든 정보와 설정이 있는 Basalt 콘솔이 열립니다. 끌 때는 터미널에서 Ctrl+C를 누릅니다. 다음부터는 이 단계만 하면 됩니다.

**다른 프로그램에서 쓰기:** `http://127.0.0.1:8080/v1`에서 OpenAI API를, 그리고 Anthropic API도 지원합니다. 실행 파일 이름은 `basalt.exe`
그대로라서 Basalt용으로 만든 도구에서도 쓸 수 있습니다. 나머지는 [문서](docs/running.md)(영어)에 있습니다.

## 95B 모델을 잘 쓰는 법

- 켜기 **전에** 게임이나 무거운 브라우저 창을 닫으세요. 엔진은 켜는 순간 비어 있는 RAM을 씁니다.
- 모델은 가장 빠른 NVMe SSD에 두세요. 하드디스크나 USB 드라이브는 너무 느립니다.
- 다른 프로그램이 쓸 RAM이 더 필요하면 `--ram-reserve-mib 6144`를 붙이세요. 대신 답변이 느려집니다.

## 문제가 생기면

| 이런 메시지가 나오면 | 이렇게 하세요 |
|---|---|
| `cuBLAS`가 없다고 나옴 | 3단계를 다시 하세요. `bin`에 `cublas64_13.dll`과 `cublasLt64_13.dll`이 둘 다 있어야 합니다. |
| `RAM low ... request stopped` | 다른 프로그램이 RAM을 가져갔습니다. 그 프로그램을 닫거나, 켜 둔 채로 엔진을 다시 시작하세요. |
| 파이썬 환경이 없다고 나옴 | `pyproject.toml`이 있는 폴더에서 `uv sync`를 실행하세요. |
| 8080 포트를 이미 쓰고 있음 | `--port 8081`을 붙이고 그 주소로 여세요. |
| 그래픽카드 메모리 부족 | 그래픽카드를 쓰는 다른 프로그램을 닫거나 `--max-context`를 줄이세요. |

## 읽을 수 있는 파일

Basalt v0.12.0과 같은 `.basalt` 파일이고, [Basalt가 지원하는 모든 모델](docs/models/index.md)이 대상입니다. 지원하는 모델의 GGUF 파일은
[tools/convert](docs/model-file.md#build-a-pack-from-a-gguf)로 바꿀 수 있습니다. 여기서 시험한 것은 위의 세 모델뿐입니다.

## 직접 빌드하기

Visual Studio 2022(C++ 워크로드)와 CUDA 13 툴킷이 필요합니다.

```powershell
cmake --workflow --preset release
```

위 PC에서 실행된 CPU 테스트는 모두 통과합니다. GPU 테스트 9개는 실패하는데, 고치지 않은 Basalt에서도 같은 9개가 실패합니다.
그래픽카드가 두 장 필요하거나 모델 파일이 없는 테스트는 실행하지 못했습니다. Linux에서는 시험하지 않았습니다.

## 감사와 라이선스

Basalt, Strata와 같은 MIT입니다: [LICENSE](LICENSE), [THIRD_PARTY_LICENSES](THIRD_PARTY_LICENSES).

이 코드의 거의 전부는 Jesús Gulfo와 [Basalt 기여자들](https://github.com/jesdga95/basalt/graphs/contributors)이 만들었습니다.
Basalt는 [Strata](https://github.com/Niko1221/Strata)에서 시작했습니다. 마음에 드셨다면 두 저장소에도 별을 눌러 주세요.

모델은 들어 있지 않으며, 모델마다 라이선스가 따로 있습니다.
