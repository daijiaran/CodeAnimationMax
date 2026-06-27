# Web Presentation Core

把文章、口播稿、课程、产品演示或 talk 做成点击驱动的固定舞台网页演示。

这个包提供可复用的网页演示核心框架与制作方法：Vite + React + TypeScript、`desktop_video` / `mobile_video` / `web_only` 硬布局档位、文章动画默认使用 2560×1300 舞台 + 140 字幕预留的视频化画布、全局 chapter/step 游标、主题 token、内容改写、outline 规划和章节开发规范。`mobile_video` 必须是 9:16，核心内容只放在居中的 3:4 内容窗内。旧的 1920×1080 全舞台布局只用于用户明确要求的纯网页演示或内部 demo。

> 本仓库的完整整合流程见根目录 `WORKFLOW.md`。这里是 `web-presentation-core` 包的快速入口。

如果你使用 `@WorkReadme + 原文` 这种包装式入口，请先看根目录 `WorkReadme.md`，它定义了调用边界、原文分隔和落盘规则。
完整配音视频默认必须使用 MiniMax TTS，语速为正常 AI 配音语速的 1.3 倍（`speed = 1.3`）。

## 快速使用

```bash
bash web-presentation-core/scripts/scaffold.sh ./presentation --theme=newsroom
bash web-presentation-core/scripts/scaffold.sh --list-themes
```

Windows PowerShell：

```powershell
.\web-presentation-core\scripts\scaffold.ps1 -Target .\presentation -Theme newsroom
.\web-presentation-core\scripts\scaffold.ps1 -ListThemes
```

生成的 `presentation/` 是普通 Vite + React + TS 项目：

```bash
cd presentation
npm run dev
```

新建文章动画默认使用字幕安全视频化画布，即使当前还没有生成配音或字幕：

```ts
const STAGE = {
  layoutProfile: "desktop_video",
  width: 2560,
  height: 1300,
  fit: "contain",
  captionReserve: 140,
  subtitleSafeBottom: 110,
  subtitleFontSize: 45,
};
```

字幕条必须位于 `.stage-frame` 之外的底部预留区，不能压进舞台或遮挡画面内容。

如果用户明确要求手机端 / TikTok / 竖屏播放，必须切到 `layoutProfile: "mobile_video"`、`width: 1080`、`height: 1920`、`contentWindow: { aspectRatio: "3:4" }`。手机端录制只允许采集画布区域，不得录入浏览器或页面 shell。

## 包含内容

```text
web-presentation-core/
├── SKILL.md
├── scripts/scaffold.sh
├── templates/              # Vite + React + TS 演示骨架
├── themes/                 # 23 套主题 token
└── references/
    ├── SCRIPT-STYLE.md
    ├── OUTLINE-FORMAT.md
    ├── CHAPTER-CRAFT.md
    ├── THEMES.md
    └── EXAMPLES/
```

## 生成项目结构

```text
presentation/
├── src/
│   ├── App.tsx
│   ├── components/
│   ├── hooks/
│   ├── registry/
│   │   ├── chapters.ts
│   │   └── types.ts
│   ├── styles/
│   │   └── tokens.css
│   └── chapters/
│       └── 01-example/
│           ├── Example.tsx
│           ├── Example.css
│           └── steps.ts
└── .theme
```

`steps.ts` 是章节 step 数的唯一真相源：数组长度必须等于该章实际渲染的 step 数。

## 核心工作流

1. 读 `WORKFLOW.md` 确认产物模式：点击驱动网页演示，或继续扩展为配音视频；文章动画布局默认按视频化字幕安全画布制作。
2. 用户直接贴来整篇文章时，先保存到根目录 `Airtical/<next-number>.md`，编号按现有数字文件递增；保存后立刻进入后续工作流。
3. `article.md` / `Airtical/<n>.md`：原始内容，作为画面信息密度来源。
4. `script.md`：按 `references/SCRIPT-STYLE.md` 把原文改成适合讲解的短句节奏。
5. `outline.md`：按 `references/OUTLINE-FORMAT.md` 切章节、切 step、写屏幕内容和信息池。
6. Checkpoint：一次对齐 script / outline / theme / assets / development mode。
7. 选主题：从 `themes/*/theme.json` 里选气质最匹配的一套。
8. 脚手架：用 `scripts/scaffold.sh` 或 `scripts/scaffold.ps1` 生成项目。
9. 逐章开发：每章一个文件夹，包含 `.tsx` / `.css` / `steps.ts`，并按 `references/CHAPTER-CRAFT.md` 自检。

## 运行交互

- 点击舞台空白处 / `ArrowRight` / `Space`：下一步
- `ArrowLeft` / `Backspace`：上一步
- `Home` / `End`：跳到首尾
- 数字键：跳章节
- 鼠标移到底部边缘：显示进度条

## 必读文件

- `SKILL.md`：总流程入口
- `references/SCRIPT-STYLE.md`：文章转讲解稿
- `references/OUTLINE-FORMAT.md`：outline 格式
- `references/CHAPTER-CRAFT.md`：章节实现规范
- `references/THEMES.md`：主题 token 契约
