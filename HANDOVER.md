# TypingTyping · M6 交接文档

> 更新：2026-12-06。新对话先读 [AGENTS.md](AGENTS.md) + 本文件。
> **当前阶段：M6 已实现，待用户验收。** M6 把闯关改成中英各 30 章 × 10 关 = 300 关正式语料；M5 已实现，待用户确认。

## 0. 快照

- 最后提交：`674bee0 M6 功能: 中文语料改为近现代篇目并加英文篇名翻译`（2026-12-06）。
- 本轮提交内容：
  - `src/content/level-texts.json`（新增，553 KB，300 中文 + 300 英文关卡语料）
  - `src/content/levels.ts`（新增，章节分组与按语言取关）
  - `src/content/index.ts`（登记闯关语料、拼音查找表纳入关卡）
  - `src/core/types.ts`（`LevelDefinition` 改为成品文本字段；新增 `LevelChapter`）
  - `src/core/levels.ts`（300 关常量、`LEVEL_CONTENT_ID`、解锁判断）
  - `src/core/levels.test.ts`（重写为 M6 规则测试）
  - `src/core/history.ts` / `stats.ts` / `session.ts`（关卡 contentId 隔离旧 20 关）
  - `src/ui/state/practice-store.ts`（直接使用关卡成品文本与预注音）
  - `src/ui/pages/LevelsPage.tsx`（三入口同排、章节标签、300 关卡片、解锁）
  - `src/ui/pages/PracticePage.tsx`（关卡眉标带序号；无星隐藏下一关）
  - `src/ui/components/ResultOverlay.tsx`（`showSecondary`）
  - `src/styles/practice.css` / `src/styles/drills.css`（三列入口、章节条、卡片标题 / 锁定）
  - `src/content/content.test.ts` / `src/core/session.test.ts` / `src/core/stats.test.ts` 适配
  - `AGENTS.md`（M6 已实现口径与验收清单）
  - `HANDOVER.md`（本文件）
- 验证：`pnpm test` **19 文件 / 261 用例通过**；`pnpm build` 通过。
- 浏览器验收地址：`http://127.0.0.1:5199/`（`pnpm dev --port 5199 --host 127.0.0.1`）。
- 下一步：用户按 M6 验收清单逐条确认；确认后才写 `M6 完成版` 并进入 M7。

## 1. 项目与运行

- 目录 `D:\Scripts\TypingTyping`；产品名 TypingTyping；GitHub `https://github.com/xxx3300/TypingTyping`（Private，`main`）。
- 提交标题以阶段号开头（`M6 功能:` / `M6 修复:` / `M6 文档:`）；验收全过后才写 `M6 完成版`。
- **不要双击** `index.html` / `dist/index.html`（CORS 白屏）；用 `pnpm dev` 或 `pnpm build` + `pnpm preview`。
- `pnpm` / `node` 不在 PATH（AGENTS §13.1）；本机可用 `.tmp-bin/pnpm.cmd` + node 目录加入 PATH。
- 本机 esbuild 清理临时文件可能 `Access is denied`：构建时把 `TEMP` / `TMP` 指到工作区 `.tmp-build` 即可通过。
- 开发语料脚本在 `.tmp-corpus/`（被 `.gitignore` 忽略）；正式数据已生成到 `src/content/level-texts.json`，运行时不需要脚本或网络。

## 2. 完成度

- **M0 ✅** 脚手架、主题、路由、core 单测、Zustand、Dexie 骨架。
- **M1 ✅** 引擎（§5.1）、每秒采样、WPM / 原始 WPM / 准确率 / 一致性 / KPS、§8.3 评级 + §8.3.1 曲线、600 词 + 5 段短文、虚拟滚动、折线、临时结算层。
- **M1.1 ✅** 首页角色 + 气泡、20 关 + 无尽、极简打字页、四工具、半身角色、结算卡片、T 键转场。
- **M2 ✅** 存档 v2、自动保存、历史、PB、结果页、导出 / 导入、清除、左滑删除、星级回填；152 用例。
- **M3 ✅** 中文语料 498 字 + 160 词 + 8 段注音短文；注音管线；汉字 / 拼音双模式；模式不符提示；中文 20 关；四轮 UI 反馈；211 用例。
- **M4 ✅** 7 / 30 / 90 天趋势 + 7 日均、年度热力图、连续天数、中英 PB；229 用例。
- **M5 待验收**：自定义文本替代无尽、多篇管理、当前文本 PB、专项练习（18 组 × 10 篇）、打反检测；266 用例。
- **M6 待验收**：中英各 300 关正式语料、30 章 × 10 关、章节标签、顺序解锁、旧 20 关成绩隔离；261 用例。

## 3. M6 已实现口径

### 3.1 语料

- `src/content/level-texts.json`：`{ zh: LevelDefinition[300], en: LevelDefinition[300] }`，内联 import，无运行时 fetch。
- 中文：全部为近现代散文 / 议论文，无古文。朱自清《春》；鲁迅 13 篇（从百草园到三味书屋、雪、藤野先生、秋夜、风筝、一件小事、孔乙己、药、故乡、祝福、记念刘和珍君、论雷峰塔的倒掉、狂人日记）；毛泽东 16 篇（反对自由主义、纪念白求恩、为人民服务、愚公移山、五四运动、青年运动的方向、关心群众生活注意工作方法、改造我们的学习、整顿党的作风、反对党八股、关于领导方法的若干问题、党委会的工作方法、反对本本主义、中国社会各阶级的分析、星星之火可以燎原、抗日战争胜利后的时局和我们的方针）。
- 英文：30 部 Project Gutenberg 公版书（Pride and Prejudice / Gatsby / Sherlock Holmes / A Christmas Carol / Great Expectations / Jane Eyre / Frankenstein / Dracula / Dorian Gray / The Time Machine / The War of the Worlds / The Invisible Man / Treasure Island / Jekyll and Hyde / Alice / Through the Looking-Glass / The Secret Garden / The Wizard of Oz / Little Women / The Call of the Wild / White Fang / Moby Dick / The Scarlet Letter / The Awakening / Heart of Darkness / The Hound of the Baskervilles / The Railway Children / Anne of Green Gables / A Little Princess / The Wind in the Willows）。
- 每语言 30 章 × 10 关；中文每关 50–100 个汉字、带逐字预注音；英文每关 54–92 词、纯 ASCII、无对话引号。
- 中文标题「春（一）」…「春（十）」；英文短关键词「Pride 1」…，卡片单行省略。
- 长文超过 10 关容量时取开头 900 汉字左右的完整句窗口，再按句界 / 标点分 10 段；`报任安书` 等长文是节选。

### 3.2 章节 / 解锁 / 进度

- `LevelsPage` 顶部三入口同排：新手村 / 自定义文本 / 专项练习；新手村不再占关卡整行。
- 章节标签横向滚动；每个标签显示序号、短标题、本章完成数。
- 关卡卡片显示编号、文本标题、星级；未解锁卡片置灰并显示「未解锁」。
- 解锁：第 1 关永远开放；`isLevelUnlocked(levelId, completed)` 只看 `levelId - 1` 是否完成。完成 = 有星（≥1 星）。
- 进度从 IndexedDB 的历史回填：`bestStarsByLevel(sessions, language, LEVEL_CONTENT_ID)`。
- 旧版 20 关记录没有 `contentId = 'levels-m6-2026-12'`，不参与新关卡星级 / 新关卡 PB；历史记录仍保留。
- 结算层：局太短 / 无星时藏起「下一关」，避免绕过解锁。

### 3.3 数据模型

`LevelDefinition` 新字段：

```ts
id / language / chapterId / chapterTitle / chapterAuthor / chapterSource
title / workTitle? / author / source / text / pinyin?
```

`LevelChapter` 由 `chaptersFor(language)` 按 `chapterId` 分组得到。

## 4. 验收证据

### 4.1 测试 / 构建

- `pnpm test`：**19 文件 / 261 用例通过**。
  - `core/levels.test.ts` 5 例：300 关常量、第 1 关开放、上一关完成才解锁、章节完成数。
  - `content/content.test.ts` 35 例：各 300 关、30 章 × 10、首关「春（一）/ Pride 1」、中文 50–100 字且注音对齐、英文 54–92 词纯 ASCII 无引号、章节连续。
  - `core/session.test.ts`：关卡 `contentId = levels-m6-2026-12`。
  - `core/stats.test.ts`：旧关卡记录不进入新 PB。
- `pnpm build`：typecheck + Vite build 通过；JS 906 kB（语料内联），Vite 仅提示 chunk > 500 kB。

### 4.2 浏览器验收（2026-12-06，`127.0.0.1:5199`）

- 英文关卡页：三入口同排（新手村 / 自定义文本 / 专项练习），30 个章节标签，Pride 章 10 关，标题「Pride 1」…
- 中文关卡页：30 个章节标签，春章 10 关，标题「春（一）」…「春（十）」；第 1 关开放，第 2 关起显示「未解锁」。
- 中文第 1 关拼音模式实测：`春（一）` 53 个汉字、176 字母，输入后 290 字/分、100% 准确；因为自动输入 11 秒完成，结算显示「局太短」且没有「下一关」。
- 注入一条 `levelId: 1, contentId: levels-m6-2026-12, stars: 5` 的 Session 后刷新：关卡页显示 `1/300`、春 1/10、春（一）5 星、春（二）解锁；证明进度回填与解锁正确。
- 英文第 1 关打字页标题实测「Pride 1」，正文从“It is a truth universally acknowledged…”开始。
- 截图：`.tmp-shots/m6b-levels-en.png`、`.tmp-shots/m6b-levels-zh.png`、`.tmp-shots/m6-practice-zh.png`、`.tmp-shots/m6-practice-en.png`（临时目录，未提交）。
- 英文章节标题实测「Pride（傲慢与偏见）」；关卡卡片与打字页只保留「Pride 1」，正文无中文翻译。

### 4.3 已知差异 / 未覆盖

- 自动输入太快导致「局太短」，所以浏览器验收用注入 Session 验证星级 / 解锁；真实用户正常速度完成 >15 秒会正常出星。
- 中文拼音由 pypinyin 开发期生成；现代散文的「地」已按状语助词校正为 `de`，毛泽东文章中的多音字仍需人工抽查。
- 超过 10 关容量的长文只取开头约 900 字的完整句窗口，不是全文；这是为了固定每章 10 关、每关 50–100 字。
- 语料内联让 JS 约 906 kB；后续如继续扩语料，需要评估拆包 / 动态 import 与 `file://` 的兼容（当前遵守内联硬约束）。
- 中文语料按用户要求加入了毛泽东文章；这部分不是公版语料，仅按用户明确要求本地使用。
- M5 仍未在 AGENTS 勾选验收；用户直接要求进入 M6，本轮不擅自把 M5 标成完成。

## 5. 文件地图（本轮）

| 文件 | 作用 |
|---|---|
| `src/content/level-texts.json` | 300 中文 + 300 英文关卡数据（文本 / 注音 / 标题 / 出处） |
| `src/content/levels.ts` | 按语言取关、章节分组、数量自检 |
| `src/core/levels.ts` | 300 关常量、语料版本、新手村文本、解锁判断 |
| `src/core/types.ts` | `LevelDefinition` / `LevelChapter` |
| `src/core/history.ts` | `bestStarsByLevel` 支持 contentId 过滤 |
| `src/core/stats.ts` | 关卡 PB 只认当前语料版本 |
| `src/core/session.ts` | 关卡 Session 写 contentId |
| `src/ui/state/practice-store.ts` | 关卡直接用成品文本与预注音 |
| `src/ui/pages/LevelsPage.tsx` | 三入口同排、章节标签、300 关卡片、解锁 |
| `src/ui/pages/PracticePage.tsx` | 关卡标题 / 序号、无星隐藏下一关 |
| `src/ui/components/ResultOverlay.tsx` | `showSecondary` |
| `src/styles/practice.css` / `drills.css` | 三列入口、章节条、卡片标题 / 锁定 |
| `src/content/content.test.ts` / `core/session.test.ts` / `core/stats.test.ts` | M6 验收测试 |

## 6. 必须保持的规则

- **300 关 × 2**：中英各 30 章 × 10 关，不能退回「单词堆」关卡。
- **每关长度**：中文 50–100 个汉字，英文 50–100 词；长文连续拆关，不出现超长关。
- **中文注音**：每关必须带预注音，`annotateChinese` 数量必须与汉字对齐。
- **卡片标题**：中文显示篇名 + 中文序号；英文短关键词 + 数字，单行省略。
- **入口同排**：新手村 / 自定义文本 / 专项练习在同一行，新手村不再占整行。
- **解锁**：完成上一关（≥1 星）才解锁下一关；局太短不显示下一关。
- **旧成绩隔离**：`LEVEL_CONTENT_ID = 'levels-m6-2026-12'`；旧关卡记录不进新星级 / 新 PB，但历史不删。
- **核心纯净**：`src/core/` 不导入 React / content；正式关卡数据在 `src/content/levels.ts`。
- **内联语料**：继续 `import` JSON，不运行时 fetch。

## 7. 已知限制 / 技术债

- 语料体积 553 KB，打包后 JS 906 kB；扩语料前需评估拆包。
- 超长篇章只取开头窗口，不是全文。
- 拼音为开发期自动生成，毛泽东文章的多音字仍需逐批人工抽查。
- M5 验收项在 AGENTS 仍未勾选。
- 章节标签无搜索 / 跳转，30 章靠横向滚动。
- 导出位置自选仍是 M2 后续增强，未排期。
- M9 才做整个 APPDATA 目录清理与系统保存对话框。

## 8. 下一步

1. 用户按 AGENTS M6 验收清单逐条验收（重点：300 关数据、首关春（一）、三入口同排、章节解锁、旧成绩隔离）。
2. 若有反馈，按 `M6 修复:` 提交；全部通过后再写 `M6 完成版`、勾选 AGENTS 验收项并进入 M7。
3. 建议用真实微软拼音复核中文关卡的注音与上屏判分。
