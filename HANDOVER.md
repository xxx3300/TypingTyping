# TypingTyping · M2 交接文档

> 更新时间：2026-12-05
> 用途：在新对话中继续 M2 时，先读 [AGENTS.md](AGENTS.md)、[README.md](README.md) 和本文件。
> 当前阶段：**M1.1 已完成（2026-12-05 用户验收通过）**；下一步 M2 存档 + 结果页 + 导出导入，尚未开始。

---

## 0. 当前工作快照（2026-12-05）

- **最后功能提交**：`1737278 M1.1 完成版`；当前 HEAD 为之后的 `M1.1 文档: 记录验收勾选规则`，可在 `git log -1` 查看。
- **进度维护规则**：AGENTS 里已完成项必须 `[x]`；之后在某个阶段新增的功能/修复/规则，必须补进对应阶段的「做」与「验收」并勾选，不能只写在 HANDOVER。
- **提交命名**：后续统一以阶段号开头，例如 `M1.1 功能: ...`、`M1.1 修复: ...`、`M1.1 文档: ...`；M1.1 已验收，本次提交使用 `M1.1 完成版`。此前 4 条历史提交在约定之前，未改写历史。
- **未提交**：无；M1.1 已完成并提交。
- **本次提交内容**：
  - 代码：首页全身角色、结算单列/角色站卡片/五张数据卡/星级主按钮、打字页右侧半身角色与显隐、折线自适应、T 键转场、角色显隐与 PlayfulBubble。
  - 素材：`src/assets/characters/` 优化副本 + 根目录 `角色形象/` 原图。
  - 文档：`AGENTS.md` 与 `HANDOVER.md`。
- **验证状态**：`pnpm test` 115 用例通过；`pnpm build` 通过；preview 在 `http://localhost:5199/`。
- **实测细节**：结算角色底边与卡片上边同为 `y=426`（角色确实站在卡片上方）；打字页角色高 485px、横向 815–1188px，靠右，点中心即可换图；高分/低分气泡均随机出现。
- **本轮回归**：结算气泡按尾巴最小圆环对齐，最小圆环中心 `y=348`，与角色眼睛高度齐平；点击角色换图后页面无滚动条抖动；结算卡片外点击不关闭；「下一关」实测切到第 2 关；空闲时折线横轴为 `0s–5s`，长局才滚到最近 30 秒；T 键转场 900ms + 遮罩 300ms；练习角色悬停提示「主人，讨厌~」；结算 `<` 实测返回 `/levels`；角色右边缘比卡片右边缘内收 48px，头发完整；结算五张卡片为净 WPM / 准确率 / KPS / 用时 / 错误，原始 WPM / 提交字符行和抬头下整行说明已移除，气泡确认使用 `PlayfulBubble`；气泡位于角色左侧（x 464–734，角色 x 754–966）；5 星时「下一关」为 `button--primary` 并自动聚焦，0 星/局太短时「再来一次」为 `button--primary` 并自动聚焦。
- **本轮完成**：
  - 首页换成 4 张全身角色随机切换，站/坐姿态分别配置气泡左右侧；点击角色随机换图 + 换文案；图片交叉淡入。
  - 结算卡片抬头改为 `第1关`；卡片单列，半身角色站在卡片上边缘（底部贴卡片上边），气泡改用与首页相同的 `PlayfulBubble`，放在角色左侧，尾巴最小圆环与眼睛齐平；高分/低分随机鼓励，角色不可点击；点击卡片外不关闭；右上角 `<` 返回闯关页；底部按钮改为「再来一次 / 下一关」；角色右侧留 48px，头发完整。
  - 结算数据改为五张卡片（净 WPM / 准确率 / KPS / 用时 / 错误），删除原始 WPM / 提交字符行，并删除抬头下发整行说明（不再显示「不足 15 秒,本局不评级」或「综合 X 分」）。
  - 结算按钮主色按星级联动：4–5 星「下一关」主题色并聚焦，1–3 星或局太短「再来一次」主题色并聚焦。
  - 结算气泡尾巴最小圆环中心 `y=348`，与角色眼睛齐平；大气泡随之位于头上方。
  - 打字页底部随机半身角色（约 60vh、透明度 0.2、靠右、无气泡、贴底、可点击换图，悬停提示「主人，讨厌~」）；工具栏增加角色显隐按钮；修掉换图时角色动画溢出导致的右侧滚动条抖动。
  - 折线横轴按本局时长自适应（短局 5 秒起，长局最近 30 秒）；T 键转场从 600ms 放慢到 900ms，遮罩淡出 300ms。
  - 原图 `角色形象/` 保留未删；应用副本在 `src/assets/characters/`。
- **下一步**：M1.1 已验收完成，开始 M2。M2 第一步仍是定 `Session` schema（`runKind + levelId`）、PB 口径、导入覆盖策略。
- **新对话注意**：先跑 `git status` 和 `git log -1`，确认工作区干净；M1.1 已完成，直接从 M2 开始，不要回头改 M1.1 的已验收样式。

---

## 1. 项目与仓库

- 项目目录：`D:\Scripts\TypingTyping`
- 产品名：**TypingTyping**
- GitHub：`https://github.com/xxx3300/TypingTyping`（Private，默认分支 `main`）
- 本地 remote：`origin` → `https://github.com/xxx3300/TypingTyping.git`
- Git 作者：`xxx3300 <308093236+xxx3300@users.noreply.github.com>`（GitHub 登录 `xxx3300`，资料名 `yunxie`）
- 提交节奏：**不要每次小改动都提交**；一个里程碑/可验收阶段完成后提交一次；跨天或改动积累过多时可补一次 WIP 提交。
- 交接节奏：**每完成一轮工作都更新本文件**（即使不提交），写清最后提交、未提交文件、已验证内容、下一步。
- 当前代码提交：`01a4052`；本轮 UI 改动尚未提交，详见 §0。

### 运行方式

不要直接双击 `index.html` 或 `dist/index.html`——浏览器会因 Vite 入口/ES module CORS 白屏。

```bash
pnpm dev
# 或
pnpm build
pnpm preview
```

本机 `pnpm` / `node` 不在 PATH，按 AGENTS §13.1 使用内置运行时；受限沙箱下 esbuild 需要放宽权限。当前预览通常跑在：

```
http://localhost:5199/
```

---

## 2. 当前完成度

### M0

脚手架、主题、路由骨架、全局类型、Dexie 骨架。

### M1（核心已完成）

- `applyEvent` 纯函数引擎：首次字符计时、10 秒空闲暂停、退格保留历史、严格模式、大小写/标点严格、超长输入计错、每秒采样。
- 指标：净 WPM、原始 WPM、准确率、一致性（钳制 0–100）、KPS。
- 评级：§8.3 九条校准样例、§8.3.1 关卡曲线、严格度参数、第 1 关 5 星。
- 600 英文词 + 5 段自写短文。
- 文本虚拟滚动、实时 SVG 折线、临时结算层、逐字着色、严格模式、空转暂停。
- 测试：**10 个测试文件 / 115 用例全部通过**（`pnpm test`）。

### M1.1（2026-12-05 用户验收通过 ✅）

- 首页：居中大号 `TypingTyping`；**4 张全身角色**（2 站 2 坐）随机切换，角色下缘贴语言卡上边框；气泡按角色姿态配置左右侧，尾巴朝角色；英文/中文语言卡；结果/统计小入口；设置齿轮。
  - 气泡按 6 条预设文案循环：单条显示 60 秒 → 淡出 320ms → 隐藏 3.6 秒 → 下一条；每次出现时小空心圆环、中空心圆环、大文本框按 0 / 110 / 220ms 延迟从下往上弹出，大文本框的外框再用 720ms 手绘式描出，最大气泡显示文本。
  - 气泡视觉：SVG 手绘感椭圆外框、奶油纸色填充、墨色描边、细曲线尾巴 + 两个空心圆环、文字居中并轻微倾斜；字体走 `--font-playful`（YouYuan / 幼圆，回退方正舒体、Comic Sans MS），不是正文的宋体/雅黑。
  - 点击全身角色（`.home__character`，按钮）随机换图和文案，隐藏中也立即出现，重播三段弹出动画并把 60 秒计时重置；按钮 `aria-label="换一句小玩偶的话"`，悬停提示“主人，讨厌~”，键盘可聚焦触发。
  - 气泡文案在 `HomePage.tsx` 的 `MASCOT_LINES` 里用 `\n` 手动断成两行，CSS `white-space: pre-line` 渲染；**不用句号收尾**，用省略号/颜文字，包含“主人，我好想让你练习一下呀……”这类调皮口吻。
  - 角色图片用 `CrossfadeImage` 交叉淡入，切换有 380ms 过渡。
- 中文入口标 M3、禁用。
- 英文 → 关卡页：20 个固定 seed 的生成式关卡 + 无尽模式（1200 词随机流）。
- 打字页：大语料、右上四个图标（重新开始 / 严格模式 / 角色显隐 / 设置）、四项指标位置不变、底部折线保留；无档位/说明/页脚。
- 打字页底部随机半身角色：约 60vh、透明度 0.2、无气泡、靠右、在语料/折线下方、贴页面底部；点击随机换图，悬停提示「主人，讨厌~」；角色显隐按钮控制展示；换图动画不再向下溢出让滚动条闪现。
- 结算卡片：抬头只显示 `第1关`（`shownMode.replace(/\s/g, '')`）；卡片单列，半身角色站在卡片上边缘（底部贴卡片上边），气泡复用首页 `PlayfulBubble`，放在角色左侧，尾巴最小圆环与眼睛齐平；高分/低分随机鼓励，角色不可点击更换；点击卡片外不关闭；右上角 `<` 返回闯关页；底部「再来一次 / 下一关」；角色右侧留 48px，头发完整。
- 结算指标为五张卡片：净 WPM / 准确率 / KPS / 用时 / 错误；已删除原始 WPM、提交字符数行，并删除抬头下整行说明（含「不足 15 秒」和「综合 X 分」）。
- 结算按钮主色按星级：4–5 星「下一关」主题色并聚焦，1–3 星或局太短「再来一次」主题色并聚焦。
- 折线横轴按本局时长自适应，短局不再固定 30 秒；T 键转场放慢到约 1.2 秒。
- 关卡星级只在内存（`levelStars`），刷新即丢。
- 关卡页 → 打字页按键转场：中央 `T` 键按下 → 放大铺满 → 切页 → 打字内容从中心渐显。
- 返回：打字页返回箭头与结算层「返回闯关页」都回关卡页；「重新开始」重开当前文本。
- 结算层：`再来一次 / 下一关`（无尽为 `换一组`），临时、不落库；点击卡片外不关闭，右上角 `<` 返回闯关页。
- 常规页面只做 220ms 渐显；reduced-motion 直接切页。
- 角色素材：原图 `角色形象/` 在项目根目录保留；应用副本 `src/assets/characters/full|half` 由 Vite import，原图不要删。角色清单/气泡侧配置在 `src/ui/characters.ts`。

### 当前验收状态

- **M1.1：2026-12-05 用户验收通过，已完成。**
- `pnpm test`：通过（115 用例）。
- `pnpm build`：通过，`dist/` 使用相对路径 `./assets/`。
- 视觉/交互已在本地 preview 实测：
  - 首页 4 个全身姿势的气泡左右/尾巴镜像；点击换图换文案。
  - 结算单列卡片、角色站卡片上边缘、五张数据卡、与首页同款气泡；抬头 `第1关`。
  - 打字页右侧半身角色点击换图、工具栏显隐按钮可隐藏/显示。

---

## 3. 关键文件地图

| 文件 | 作用 |
|---|---|
| `src/core/types.ts` | 领域类型、引擎/采样/评级类型、`PracticeConfig`、`PracticeRun` |
| `src/core/engine.ts` | `applyEvent` 状态机；§5.1 全部口径 |
| `src/core/metrics.ts` | WPM/准确率/一致性/KPS |
| `src/core/rating.ts` | §8.3 / §8.3.1 星级与关卡曲线 |
| `src/core/levels.ts` | 20 关词数、固定 seed、关卡/无尽目标生成 |
| `src/core/sampling.ts` | 洗牌袋抽词、目标构建 |
| `src/core/lines.ts` | 虚拟滚动换行 |
| `src/core/rng.ts` | mulberry32 固定随机源 |
| `src/content/en-words.json` | 600 英文词（200 常用 + 400 次常用） |
| `src/content/en-texts.json` | 5 段自写短文 |
| `src/storage/db.ts` | Dexie、`SCHEMA_VERSION=1`、sessions/meta 表 |
| `src/storage/prefs.ts` | localStorage：主题、strict |
| `src/ui/router.tsx` | hash 路由：`/` `/levels` `/practice` `/result` `/stats` `/settings` |
| `src/ui/App.tsx` | 按路由渲染 + KeyTransitionHost |
| `src/ui/pages/HomePage.tsx` | 首页、4 张全身角色随机切换、姿态气泡、语言卡、结果/统计入口 |
| `src/ui/pages/LevelsPage.tsx` | 20 关 + 无尽 + 星级回显 |
| `src/ui/pages/PracticePage.tsx` | 打字页、指标、工具栏、底部半身角色、结算层 |
| `src/ui/pages/ResultPage.tsx` | **M2 要替换的占位页** |
| `src/ui/pages/StatsPage.tsx` | M4 占位 |
| `src/ui/pages/SettingsPage.tsx` | 主题；数据入口仍禁用；M2 启用 |
| `src/ui/characters.ts` | 全身/半身素材清单、姿态气泡配置、随机与鼓励语文案 |
| `src/ui/state/practice-store.ts` | 当前局、目标、引擎、levelStars、`companionVisible`、toast |
| `src/ui/state/key-transition-store.ts` | 关卡→打字按键转场请求 |
| `src/ui/components/KeyTransitionHost.tsx` | T 键转场动画与导航 |
| `src/ui/components/CrossfadeImage.tsx` | 角色图片 380ms 交叉淡入 |
| `src/ui/components/PlayfulBubble.tsx` | 首页 / 结算共用的手绘气泡（奶油纸 + 墨线 + 圆环尾巴） |
| `src/ui/components/PracticeToolbar.tsx` | 重新开始 / 严格 / 角色显隐 / 设置四个按钮 |
| `src/ui/components/TypingArea.tsx` | 6 行可视虚拟滚动 |
| `src/ui/components/SpeedChart.tsx` | 手写 SVG 折线 |
| `src/ui/components/ResultOverlay.tsx` | 临时结算层 + 右半边半身角色 + 随机鼓励气泡 |
| `src/styles/practice.css` | 首页、关卡、打字、折线、结算、按键转场 |
| `src/assets/characters/` | 裁剪后的应用 WebP 副本；原图映射见 `README.md` |
| `角色形象/` | 用户原图，保留不删（根目录） |

`参考界面/`、`.tmp-shots/`、`角色形象/` 目前都在工作区；`参考界面/` 和 `.tmp-shots/` 已 gitignore，`角色形象/` 原图保留不删。参考图里的角色/气泡样式在 `参考界面/屏幕截图 2026-12-04 125553.png`。

角色素材说明：原图在根目录 `角色形象/`；应用只 import `src/assets/characters/full|half` 下的裁剪 WebP。新增/替换图时更新 `src/ui/characters.ts` 的 `bubbleSide` / `bubbleTop` / `aspect`，不要只改文件名。

---

## 4. 必须保持的规则

### 引擎口径

`src/core/engine.ts` 已按 AGENTS §5.1 实现，不要为了 UI 方便改口径：

- 第一个字符键才计时；
- 连续 10 秒无输入暂停，暂停不计 `durationMs` / KPS / 一致性；
- 默认打错光标继续前进并标红；严格模式不前进；
- 退格不抹除历史错误；
- 大小写/标点严格；
- 净 WPM 用最终文本正确字符；原始 WPM 用历史提交；
- 超长输入计错误按键，光标不前进；
- 每秒采样，暂停段无空档。

### 指标与评级

- 一致性：每秒速度序列的 `100 × (1 − 标准差 ÷ 均值)`，0–100，样本 <10 秒为 `—`。
- 评级校准表在 `src/core/rating.test.ts`，改任何参数前必须先让九条样例继续通过。
- 第 1 关：有评级时固定 5 星。
- 自由练习/无尽：`levelIndex = null`，速度满分线 100。

### 目录边界

- `core/` 不碰 DOM/存储/React。
- `storage/` 是唯一允许 `localStorage` / `indexedDB` 的地方。
- `ui/` 不放业务规则。
- 所有语料 `import` 内联，不 `fetch()` 本地文件。

---

## 5. M2 目标（来自 AGENTS）

**做**：Dexie 存 Session、结果页、历史列表、导出/导入 JSON、清除应用数据（网页版范围）、schema 迁移机制。

**验收**：

- [ ] 结算后刷新页面，历史列表仍在
- [ ] 结果页四项指标与练习中实时值完全一致
- [ ] 导出为单个 JSON；导入后完整还原（含 PB）
- [ ] 「清除本机练习数据」可用，二次确认并显示将删除的数据量
- [ ] 清除入口下方以灰色小字常驻显示数据存放位置（网页阶段显示「浏览器本地存储（IndexedDB）」），仅展示不可交互
- [ ] `SCHEMA_VERSION` 有升级路径与迁移单测
- [ ] `pnpm test` / `pnpm build` 通过

---

## 6. M2 开工前必须先定的数据模型

### 6.1 当前 `Session` 已经和 M1.1 不匹配

`src/core/types.ts` 里的 `Session.mode` 是旧的 `PracticeMode`（words/time/text），但 M1.1 的入口已经是：

- `level`（带 `levelId`）
- `endless`

建议改成：

```ts
type RunKind = 'level' | 'endless';

interface Session {
  id: string;
  startedAt: number;
  language: 'en' | 'zh';
  runKind: RunKind;
  levelId?: number;        // runKind === 'level'
  durationMs: number;
  textLength: number;
  correctChars: number;
  incorrectChars: number;
  wpm: number;
  rawWpm: number;
  accuracy: number;
  consistency: number;
  kps: number;
  errorsByKey: Record<string, number>;
  contentId?: string;
  stars?: StarRating;
  score?: number;
  samples?: SamplePoint[]; // 可选:结果页画节奏折线/M4 用
}
```

注意：

- `wpm` 对英文是 WPM、中文是 CPM，沿用 AGENTS §8 的口径。
- `stars`/`score` 可以由 `computeRating` 从指标重算；存起来能避免历史页重复算，但必须保证导入 JSON 时校验或重算。
- `errorsByKey` 目前 M1 还没有填充。M2 如果结果页不做逐键，可以先留空；M4 再补。
- 如果 `Session` 改名/改字段，`src/storage/db.ts` 的索引、导出校验、导入恢复都要同步。

### 6.2 数据库版本

当前 `SCHEMA_VERSION = 1`，表：

```ts
sessions: 'id, startedAt, [language+mode]',
meta: 'key'
```

M2 需要：

- 升级到新版本（例如 2），改索引为 `[language+runKind]`、`[runKind+levelId]`（Dexie 复合索引语法）。
- 写 `upgrade()` 迁移；即使 M1 没真正写入过 sessions，也要有可测试的迁移路径。
- 推荐加 `fake-indexeddb` 作为 **devDependency** 做真实 Dexie 迁移测试；如果不想加依赖，至少把「旧记录 → 新记录」的纯映射函数单测掉。
- `meta` 表继续存 schema / 清理标记。

### 6.3 PB 与历史

AGENTS M4 的 PB 口径是「语言 × 模式 × 时长」，但 M1.1 已经没有时长档位。M2 需要先定：

- 关卡：每个 `levelId` 的 PB（最高星级 / 最高综合分 / 最高净 WPM）；
- 无尽：每种语言的 PB（最高净 WPM / 最高综合分）；
- 结果页显示「本局 vs PB」需要明确比较维度。

建议 M2 先在结果页显示：

- 本局四项指标 + 星级；
- 该语言该模式（关卡按 levelId、无尽按 endless）的 PB；
- PB 不入库单独存，从 sessions 查询/缓存；导出时导出 sessions 即可「含 PB」。

如果决定把 PB 物化成 `best` 表，必须在交接/AGENTS 里写清楚，避免 M4 再改。

### 6.4 导出 / 导入 / 清理

- 导出格式建议：

```json
{
  "app": "TypingTyping",
  "schemaVersion": 2,
  "exportedAt": "...",
  "sessions": [],
  "prefs": { "strict": false, "theme": "system" }
}
```

- 导入需要校验 `app`、`schemaVersion`、字段类型；先确认「替换」还是「合并」，不要静默覆盖。
- 「清除本机练习数据」网页阶段只能清 IndexedDB + 应用 localStorage；**不要写假的 `%APPDATA%` 路径**，位置文案必须是「浏览器本地存储（IndexedDB）」。
- 二次确认要显示将删除的 session 数量；清理前关闭 Dexie 连接。
- 完整 `%APPDATA%\TypingTyping` 目录删除属于 M9，M2 不要谎称完成。

### 6.5 结果页与结算层

- 现在 `ResultOverlay` 是临时结算，直接用页面内存里的 `computeMetrics`；M2 存档后必须保证 **结果页四项指标与练习中实时值完全一致**。
- 建议在 `commitEngine` 检测到 `endedAt` 时构建 Session 并 `saveSession`；结果页从 DB 读最新一条。
- 注意异步保存与 `resultVisible` 的时序：可以先打开结算层，再异步保存；保存失败要有可见提示。
- 结果页可以从 `/result` 进入；首页「结果」小入口保留。历史列表可以放在结果页下方，点击某条查看该条详情。
- 当前 router 不支持 query 参数；如果历史选中项需要 URL 可分享，先扩 router 或把选中 id 放 Zustand。M2 不必做 URL 可分享，但要在文档里定。

---

## 7. M2 推荐实施顺序

1. **定 Session schema + 迁移版本**，改 `types.ts`、`db.ts`，补迁移/映射单测。
2. **storage 层**：`saveSession`、`listSessions`、`getLatestSession`、`countSessions`、`clearAppData`、`exportAll`、`importAll`（纯逻辑尽量可单测）。
3. **练习结束落库**：`practice-store` 结束时构建 Session；确认 `stars` 与 `computeRating` 一致；`levelStars` 可从 DB 读（或在 M2 先只做结果/历史）。
4. **结果页**：最新一局 + 四项指标 + 星级 + PB；替换占位。
5. **历史列表**：结果页下方或独立区域；空状态。
6. **导出/导入**：设置页启用；文件下载/选择；校验与错误提示。
7. **清除数据**：二次确认、数量、位置文案、关闭 DB、删除、刷新。
8. **补测试**：schema 迁移、导出/导入校验、PB 计算；`pnpm test` / `pnpm build`。
9. **浏览器验收**：结算 → 刷新 → 历史仍在；结果页四项一致；导出→清空→导入还原；清除后为空。
10. **更新 AGENTS.md** 的 M2 勾选与决策，提交并推送。

---

## 8. 已知限制 / 技术债

- **M1.1 关卡是生成式临时壳**：20 关固定 seed、词数递增，不是 M6 的正式章节/解锁/人工标定语料。M6 会替换。
- **关卡星级只在内存**：刷新即丢；M2 先决定是否顺便落库（建议 M2 至少把 Session 存下来；星级可以从 Session 重算）。
- **无尽模式不是真正无限**：一次生成 1200 词，实际约 10 分钟以上；M6 再接 AI/动态续写。
- **中文入口禁用**：M3 才做 IME/注音/拼音。
- **设置页数据按钮仍禁用**：M2 要接上。
- **`ResultPage` / `StatsPage` 仍是占位**：M2 替换 Result；M4 替换 Stats。
- **错误按键盘位 `errorsByKey` 未填充**：M1 结果层没展示；M4 需要。
- **严格度滑块未做**：属于 M8；目前 `computeRating` 默认 `strictness = 1`。
- **真实小玩偶形象未做**：首页是「头 + 肩膀」占位，底部被语言卡上边框裁掉；替换图片时保持容器和气泡位置即可。
- **参考素材不提交**：`参考界面/` 和 `.tmp-shots/` 已 gitignore。
- **Vite dev watcher**：本机编辑器的临时文件可能触发 EBUSY；`pnpm preview` 稳定。

---

## 9. 新对话开场建议

在新对话中可以直接这样开始：

> 继续 TypingTyping 的 M2。先读 `AGENTS.md`、`README.md`、`HANDOVER.md`；不要改 M1 引擎口径。按 M2 验收实现 Dexie 存档、结果页、历史列表、导出/导入、清除网页数据，并补迁移单测。开工前先确认 Session schema / PB / 导入覆盖策略。

新对话需要先确认的三个决策：

1. `Session` 用 `runKind + levelId` 替代旧 `mode`，是否同意？
2. PB 按「关卡 levelId / 无尽按语言」计算，是否同意？
3. 导入是「替换全部」还是「合并」？默认建议二次确认后替换。

---

## 10. 快速检查命令

```bash
pnpm test
pnpm build
git status
git log --oneline -3
```

当前预期：115 用例通过；构建通过；工作区干净；`main` 与 `origin/main` 同步。
