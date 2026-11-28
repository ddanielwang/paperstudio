# PaperStudio｜全能科研论文精读助手

> 面向英文学术论文精读的 DSH Web GUI 工作台：**全文锚定 · 局部精读 · 原文循证 · 术语与符号沉淀 · 结构化笔记**。
> A full-paper anchored reading studio for English academic papers in the DSH Web GUI.

## 安装 / Install

### 从 GitHub 安装（当前发布渠道）

```sh
# 跟随默认分支
dsh plugin --profile desktop add github:ddanielwang/paperstudio

# 固定到 1.0.2 标签，避免后续提交改变安装内容
dsh plugin --profile desktop add github:ddanielwang/paperstudio#v1.0.2
```

把 `desktop` 换成你的 profile 名。git 安装获取的是仓库源码；本仓库已提交构建好的 `client.js`，不需要额外构建步骤，也不需要 allowlist 构建脚本。

### 在 DSH Discover 中添加索引

```
https://cdn.jsdelivr.net/gh/ddanielwang/paperstudio@v1.0.2/index.json
```

如果 `cdn.jsdelivr.net` 在你的网络不可达，改用同一索引的镜像（内容完全一致）：

```
https://fastly.jsdelivr.net/gh/ddanielwang/paperstudio@v1.0.2/index.json
https://gcore.jsdelivr.net/gh/ddanielwang/paperstudio@v1.0.2/index.json
https://raw.githubusercontent.com/ddanielwang/paperstudio/v1.0.2/index.json
```

Plugins → Experimental → 打开 **Custom plugin indexes** → Discover → Manage index sources → 粘贴上面的 URL。

> 请使用 `v1.0.2`。`v1.0.0` 的包元数据指向旧仓库名 `paperstudio-dsh`，已被 1.0.2 取代；不要使用 v1.0.0 的索引地址。

### 离线安装包

```sh
dsh plugin --profile desktop add ./paperstudio-dsh-1.0.2.tgz
```

- 适配范围：DSH `>=0.2.2-0 <0.3.0`（开发与验证版本为 `0.2.2-rc.5`）。
- 许可证：MIT。仓库同时包含 `index.json` 与图标，索引可直接由 jsDelivr 提供。

## 它解决什么问题 / What problem it solves

局部提问时，模型常常丢掉前文定义过的符号、假设和背景，于是回答开始“漂”。PaperStudio 的规则是：**每一次局部解析，都必须同时携带【目标局部段落 + 全文核心档案 + 已有术语/符号表】**。

- **全文核心档案（Full-Paper Anchor）**：载入论文后自动通读全文，生成并锁定「核心问题 · 方法主线 · 关键前置设定」。档案只读，后续所有请求都会带上它。
- **局部精读**：粘贴正在读的段落或公式，一键触发翻译、总结、直觉解释、名词拆解、练习题。
- **原文循证**：在整篇论文中找依据，只接受逐字引用；引文会与本地原文逐字比对，未命中的会显式标记，绝不让模型“编引用”蒙混过关。
- **知识沉淀**：术语/符号表自动增量更新，可手改；AI 输出可编辑后归档进笔记本，按标签/章节整理，一键导出整篇 Markdown。

## 打开方式 / Where to find it

1. 打开任意 Web 会话。
2. 在输入框下方点击 **PaperStudio 科研精读 / Paper reading studio**。
3. 左侧顶部点 **载入示例论文**，或 **上传 PDF / 粘贴全文**。载入后会自动生成并锁定全文核心档案（可能需要 1–3 分钟）。
4. 左侧粘贴正在精读的段落（示例论文会预填一段公式），点击快捷动作。
5. 右侧切换三个标签页：**解析与循证**、**术语与符号**、**结构化笔记**。

## 验收流程 / Acceptance walkthrough

1. **载入示例论文** → 等待“档案已锁定”。
2. 在左栏粘贴/确认示例公式段落（`$$\Delta h_t = ...$$`）。
3. 点 **通俗直觉解释** → 右栏出现结构化卡片，公式正常渲染。
4. 在“寻找原文依据”输入 `找到支持 SG-LoRA 比基线方法收敛更快的原文` → 得到「明确支持」+ 逐字英文引文（带“逐字核对通过”徽标）+ 中文解读。
5. 点 **生成检测练习题** → 2–3 道选择题，先作答/再展开解析。
6. 切到 **术语与符号**：解析后已自动增量同步；也可点“增量同步新符号”或手动新增/编辑/删除。
7. 在任意卡片右上角点 **编辑并加入笔记** → 修改后保存 → 切到 **结构化笔记** → 点 **导出整篇 Markdown**（同时复制到剪贴板）。
8. 刷新页面：论文、档案、术语、卡片、笔记都还在（localStorage）。

## 三个标签页 / The three tabs

| 标签页 | 内容 |
| --- | --- |
| 解析与循证 / Analysis & Evidence | 每个动作的 AI 结构化卡片、练习题交互、原文依据检索结果；卡片支持 LaTeX 渲染、复制 Markdown、删除、编辑并加入笔记。 |
| 术语与符号 / Glossary & Notation | 表格：符号 / 英文原词、中文含义、物理/算法说明、首次出现语境；自动同步 + 手动增删改 + 搜索筛选。 |
| 结构化笔记 / Research Notebook | 新建自由笔记、编辑 AI 归档笔记、标签筛选、按章节整理、导出整篇 Markdown。 |

## 模型调用与数据 / Model calls and data

- 每个动作调用一次当前默认模型路由；**新段落**在解析后还会自动做一次术语增量同步（同一段落只自动同步一次）。
- 发送内容：目标段落（找依据时是整篇论文）、全文核心档案、术语表；不发送本地笔记以外的其他数据。
- 论文全文、核心档案、术语表、卡片与笔记保存在本机浏览器 `localStorage`，键名 `paperstudio.workspace.v1`，不上传服务器。
- PDF 文本提取在浏览器本地完成，不联网。
- 停用插件后入口消失；已保存的数据仍留在浏览器中。

## 已知限制 / Known limitations

- **扫描版 PDF 无法提取**：提取器依赖 PDF 内嵌文本层。若遇到扫描件或字体无法映射，会自动打开“粘贴全文”表单并提示改用粘贴文本。
- PDF 解析与术语同步都可以点“取消”；取消后不会替换当前论文，也不会合并未完成的术语结果。
- 论文全文上限 200,000 字符；单次段落上限 12,000 字符。模型单次最多读取约 90,000 字符（超长论文按首尾窗口截断，界面会显式标注），截断范围内的内容不会进入该次请求。
- 模型输出不保证正确。找依据的引文会在 Host 端与本地原文逐字比对；未匹配的引用会被标黄/降级（如把“明确支持”降为“部分支持”），仍需人工判断。
- 每篇论文只保留一份当前工作区；载入新论文会替换当前术语表、卡片与笔记（会先显示应用内确认，建议先导出 Markdown）。
- “编辑全文”会立即用新全文重建核心档案；重建完成前旧档案标记为“待更新”，重建失败时旧档案仍保留。
- 练习题不判分入库：作答与展开状态只保留在当前页面会话中。

## 开发 / Development

```bash
# 构建工具（仅构建需要，不进入运行时依赖）
npm install --no-save katex@0.16.22 esbuild@0.25.10
node scripts/build-client.mjs
```

- `index.js`：Host 半部，注册内部命令 `paperstudio`，负责模型请求、JSON 校验、引文逐字核对。
- `src/client.jsx`：Client 入口，注册输入框下方入口与聊天里的命令状态行。
- `src/views.jsx`：工作台 UI（左栏输入、右栏三标签页、编辑弹窗）。
- `src/studio.jsx`：状态、localStorage、动作编排与 Markdown 导出。
- `src/pdf-text.js`：零依赖 PDF 文本提取器（对象流 / Flate / ToUnicode CMap / 内容流解析）。
- `src/ui.jsx`：KaTeX 渲染、轻量 Markdown、图标、对话框。
- `client.js`：由 `scripts/build-client.mjs` 生成的浏览器包，已随包提供。

KaTeX 以 MIT 许可随包分发，见 `THIRD_PARTY_NOTICES.md`。
