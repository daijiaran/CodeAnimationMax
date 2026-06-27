# `outline.md` 格式 spec

`outline.md` 是开发计划，不是视觉实现说明。它必须人类可读，用户可以直接编辑。

> 阅读本文件后，继续阅读 `CHAPTER-CRAFT.md` 再开始写 outline。

`outline.md` 必须显式声明 `layout_profile`：`desktop_video` / `mobile_video` / `web_only` 之一。未写明时，视为不合格。

## 边界

outline 只规划：

- 章节切分
- 每章 step 数
- 每步屏幕内容
- 每章信息池
- 素材清单

outline 不写：

- 具体动画类型
- CSS / SVG / Canvas 实现手段
- keyframe / duration / easing 数值
- 具体布局代码

最终 step 数以章节实现时的 `steps.ts` 为准。如果实现后和 outline 不一致，回头同步 outline 即可。

## 写 outline 前必读

- `script.md`：决定节奏。按 `---` 切节拍，每节拍通常对应 1 个 step。
- `article.md`：决定画面信息密度。每章从原文抽数字、案例、引用、标签、来源。

## 标准格式

````markdown
# Presentation Outline

> **主题**：`<theme-id>` —— <一句话风格描述>
> **布局档位**：`desktop_video` / `mobile_video` / `web_only`
> **总时长 / 体量**：约 <T> 分钟 / <N> 章 / <M> 步

---

## 1. <chapter-id> — <章节标题>（<S> steps）

**信息池**：
- <类型>：<内容> —— <来源 article §X / Lxx>
- ...

**开发计划**：

- step 1 — <屏幕内容>
- step 2 — <屏幕内容>
- ...

讲解节选：
> <1~3 句节选，对应 script.md>
````

## 字段约定

| 字段 | 规则 |
|---|---|
| `<chapter-id>` | 小写 + 连字符，例如 `coldopen`、`why-good` |
| `<S> steps` | 该章预计 step 总数 |
| 信息池 | 每章至少 3 条，尽量带 article 来源 |
| step 行 | 每步一行，只写屏幕内容，≤ 1 行 |
| 讲解节选 | 可选但推荐，用来对齐本章在讲什么 |
| 布局档位 | 章级不能与 `outline.md` 顶层 `layout_profile` 冲突；`mobile_video` 章节必须围绕中心 `3:4` 内容窗构图 |

## 命名规则速查

| 对象 | 规则 | 示例 |
|---|---|---|
| 章节 id | 小写 + 连字符 | `coldopen`, `why-good` |
| 章节文件夹 | `0N-<id>` | `src/chapters/01-coldopen/` |
| 章节组件 | PascalCase | `Coldopen.tsx`, `WhyGood.tsx` |
| 章节 CSS 类前缀 | 章节缩写，避免跨章冲突 | `.cd-` / `.wg-` / `.mg-` |
| step 真相源 | `steps.ts` | `src/chapters/01-coldopen/steps.ts` |

## 章节切分经验

- 每章 3~8 步。少于 3 步太薄，多于 8 步容易失焦。
- 每章 = 一个聚焦主题。
- 章节边界 = `script.md` 里语气或主题明显变化的位置。
- 信息密集型章节可以放宽到 8~10 步，但要保证每一步有明确屏幕重点。

## 素材清单

outline 末尾按章节列素材：

```markdown
## 素材清单

### 1. coldopen
- ✓ <资源 1 描述>（<已就位路径>）
- ⚠️ <资源 2 描述>（待提供）
```

## 自检

- [ ] 每个 step 都是单一句屏幕内容描述，没有动画 / 实现手段
- [ ] 每章首段都有信息池，且能支撑画面信息密度
- [ ] 章节切分符合每章 3~8 步 / 一章一主题
- [ ] 末尾素材清单分章节列出，状态清楚
- [ ] `script.md`、`outline.md`、主题选择之间没有明显冲突
- [ ] `layout_profile` 已明确，且与章节构图一致
- [ ] 已交给独立 reviewer / subagent 做只读复核，检查章节切分、信息池、素材清单、是否过早写实现细节、是否能让 chapter agent 直接开工

写完后必须让隔离 reviewer 看一眼：chapter agent 是否能立刻开工，同时仍有设计空间？是 = 合格。

如果 reviewer / subagent 无法启动，本 Gate 阻塞；主 Agent 不得用单线程自检替代 outline reviewer。
