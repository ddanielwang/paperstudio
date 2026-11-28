# PaperStudio

**Full-paper anchored reading studio for English academic papers — a DeepSeek Harness (DSH) plugin.**

**面向英文学术论文精读的全文锚定工作台 —— DeepSeek Harness（DSH）插件。**

Release `1.0.3` · npm `paperstudio@1.0.3` · License MIT · DSH `>=0.2.2-0 <0.3.0` · [GitHub repository](https://github.com/ddanielwang/paperstudio)

---

## Overview

PaperStudio is a reading workspace for students and researchers working through English academic papers. Local questions often lose the symbols, assumptions and context defined earlier in the paper. PaperStudio solves that by making one rule explicit: **every passage-level request carries the target passage, the locked full-paper anchor, and the accumulated glossary/notation table at the same time.**

The plugin runs inside DeepSeek Harness. It adds a launcher below the chat composer and opens a full-screen workspace with a paper input column, a passage column, and three result tabs: analysis and evidence, glossary and notation, and a structured research notebook.

**中文**

PaperStudio 是面向学生与科研人员的英文学术论文精读工作台。局部提问时，模型很容易丢掉论文前文定义过的符号、假设与背景。PaperStudio 用一条明确规则解决这个问题：**每一次局部请求都同时携带「目标段落 + 已锁定的全文核心档案 + 已积累的术语/符号表」**。

插件运行在 DeepSeek Harness 中：在输入框下方增加一个入口，打开全屏工作台；左栏负责论文与段落输入，右栏有三个标签页——解析与循证、术语与符号、结构化笔记本。

## Features

- **Global paper context.** Import a PDF (text extracted locally) or paste the full paper/Markdown. PaperStudio reads the paper once, builds a compact **Full-Paper Anchor** (core question, method line, key premises) and locks it for the rest of the session.
- **Five passage actions.** Precise Chinese translation with English term pairs, paragraph summary, plain-language intuition (ELI5), term/notation explainer, and a 2–3 question comprehension quiz with hidden answers.
- **Custom questions.** Ask anything about the current passage or the whole paper; the scope is explicit.
- **Find Evidence.** Search the whole paper for a claim and receive a verdict — supported, partially supported, or not stated — with verbatim English quotes, section clues and a Chinese reading. Every quote is checked against the stored paper text; unmatched quotes are flagged and can downgrade the verdict.
- **Glossary & notation tracker.** Symbols and terms are extracted incrementally after each analysis, with manual add/edit/delete and search.
- **Structured notebook.** Turn any AI card into an editable note, tag it, assign a section, filter by tag or section, and export the whole paper — anchor, glossary and notes — as Markdown.
- **Local-first.** Paper text, anchor, glossary, cards and notes live in the browser's `localStorage`; PDF extraction never leaves the machine.

**中文**

- **全文上下文。** 支持 PDF（本地提取文本）或粘贴整篇论文/Markdown。论文只通读一次，生成并锁定精简的**全文核心档案**（核心问题、方法主线、关键前置设定），后续所有请求自动携带。
- **五个局部动作。** 精准翻译（含英文术语对照）、段落总结、通俗直觉解释（ELI5）、专有名词/符号拆解、2–3 道隐藏答案的理解检测题。
- **自定义提问。** 可针对当前段落或整篇论文提问，范围明确。
- **寻找原文依据。** 在整篇论文中检索一个主张，给出「明确支持 / 部分支持 / 原文未提及」的结论，附逐字英文引文、章节线索与中文解读。每条引文都会与本地保存的原文核对；未命中的会被标记，并可能降低结论等级。
- **术语与符号追踪本。** 每次解析后自动增量抽取，支持手动新增、编辑、删除与搜索。
- **结构化笔记本。** 任意 AI 卡片可编辑后归档，支持标签与章节、按标签/章节筛选，并一键导出整篇论文（核心档案 + 术语表 + 笔记）为 Markdown。
- **本地优先。** 论文文本、核心档案、术语表、卡片与笔记保存在浏览器 `localStorage`；PDF 提取全程在本机完成。

## How the context works

1. Import the paper.
2. PaperStudio generates a Full-Paper Anchor and locks it as read-only.
3. Every later request sends the anchor, the target passage and the current glossary together.
4. Cards record what was actually sent (anchor present or not, glossary size, paper length), so the UI never claims context it did not use.

**中文**

1. 载入论文。
2. 自动生成全文核心档案，并以只读方式锁定。
3. 之后每次请求都同时发送核心档案、目标段落和当前术语表。
4. 解析卡片会记录本次实际携带的上下文（是否带档案、术语条数、论文长度），界面不会声称使用了并不存在的上下文。

## Installation

### From npm (recommended)

```sh
dsh plugin --profile <profile> add paperstudio@1.0.3
```

### From GitHub

```sh
dsh plugin --profile <profile> add github:ddanielwang/paperstudio
```

Replace `<profile>` with your DSH profile name (for example `desktop`). The repository ships the built `client.js`, so a git install needs no build step and no build-script allowlist.

### From the Discover index

Add this URL as an index source in DSH: **Plugins → Experimental → Custom plugin indexes → Discover → Manage index sources**.

```
https://fastly.jsdelivr.net/gh/ddanielwang/paperstudio@main/index.json
```

The same index is mirrored at:

```
https://gcore.jsdelivr.net/gh/ddanielwang/paperstudio@main/index.json
https://raw.githubusercontent.com/ddanielwang/paperstudio/main/index.json
https://cdn.jsdelivr.net/gh/ddanielwang/paperstudio@main/index.json
```

The index resolves to npm `paperstudio@1.0.3`; `v1.0.0`–`v1.0.2` are historical releases.

### Offline

Create a tarball and install it on another machine:

```sh
npm pack
dsh plugin --profile <profile> add ./paperstudio-1.0.3.tgz
```

**中文**

### 从 npm 安装（推荐）

```sh
dsh plugin --profile <profile> add paperstudio@1.0.3
```

### 从 GitHub 安装

```sh
dsh plugin --profile <profile> add github:ddanielwang/paperstudio
```

把 `<profile>` 换成你的 DSH profile 名（例如 `desktop`）。仓库已包含构建好的 `client.js`，git 安装不需要额外构建，也不需要放行构建脚本。

### 从 Discover 索引安装

在 DSH 中打开 **Plugins → Experimental → 打开 Custom plugin indexes → Discover → Manage index sources**，添加上面的 `fastly` 地址即可；其余三个是同一索引的镜像。索引解析为 npm `paperstudio@1.0.3`；`v1.0.0`–`v1.0.2` 是历史版本。

### 离线安装

在仓库中执行 `npm pack`，把生成的 `.tgz` 拷到目标机器后用上面的命令安装。

## Quick start

1. Open any Web session and click **PaperStudio 科研精读 / Paper reading studio** below the composer.
2. Click **载入示例论文 / Load sample paper** and wait for the anchor to be locked.
3. The sample passage is prefilled; run **通俗直觉解释 / ELI5**.
4. Enter an evidence claim such as `找到支持 SG-LoRA 比基线方法收敛更快的原文` and click **检索依据 / Find evidence**.
5. Run **生成检测练习题 / Quiz**, answer a question, then reveal the explanation.
6. Switch to **术语与符号 / Glossary** — entries will already be synced; try **增量同步新符号** or edit a row.
7. On any AI card click **编辑并加入笔记 / Edit and save to notebook**, polish the draft, save, then open **结构化笔记 / Notebook** and click **导出整篇 Markdown / Export Markdown**.
8. Refresh the page: paper, anchor, glossary, cards and notes survive.

**中文**

1. 打开任意 Web 会话，点击输入框下方的 **PaperStudio 科研精读 / Paper reading studio**。
2. 点 **载入示例论文 / Load sample paper**，等待核心档案锁定。
3. 示例段落已预填；点 **通俗直觉解释 / ELI5**。
4. 在「寻找原文依据」输入 `找到支持 SG-LoRA 比基线方法收敛更快的原文`，点 **检索依据 / Find evidence**。
5. 点 **生成检测练习题 / Quiz**，先作答，再展开解析。
6. 切到 **术语与符号 / Glossary**：条目已自动同步；可试「增量同步新符号」或直接编辑。
7. 在任意 AI 卡片上点 **编辑并加入笔记 / Edit and save to notebook**，润色后保存；切到 **结构化笔记 / Notebook**，点 **导出整篇 Markdown / Export Markdown**。
8. 刷新页面：论文、核心档案、术语、卡片与笔记都会保留。

## The three tabs

- **Analysis & Evidence** — structured cards for each action, interactive quizzes, and evidence search with verdicts and verified quotes. Each card can be copied, deleted, or edited into a note.
- **Glossary & Notation** — symbol/English term, Chinese meaning, algorithm or physics note, first-seen context, source tag, and manual add/edit/delete/search.
- **Research Notebook** — free notes and archived AI cards, tag and section filters, and Markdown export.

**中文**

- **解析与循证** — 每个动作的结构化卡片、可作答的练习题、带结论与引文核对的原文依据检索。卡片支持复制、删除、编辑后入笔记。
- **术语与符号** — 符号/英文原词、中文含义、算法或物理说明、首次出现语境、来源标记，以及手动新增、编辑、删除与搜索。
- **结构化笔记** — 自由笔记与归档的 AI 卡片，支持标签与章节筛选，并可导出 Markdown。

## Find Evidence: the quote rule

The evidence action is intentionally strict:

- It must return one of three verdicts: **supported**, **partial**, or **absent**.
- Every quote must be copied verbatim from the paper. The Host compares each quote with the stored paper text (normalizing whitespace, quotes and ligatures).
- If no quote can be verified, the verdict is downgraded to **partial** (or **absent** when no quote was returned) and the card explains why.
- The UI marks each quote as **verified** or **unverified**; unverified quotes remain visible but are visually flagged.

This is designed to make fabricated citations obvious rather than silently plausible.

**中文**

「寻找原文依据」刻意做得很严格：

- 结论只能是 **明确支持 / 部分支持 / 原文未提及**。
- 每条引文必须逐字摘自论文；Host 会把引文与本地保存的原文逐字比对（统一空白、引号与连字）。
- 如果没有任何引文通过核对，结论会降级为 **部分支持**（没有返回引文时降级为 **原文未提及**），并在卡片上说明原因。
- 界面会为每条引文标记 **已核对 / 未核对**；未通过的引文仍会显示，但会明显标记。

这样做的目的，是让编造的引用一眼可见，而不是看起来“很像真的”。

## Data, privacy and model calls

- **Local storage.** The workspace is stored in `localStorage` under `paperstudio.workspace.v1`: paper text, anchor, glossary, cards, notes and draft passage. It is not uploaded by the plugin.
- **Model calls.** Each action sends the relevant passage (or the whole paper for whole-paper questions and evidence), the anchor, and the glossary to the model route selected in DSH. There is no additional PaperStudio server.
- **PDF extraction.** Performed locally in the browser. Scanned PDFs and fonts that cannot be mapped to Unicode are reported, and the paste form is opened instead.
- **No telemetry.** The plugin does not include analytics, remote logging or telemetry.
- **Export.** Use the notebook's Markdown export to back up the workspace before clearing site data or replacing a paper.

**中文**

- **本地存储。** 工作区保存在 `localStorage` 的 `paperstudio.workspace.v1`：论文文本、核心档案、术语表、卡片、笔记与段落草稿。插件不会上传这些数据。
- **模型调用。** 每个动作会把相关段落（整篇提问与找依据时为整篇论文）、核心档案与术语表发送到你在 DSH 中选择的模型路由；没有额外的 PaperStudio 服务器。
- **PDF 提取。** 完全在浏览器本地完成。扫描件或无法映射到 Unicode 的字体会被识别，并自动打开“粘贴全文”表单。
- **无遥测。** 插件不包含统计、远程日志或遥测。
- **导出。** 在清除站点数据或替换论文前，请先用笔记本的 Markdown 导出备份。

## Compatibility and limits

- **DSH:** tested on `0.2.2-rc.5`; `engines.dsh` is `>=0.2.2-0 <0.3.0`.
- **Paper size:** up to 200,000 characters of stored paper text. A single model request reads at most about 90,000 characters; longer papers are windowed head/tail and the UI marks it.
- **Passage size:** up to 12,000 characters per analysis.
- **Scanned PDFs:** no OCR. Use the paste form when a PDF has no usable text layer.
- **Model output:** generated content is not guaranteed correct. Evidence quotes are verified, but the analysis and explanations still need human judgment.
- **Workspace scope:** one active paper per browser workspace. Loading a new paper replaces the glossary, cards and notes after an in-app confirmation.
- **Local development copy:** if you also installed the local development bundle `@local/paperstudio`, do not install the Git release into the same profile — both use the patch row id `paperstudio`. Test the release in a clean profile.

**中文**

- **DSH：** 在 `0.2.2-rc.5` 上验证；`engines.dsh` 为 `>=0.2.2-0 <0.3.0`。
- **论文长度：** 保存上限 200,000 字符；单次模型请求最多读取约 90,000 字符，超长论文按首尾窗口截断，界面会标注。
- **段落长度：** 单次分析上限 12,000 字符。
- **扫描版 PDF：** 不做 OCR。PDF 没有可用文本层时，请使用“粘贴全文”。
- **模型输出：** 生成内容不保证正确。引文会核对，但解析与解释仍需人工判断。
- **工作区范围：** 每个浏览器工作区同时只有一篇当前论文。载入新论文会在应用内确认后替换术语表、卡片与笔记。
- **本地开发版冲突：** 如果你已安装本地开发包 `@local/paperstudio`，不要在同一 profile 中再装 Git 发布版——两者都使用 patch row id `paperstudio`。请在干净 profile 中测试发布版。

## Development

### Build the client bundle

```sh
npm install --no-save katex@0.16.22 esbuild@0.25.10
node scripts/build-client.mjs
```

The build writes `client.js`. The runtime has no external npm dependencies; KaTeX is bundled at build time under its MIT license (see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)).

### Project structure

| Path | Purpose (English) | 用途（中文） |
| --- | --- | --- |
| [`index.js`](index.js) | Host half: registers the internal `paperstudio` command, calls the selected model, validates JSON, verifies evidence quotes. | Host 半部：注册内部 `paperstudio` 命令、调用所选模型、校验 JSON、核对引文。 |
| [`src/client.jsx`](src/client.jsx) | Client entry: registers the composer launcher and the chat command row. | Client 入口：注册输入框下方入口与聊天命令状态行。 |
| [`src/views.jsx`](src/views.jsx) | Workspace UI: paper panel, passage panel, three tabs, dialogs. | 工作台 UI：论文面板、段落面板、三个标签页与弹窗。 |
| [`src/studio.jsx`](src/studio.jsx) | State, localStorage, action orchestration, Markdown export. | 状态、localStorage、动作编排与 Markdown 导出。 |
| [`src/pdf-text.js`](src/pdf-text.js) | Dependency-free PDF text extraction (object streams, Flate, ToUnicode CMaps, content streams). | 零依赖 PDF 文本提取（对象流、Flate、ToUnicode CMap、内容流）。 |
| [`src/ui.jsx`](src/ui.jsx) | KaTeX rendering, lightweight Markdown, icons, modal dialog. | KaTeX 渲染、轻量 Markdown、图标与模态弹窗。 |
| [`src/styles.js`](src/styles.js) | Theme-token-only stylesheet. | 仅使用主题 token 的样式表。 |
| [`index.json`](index.json) | Format-1 plugin index for DSH Discover. | 供 DSH Discover 使用的 format-1 插件索引。 |
| [`cordis.patch.yml`](cordis.patch.yml) | Bundle patch that inserts the plugin row. | 插入插件行的 bundle patch。 |
| [`icons/paperstudio.svg`](icons/paperstudio.svg) | Plugin icon and index icon. | 插件图标与索引图标。 |

**中文**

### 构建 client bundle

构建会生成 `client.js`。运行时没有外部 npm 依赖；KaTeX 在构建时打包，遵循其 MIT 许可证（见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)）。

### 项目结构

## Distribution

PaperStudio is distributed as a public GitHub repository and a self-contained format-1 index. There is no official DeepSeek plugin store; DSH's Discover reads indexes, and community directories such as [dsh.so](https://www.dsh.so/) are independent projects.

To list the plugin in a community market, submit the repository URL:

```
https://github.com/ddanielwang/paperstudio
```

Suggested repository topics: `dsh-plugin`, `deepseek-harness`, `paper-reading`, `pdf`, `notes`, `latex`.

**中文**

PaperStudio 以公开 GitHub 仓库 + 自包含的 format-1 索引分发。DeepSeek 没有官方插件商店；DSH Discover 读取索引，dsh.so 等社区目录是独立项目。

如需提交到社区市场，提交上面的仓库地址即可。建议的仓库话题：`dsh-plugin`、`deepseek-harness`、`paper-reading`、`pdf`、`notes`、`latex`。

## Release notes

- **1.0.3** — published to npm as `paperstudio@1.0.3`; bilingual README, standard MIT text, and npm-aligned package metadata.
- **1.0.2** — repository URL corrected to `ddanielwang/paperstudio`; package metadata fixed (explicit SPDX `MIT` in `package.json`, `dsh.bundle` retained, `main` added).
- **Documentation (main)** — README rewritten in English and Chinese; standard MIT license text restored so GitHub detects MIT; the SPDX identifier remains declared in `package.json`.
- **1.0.1** — fixed the repository URL from the initial `paperstudio-dsh` path.
- **1.0.0** — first public release.

**中文**

- **1.0.3** — 发布到 npm 为 `paperstudio@1.0.3`；包含双语 README、标准 MIT 文本，以及与 npm 对齐的包元数据。
- **1.0.2** — 仓库地址修正为 `ddanielwang/paperstudio`；包元数据修复（`package.json` 明确声明 SPDX `MIT`，保留 `dsh.bundle`，补充 `main`）。
- **文档更新（main）** — README 改为中英双语；LICENSE 恢复标准 MIT 文本，确保 GitHub 能识别 MIT；SPDX 标识仍声明在 `package.json`。
- **1.0.1** — 修正初始版本中的 `paperstudio-dsh` 仓库路径。
- **1.0.0** — 首个公开版本。

## License

MIT. The SPDX identifier is declared in [`package.json`](package.json) (`"license": "MIT"`) and the full text is in [`LICENSE`](LICENSE). Third-party notices are in [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md).

**中文**

MIT。SPDX 标识声明在 [`package.json`](package.json)（`"license": "MIT"`），完整文本见 [`LICENSE`](LICENSE)，第三方声明见 [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md)。

## Links / 链接

- [GitHub repository / GitHub 仓库](https://github.com/ddanielwang/paperstudio)
- [Issues / 问题反馈](https://github.com/ddanielwang/paperstudio/issues)
- [Plugin index / 插件索引](index.json)
- [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness)
