<p align="center"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/dolmen-banner-dark.svg"><img src="assets/dolmen-banner-light.svg" alt="Dolmen: big models on a small PC" width="100%"></picture></p>

<p align="center"><b>English</b> · <a href="README.ko.md">한국어</a></p>

**A 95B model on a 12 GB graphics card and 32 GB of RAM, on Windows, at about 30 tokens a second.**

**Dolmen is a modified version of [Basalt](https://github.com/jesdga95/basalt)** by Jesús Gulfo and its contributors. Nearly all of
the code is theirs. Dolmen changes how large models use RAM and the SSD on Windows, for PCs whose model is bigger than their memory.
It reads the same `.basalt` files, with no extra compression.

A dolmen is a prehistoric tomb: a huge flat stone that people without machines raised onto a few upright ones. This engine puts big
models on small PCs. That is why the pictures show an engine built like one: a capstone for its head, on finned stone cylinders. Like Basalt and Strata, the name comes from stone. Version 1.0.0 was called Kimberlite.

> Unofficial. Not made or endorsed by the authors of Basalt or Strata. [What comes from Basalt, and what was changed](#built-from-basalt).

<p align="center"><img src="assets/demo.gif" alt="The 95B model answering on Dolmen's first page, recorded at real speed" width="820"></p>
<p align="center"><sub>Mistral 5 Nano 95B on an RTX 5070 with 32 GB of RAM. Real speed, not sped up. The 87 seconds it thought before answering are cut out.<br>This answer came at 39.6 tokens a second. The average over ten questions is 31.9.</sub></p>

## How fast

<p align="center"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/speed-en-dark.svg"><img src="assets/speed-en-light.svg" alt="Speed and SSD reads of Basalt and Dolmen on the 95B model" width="820"></picture></p>

One PC for every number: RTX 5070 12 GB, Core i7-12700F, 32 GB DDR4-3200, WD Blue SN570 NVMe SSD, Windows 11. Same model file,
same questions, and the same options for both engines (the ones [listed below](#by-hand)).

| Model | Size | Basalt 0.12 | Dolmen | |
|---|---:|---:|---:|---|
| **Mistral 5 Nano 95B** | 55 GB | 23.7 tok/s | **31.9 tok/s** | **+35 %** |
| Qwen4 35B A3B, everyday questions | 32 GB | 173 | 179 | about the same, Korean +6 % |
| Qwen4 35B A3B, structured text | 32 GB | 612 | **1,001** | **+64 %** |
| Gemma 4 26B A4B, everyday questions | 17 GB | 145 | 141 | about the same |
| Gemma 4 26B A4B, structured text | 17 GB | 331 | 326 | about the same |

<details>
<summary>How this was measured, and what it does not show</summary>

- **95B:** ten questions (Korean, English, code), 250 tokens each, two runs of each engine with the order swapped. Averaged over the
  runs, Dolmen was faster on every question, by 21 to 50 %.
- **It needs free RAM.** About 28 GB were free when the runs started, except for one run of Basalt that had 26 GB. In the pair that
  started alike it was 32.0 against 23.4 tokens a second. With 26 GB free, Dolmen reached 30.5 on five of the questions. With less,
  both engines are slower.
- **What stays free:** 4.2 to 4.4 GB of RAM while the 95B model answered, 3.6 to 5.1 GB with Basalt.
- **Wait before the answer:** a question of 370 tokens took 7.4 s to read, 10.5 s with Basalt; one of 930 tokens 8.0 and 10.1 s. A text
  of 8,800 tokens took 11.5 s, one second longer than in version 1.0.0. One run each.
- **Qwen4 and Gemma 4** were measured with version 1.0.0. Everyday questions: 18 questions, 400 tokens each. Structured text: the
  `struct` test of `basalt-bench`, once each.
- Only this PC and these three models were tested. Results from other cards are welcome in the issues.

</details>

### How much RAM do you have?

The gain on the 95B model comes from reading less from the SSD, so it depends on your RAM:

| RAM | What to expect with the 95B model |
|---|---|
| **32 GB** | What Dolmen is made for: +35 % on the test PC. |
| **48 GB** | Fewer experts are left on the SSD, so the gain is smaller. Not measured. |
| **64 GB or more** | All experts (46 GB) fit in RAM. These changes switch themselves off and it runs like Basalt. Not measured. |

The RAM and SSD changes work with Mistral 5 models so far. The longer copies on Qwen4 do not depend on RAM.

## What is different

A mixture-of-experts model is made of many small parts. The 95B model has 512 experts in each of 29 layers and uses 10 of them a
layer for each token. All of them together do not fit in 12 GB of VRAM and 32 GB of RAM, so some have to come from the SSD, and that
is where the time goes.

<p align="center"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/pieces-en-dark.svg"><img src="assets/pieces-en-light.svg" alt="Where the experts of the 95B model live: graphics card, RAM and SSD" width="820"></picture></p>

- **Around the Windows file cache.** Windows keeps a copy of everything a program reads, so each expert sat in RAM twice. Dolmen
  reads straight into its own memory, and free RAM no longer drains away while it answers.
- **Several reads at once.** Windows runs such reads one at a time while a program keeps the model file mapped into its memory. Dolmen
  only maps it when RAM is too small to do without, so the SSD can work on several experts together.
- **Short questions read only what they need.** Instead of whole layers, the experts chosen for the question are fetched.
- **RAM goes where it is needed.** The first layers change their experts far more often than the last ones. They get up to 3.6 times
  the places, from the same amount of RAM.
- **More of your RAM for the model.** Dolmen leaves about 4.5 GB alone when it starts, Basalt 8.4 GB. The rest holds experts that would
  otherwise come from the SSD.
- **Long copies on Qwen4.** When an answer repeats text it has seen, like JSON, tables or an edited file, up to 32 tokens are checked at
  once on a 12 GB card, and one changed word no longer switches the copying off.
- **Korean drafting for Qwen4.** The drafter only guessed from a list with almost no Korean words. The list now has them.

None of this touches the model. The weights are the ones in the file.

## Built from Basalt

Dolmen starts from Basalt's source, six commits after v0.12.0 ([f3f0a0d](https://github.com/jesdga95/basalt/commit/f3f0a0d9d9c66c4a6e4624ee295224ef11b15c42)).
Basalt itself started from [Strata](https://github.com/Niko1221/Strata).

| Part | From Basalt | Changed in Dolmen |
|---|---|---|
| **Engine** | The GPU and CPU kernels, all model support, the expert tiers over VRAM, RAM and SSD, the drafting | RAM shares, SSD reads and longer copies, as listed above |
| **Model files** | The `.basalt` format, the conversion tools, and the ready-made packs on Hugging Face | Nothing |
| **Server** | The OpenAI and Anthropic APIs, the configuration | Its address opens our page. Basalt's console moved to `/basalt/` |
| **Web pages** | The console at `/basalt/`, exactly as its author made it: design, functions and mascot | The first page is new and its design is our own |
| **Documentation** | Everything in `docs/`. Where it says Basalt, it holds for Dolmen too | The install guide and the console page |
| **Installation** | The steps by hand | `Install.cmd` and `Start.cmd` do them for you |
| **This README** | The order of the steps by hand | The text and pictures |

If you do not need these changes, or use Linux, Arm64 or several cards, use [Basalt](https://github.com/jesdga95/basalt). It is the original,
and new models arrive there first. The heart in Basalt's console leads to the support page of Basalt's author, not to this project.

## Get started

You need:

| | |
|---|---|
| **Graphics card** | NVIDIA RTX 50 series (Blackwell). Older cards do not work. |
| **Driver** | R580 or newer |
| **RAM** | 32 GB for the 95B model |
| **SSD** | NVMe, with 60 GB free for the 95B model |
| **System** | Windows 10 (1903 or newer) or 11, 64-bit |

### 1. Unpack

Download the ZIP from [Releases](https://github.com/KUMAVINI/Dolmen/releases/latest), right-click it and choose **Extract All**.

### 2. Double-click `Install.cmd`

Pick a model. The installer gets everything else, checks it and opens the chat in your browser.

| Model | Download | Good for |
|---|---:|---|
| Mistral 5 Nano 95B | 55 GB | the largest one for this kind of PC |
| Qwen4 35B A3B | 32 GB | fast everyday use |
| Gemma 4 26B A4B | 17 GB | small and quick to load |

- **It downloads** Python with its packages (60 MB), NVIDIA's cuBLAS (400 MB) and the model. All of it stays in this folder.
- **Interrupted?** Run `Install.cmd` again, and the download goes on where it stopped. Run it again to add another model, too.
- **Already have a `.basalt` file?** Choose 4 and put the file into the `models` folder.
- Windows may warn you, because the file comes from the internet and is not signed. It is plain text: Notepad shows what it does.

### 3. Next time: `Start.cmd`

It loads the model and opens the browser. Ctrl+C in its window stops the engine. To remove Dolmen, delete the folder. Only small log files stay in `%USERPROFILE%\.cache\basalt`.

The link at the bottom of the chat page opens Basalt's console, with every detail and setting.

**Use it from other programs:** it speaks the OpenAI API at `http://127.0.0.1:8080/v1` and the Anthropic API. The program is still called
`basalt.exe`, so tools made for Basalt work with it. Everything else is in the [documentation](docs/running.md).

### By hand

<details>
<summary>The same steps without the installer, and the options for each model</summary>

**1. Python parts.** Open a terminal in the folder that holds `bin` and `serve`.

[uv](https://docs.astral.sh/uv/getting-started/installation/) sets up a private Python inside the folder.

```powershell
winget install --id=astral-sh.uv -e
```

Close the terminal, open it again in the same folder, then:

```powershell
uv sync
```

**2. cuBLAS.** This NVIDIA library is not in the ZIP. Skip this step if the CUDA 13 toolkit is installed. The download is about 400 MB:

```powershell
curl.exe -L -o cublas.zip https://developer.download.nvidia.com/compute/cuda/redist/libcublas/windows-x86_64/libcublas-windows-x86_64-13.0.2.14-archive.zip
Expand-Archive cublas.zip cublas
Copy-Item cublas\*\bin\x64\cublas*_13.dll bin
```

**3. Check**

```powershell
.\bin\basalt.exe doctor
```

It should end with `no problems found`. A warning about FFmpeg only concerns video.

**4. Download a model**

```powershell
# Mistral 5 Nano 95B
uv tool run --from huggingface-hub hf download jesdga/Mistral-5-Nano-Basalt Mistral-5-Nano-Preview-MXFP4.basalt --local-dir models

# Qwen4 35B A3B
uv tool run --from huggingface-hub hf download jesdga/Qwen4-35B-A3B-Basalt Qwen4-35B-A3B-NVFP4.basalt --local-dir models

# Gemma 4 26B A4B
uv tool run --from huggingface-hub hf download jesdga/Gemma-4-Basalt Gemma-4-26B-A4B-it-NVFP4-F8.basalt --local-dir models
```

**5. Start**

```powershell
# Mistral 5 Nano 95B
.\bin\basalt.exe serve --model models\Mistral-5-Nano-Preview-MXFP4.basalt --gpu 0 --max-context 32768

# Qwen4 35B A3B
.\bin\basalt.exe serve --model models\Qwen4-35B-A3B-NVFP4.basalt --gpu 0 --max-context 32768 --kv int8 --spec 32

# Gemma 4 26B A4B
.\bin\basalt.exe serve --model models\Gemma-4-26B-A4B-it-NVFP4-F8.basalt --gpu 0 --max-context 32768 --kv fp8 --spec 16
```

Then open <http://127.0.0.1:8080>.

</details>

## Tips for the 95B model

- Close games and heavy browser windows **before** starting. The engine takes what is free at that moment.
- Keep the model on your fastest NVMe SSD. A hard disk or USB drive is far too slow.
- If you need more room for other programs, add `--ram-reserve-mib 6144`. It answers more slowly then.

## When something goes wrong

| What you see | What to do |
|---|---|
| `cuBLAS` is missing | Run `Install.cmd` again. Both `cublas64_13.dll` and `cublasLt64_13.dll` must be in `bin`. |
| `RAM low ... request stopped` | Another program took the RAM. Close it, or restart the engine while it is open. |
| No Python environment | Run `Install.cmd` again. This also helps after moving the folder. |
| Port 8080 is in use | `Start.cmd` takes the next free one. By hand, add `--port 8081`. |
| Out of memory on the card | Close other programs that use the card, or lower `--max-context`. |

## Files it reads

`.basalt` files, the same ones as Basalt v0.12.0, for [all the models it supports](docs/models/index.md). GGUF files of supported models
can be converted with [tools/convert](docs/model-file.md#build-a-pack-from-a-gguf). Only the three models above were tested here.

## Build

Visual Studio 2022 with the C++ workload and the CUDA 13 toolkit:

```powershell
cmake --workflow --preset release
```

The CPU tests that ran on the PC above pass. Nine GPU tests fail there, and the same nine fail in unmodified Basalt. Tests that
need a second card or a missing model file did not run. Linux was not tested.

## Thanks and licence

MIT, like Basalt and Strata: [LICENSE](LICENSE), [THIRD_PARTY_LICENSES](THIRD_PARTY_LICENSES).

Thank you to Jesús Gulfo and the [Basalt contributors](https://github.com/jesdga95/basalt/graphs/contributors), who wrote nearly all of this
code, and to Niko1221 for [Strata](https://github.com/Niko1221/Strata), where it began. If you like Dolmen, give them a star too.

Models are not included and have their own licences.
