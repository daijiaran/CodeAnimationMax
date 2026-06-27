# 文章动画切换指南

当前仓库已经保留两套文章动画：

| 动画 id | 来源文章 | 章节位置 | 配音状态 |
|---|---|---|---|
| `martingale` | `Airtical/1.md` | `presentation/src/chapters/` | 已接入 `presentation/public/generated/martingale/timeline.json` |
| `martingale-scalping` | `Airtical/2.md` | `presentation/src/article-animations/martingale-scalping/chapters/` | 已接入 `presentation/public/generated/martingale-scalping/timeline.json` |
| `martingale-scalping-risk` | `Airtical/3.md` | `presentation/src/article-animations/martingale-scalping-risk/chapters/` | 点击演示模式，暂未接入配音 timeline |
| `agentic-skills-demand` | `Airtical/4.md` | `presentation/src/article-animations/agentic-skills-demand/chapters/` | 点击演示模式，暂未接入配音 timeline |

## 运行并切换

```powershell
cd presentation
npm run dev
```

打开旧文章动画：

```text
http://localhost:5173/?article=martingale
```

打开新文章动画：

```text
http://localhost:5173/?article=martingale-scalping
```

打开第 3 篇文章动画：

```text
http://localhost:5173/?article=martingale-scalping-risk
```

打开第 4 篇文章动画：

```text
http://localhost:5173/?article=agentic-skills-demand
```

`article` 也可以换成 `project` 或 `animation`：

```text
http://localhost:5173/?project=martingale-scalping
http://localhost:5173/?project=agentic-skills-demand
http://localhost:5173/?animation=martingale
```

## 修改默认打开的动画

默认动画由 `presentation/src/registry/projects.ts` 里的 `DEFAULT_PROJECT_ID` 控制：

```ts
export const DEFAULT_PROJECT_ID: ProjectId = "agentic-skills-demand";
```

如果希望访问根地址时默认打开其他文章，把它改成对应项目 id，例如：

```ts
export const DEFAULT_PROJECT_ID: ProjectId = "martingale-scalping";
```

## 新增下一篇文章动画

1. 如果用户直接贴来一整篇文章，先保存到根目录 `Airtical/<next-number>.md`。编号按现有数字文件递增，不覆盖旧文章；例如已有 `1.md`、`2.md`、`3.md` 时，新文章保存为 `Airtical/4.md`。

2. 在根目录新增内容包，例如：

```text
article-animations/<new-id>/
  article.md
  script.md
  outline.md
```

3. 在 `presentation/src/article-animations/<new-id>/chapters/` 下按章节建目录，每章保持：

```text
<NN>-<chapter-id>/
  <Chapter>.tsx
  <Chapter>.css
  steps.ts
```

4. 新增一个章节注册文件，例如：

```text
presentation/src/article-animations/<new-id>/chapters.ts
```

5. 在 `presentation/src/registry/projects.ts` 里注册新项目：

```ts
"<new-id>": {
  id: "<new-id>",
  title: "<显示标题>",
  sourceArticle: "Airtical/<n>.md",
  chapters: NEW_CHAPTERS,
}
```

6. 如果生成了配音、字幕和时间轴，放到独立项目目录：

```text
presentation/public/generated/<new-id>/
  narration.mp3
  narration.wav
  storyboard.vtt
  timeline.json
```

然后在 `projects.ts` 中给该项目添加 `timeline`。不要复用别的文章的 `timeline.json`，否则字幕、音频和章节 step 会错位。

## 不覆盖旧动画的约定

- 旧动画 `martingale` 的章节继续留在 `presentation/src/chapters/`。
- 新动画使用独立目录，例如 `presentation/src/article-animations/agentic-skills-demand/`。
- 每个动画使用自己的 localStorage 游标：`presentation-cursor-<project-id>-v2`。
- 配音资产必须按 `<project-id>` 分目录存放。
- 切换动画只改 URL 参数或 `DEFAULT_PROJECT_ID`，不要用复制文件覆盖旧章节。
