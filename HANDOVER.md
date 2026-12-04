# TypingTyping · M2 交接文档

> 更新时间：2026-12-04
> 用途：在新对话中继续 M2 时，先读 [AGENTS.md](AGENTS.md)、[README.md](README.md) 和本文件。
> 当前阶段：M0 / M1 / M1.1 已完成；M2 尚未开始。

---

## 1. 项目与仓库

- 项目目录：`D:\Scripts\TypingTyping`
- 产品名：**TypingTyping**
- GitHub：`https://github.com/xxx3300/TypingTyping`（Private，默认分支 `main`）
- 本地 remote：`origin` → `https://github.com/xxx3300/TypingTyping.git`
- Git 作者：`xxx3300 <308093236+xxx3300@users.noreply.github.com>`（GitHub 登录 `xxx3300`，资料名 `yunxie`）
- 当前代码提交：以 `git log --oneline -1` 为准（交接前会提交一次「半身宠物 + 交接文档」）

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

### M1.1（界面改版，已实现）

- 首页：居中大号 `TypingTyping`；半身小玩偶占位 + 左上动画气泡，玩偶下缘贴在语言卡上边框；英文/中文语言卡；结果/统计小入口；设置齿轮。
  - 气泡按 5 条预设文案循环：单条显示 60 秒 → 淡出 320ms → 隐藏 3.6 秒 → 下一条；每次出现时小空心圆环、中空心圆环、大文本框按 0 / 110 / 220ms 延迟从下往上弹出，大文本框的外框再用 720ms 手绘式描出，最大气泡显示文本。
  - 气泡视觉：SVG 手绘感椭圆外框（细描边）、细曲线尾巴 + 两个空心圆环、文字居中；整组有很轻的摇摆/浮动，不再是圆角矩形卡片。
- 中文入口标 M3、禁用。
- 英文 → 关卡页：20 个固定 seed 的生成式关卡 + 无尽模式（1200 词随机流）。
- 打字页：大语料、右上「重新开始 / 严格模式 / 设置」三个图标、四项指标位置不变、底部折线保留；无档位/说明/页脚。
- 关卡星级只在内存（`levelStars`），刷新即丢。
- 关卡页 → 打字页按键转场：中央 `T` 键按下 → 放大铺满 → 切页 → 打字内容从中心渐显。
- 返回：打字页返回箭头与结算层「返回闯关页」都回关卡页；「重新开始」重开当前文本。
- 结算层：`重新开始 / 返回闯关页`（无尽为 `换一组`），临时、不落库。
- 常规页面只做 220ms 渐显；reduced-motion 直接切页。

### 当前验收状态

- `pnpm test`：通过（115 用例）。
- `pnpm build`：通过，`dist/` 使用相对路径 `./assets/`。
- 视觉/交互已在本地 preview 实测：首页 → 关卡 → 按键转场 → 打字 → 结算 → 返回关卡。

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
| `src/ui/pages/HomePage.tsx` | 首页、半身宠物占位、语言卡、结果/统计入口 |
| `src/ui/pages/LevelsPage.tsx` | 20 关 + 无尽 + 星级回显 |
| `src/ui/pages/PracticePage.tsx` | 打字页、指标、工具栏、结算层 |
| `src/ui/pages/ResultPage.tsx` | **M2 要替换的占位页** |
| `src/ui/pages/StatsPage.tsx` | M4 占位 |
| `src/ui/pages/SettingsPage.tsx` | 主题；数据入口仍禁用；M2 启用 |
| `src/ui/state/practice-store.ts` | 当前局、目标、引擎、levelStars、toast |
| `src/ui/state/key-transition-store.ts` | 关卡→打字按键转场请求 |
| `src/ui/components/KeyTransitionHost.tsx` | T 键转场动画与导航 |
| `src/ui/components/TypingArea.tsx` | 6 行可视虚拟滚动 |
| `src/ui/components/SpeedChart.tsx` | 手写 SVG 折线 |
| `src/ui/components/ResultOverlay.tsx` | 临时结算层 |
| `src/styles/practice.css` | 首页、关卡、打字、折线、结算、按键转场 |

`参考界面/` 和 `.tmp-shots/` 都在 `.gitignore` 中，不进入仓库。参考图里的半身宠物/气泡样式在 `参考界面/屏幕截图 2026-12-04 125553.png`；实际形象仍待设计，首页只是占位。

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
