# TypingTyping · M5 交接文档

> 更新：2026-12-06。新对话先读 [AGENTS.md](AGENTS.md) + 本文件。
> **当前阶段：M5 已完成实现，待用户验收。** 自定义文本（多篇管理 / 当前文本 PB / 空状态）与专项练习（题库 / 打反检测 / 结算建议）均已实现；M4 已验收封版。

## 0. 快照

- 最后提交：`c999818 M5 修复: 我的文本列表铺满卡片并裁切左滑`（2026-12-06）。
- 本轮新增 / 改动：
  - 自定义文本多篇管理：`src/storage/custom-text.ts` 重写，Dexie v3 新增 `customTexts` 表；备份 `SCHEMA_VERSION` 升到 3（v2 兼容透传）；`CustomTextPage` 支持上传 / 粘贴 / 切换 / 删除 / 超长提示；旧单篇 localStorage 自动迁移。
  - 专项练习：`src/core/drills.ts`（分组与打反检测）、`src/content/drills.ts`（18 组 × 10 篇，4 句拼成）、`src/ui/pages/DrillsPage.tsx`、路由 `/drills`、关卡页入口、`drills.css`。
  - 打反检测：`PracticeConfig.detectReversal`（默认开，随备份）、设置页开关、结算层建议条与一键进入专项。
  - Session 新增 `runKind='drill'` 与 `drillId`；结果页 / 历史 / PB / 统计适配；PB 按语言分别读当前文本 id。
  - 闯关长度调整：英文每关统一 50 词；中文 1–5 关 70 字、6–12 关 30 词、13–20 关从短文截约 70 字，全部落在 50–100 字。
  - 汉字图标统一为行书：首页「中」、关卡页「新手」「练」三个图标固定 `--font-zh-xing`，不随设置页中文字体切换。
  - 「我的文本」删除改为与结果页历史一致：抽出通用 `SwipeToDeleteRow`，左滑露出圆形删除按钮、无二次确认；列表铺满卡片左侧，左滑时由卡片边缘裁切；删除当前文本后自动切到最近一篇。
  - `vite.config.ts` 忽略编辑器 `.tmpdir`，避免 Windows 下 Vite watcher EBUSY。
- 验证：`pnpm test` **19 文件 / 266 用例通过**；`pnpm build` 通过。
- 浏览器验收地址：`http://127.0.0.1:5199/`（`pnpm dev --port 5199 --host 127.0.0.1`）。
- 下一步：用户按 M5 验收清单逐条确认；未确认前不进入 M6。

## 1. 项目与运行

- 目录 `D:\Scripts\TypingTyping`；产品名 TypingTyping；GitHub `https://github.com/xxx3300/TypingTyping`（Private，`main`）。
- 提交标题以阶段号开头（`M5 功能:` / `M5 修复:` / `M5 完成版`）；每轮更新本文件。
- **不要双击** `index.html` / `dist/index.html`（CORS 白屏）；用 `pnpm dev` 或 `pnpm build` + `pnpm preview`。
- `pnpm` / `node` 不在 PATH（AGENTS §13.1）；本机可用 `.tmp-bin/pnpm.cmd` + node 目录加入 PATH。
- 本轮环境坑：编辑工具会在源文件旁生成 `.tmpdir`，Windows 下 Vite 监听会 `EBUSY` 崩掉；已在 `vite.config.ts` 的 `server.watch.ignored` 忽略 `**/*.tmpdir/**`，改完仍建议重启 dev server。

## 2. 完成度

- **M0 ✅** 脚手架、主题、路由、core 单测、Zustand、Dexie 骨架。
- **M1 ✅** 引擎（§5.1）、每秒采样、WPM / 原始 WPM / 准确率 / 一致性 / KPS、§8.3 评级 + §8.3.1 曲线、600 词 + 5 段短文、虚拟滚动、折线、临时结算层。
- **M1.1 ✅** 首页角色 + 气泡、20 关 + 无尽、极简打字页、四工具、半身角色、结算卡片、T 键转场。
- **M2 ✅** 存档 v2、自动保存、历史、PB、结果页、导出 / 导入、清除、左滑删除、星级回填；152 用例。
- **M3 ✅** 中文语料 498 字 + 160 词 + 8 段注音短文；注音管线；汉字 / 拼音双模式；模式不符提示；中文 20 关；四轮 UI 反馈；211 用例。
- **M4 ✅** 7 / 30 / 90 天趋势 + 7 日均、年度热力图、连续天数、中英 PB；229 用例。
- **M5 待验收**：自定义文本替代无尽、多篇管理、当前文本 PB、专项练习（18 组 × 10 篇）、打反检测；266 用例。

## 3. M5 已实现口径（细则同步在 AGENTS M5）

### 3.1 自定义文本

- 文本存 IndexedDB `customTexts` 表（Dexie v3），字段 `id / language / text / updatedAt`；按 `updatedAt` 从新到旧。
- 当前文本 id 按语言存 `typingtyping.currentCustomText.en|zh`；旧版单篇 `typingtyping.customText` 首次打开自动迁移，不丢用户文本。
- 上传 `.txt` / `.md` 或粘贴；清洗规则沿用 `normalizeCustomText`；清洗后 > 5000 字**阻止开始**并提示「文本超过 5000 字，请删减后再开始练习」。
- 列表可切换；删除与结果页历史一致：左滑露出圆形删除按钮、无二次确认；列表铺满卡片左侧，左滑时被卡片边缘裁切；删除当前文本后自动切到最近一篇，一篇不剩回到「空空如也 (・ω・)」。
- 文本不参与导出，备份仍只含 Session 与偏好。

### 3.2 当前文本 PB

- `customTextId(language, text)` = 语言 + FNV-1a（清洗文本）。
- `buildPersonalBestBoards(sessions, { en, zh })` 每个语言分别读自己的当前 id；文本一改 id 就变，旧文本的局只留历史。
- PB 只统计有评级的局（≥15 秒）；旧 `endless` 不参与。
- 实测：当前文本注入 99 WPM 有评级局 → 英文 PB「当前文本 99」；改成另一篇后 → 「暂无 PB」。

### 3.3 专项练习

- 18 组：中文韵母 7（ie/ei、ing/in、ang/an、eng/en、ong/eng、uo/ou、iao/ao）、中文声母 6（zh/z、ch/c、sh/s、l/n、f/h、j/q/x）、英文 5（o/i/u 单字母、ie/ei、ou/uo、th/ht、双写字母）；**每组 10 篇，共 180 篇**。每组维护 5 句句库，10 篇各取 4 句拼成（约 45–70 字 / 28–40 词），全部自写并内联。
- 中文专项全部人工预注音；`annotateChinese` 校验音节数与格式；支持汉字 / 拼音两种判分，拼音模式实测 100% 准确率。
- 入口：关卡页「专项练习」卡（与「自定义文本」并排）→ `/drills`；按类别分栏，每组 10 篇可点；卡片篇数按实际数量显示。
- 专项局 `runKind='drill'`、`drillId=分组 id`、`contentId=文本 id`；结果 / 历史抬头「专项 · th / ht」；**不进 PB、不进关卡星级**；结果页不显示 PB 区。

### 3.4 打反检测

- 设置页「练习 → 打反检测」开关，默认开；`PracticeConfig.detectReversal` 随备份导出 / 导入；旧备份没有该字段时回退开启。
- 阈值：同一组单局被推断 ≥3 次，且 ≥ 该组在目标文本中出现次数的 10%。
- 拼音模式按音节比对韵母 / 声母；汉字模式用「目标字预注音 vs 上屏字预注音」推断，上屏字查不到注音时跳过；英文按二元组比对。
- 结算层提示「可能是 th / ht 打反（3 次），建议进行专项练习」+「去练 th / ht」按钮；点击直接开该组第一篇。
- 专项局不重复提示；关闭开关后整个建议区不出现。

## 4. 验收证据

### 4.1 测试 / 构建

- `pnpm test`：**19 文件 / 266 用例通过**。
  - 新增 `src/core/drills.test.ts` 12 例：分组完整性、拼音 / 汉字 / 英文检测、10% 阈值、关闭开关、未知上屏字跳过。
  - `content.test.ts` 33 例：18 组 × 10 篇、每篇 4 句长度、中文注音对齐、英文 ASCII、拼音查找表、20 关 50–100 字。
  - `history.test.ts` 17 例：专项分桶、专项永不算 PB。
  - `stats.test.ts` 20 例：专项不进 PB 榜、按语言当前文本 id。
  - `session.test.ts` 4 例 / `backup.test.ts` 19 例：专项 Session 与备份往返、drillId 校验。
- `pnpm build`：typecheck + Vite build 通过。

### 4.2 浏览器验收（2026-12-06，`127.0.0.1:5199`）

- 关卡页出现「自定义文本」+「专项练习」两个入口；点专项进 `/drills`。
- 英文专项 5 组 × 10 篇（含 `o / i / u` 单字母组）；中文专项 13 组 × 10 篇。
- 英文 `o / i / u` 第 1 篇实测 35 词；中文专项每篇约 4 句 45–70 字。
- 英文第 1 关目标 50 词；中文第 1 关 70 字、第 6 关 63 字、第 13 关 79 字，均在 50–100 字区间。
- 首页「中」、关卡页「新手」「练」均已按行书渲染（截图 `.tmp-shots/m5c-home-zh-icon.png`、`.tmp-shots/m5c-level-icons.png`）。
- 「我的文本」左滑：列表铺满卡片左侧，记录条 `translateX(-64px)` 后被卡片 `overflow: hidden` 裁切，右侧露出 44px 圆形删除按钮；删除当前文本后列表 4 → 3 条并自动切到最近一篇；结果页历史行同样能左滑展开，确认抽出的通用组件没有回归（截图 `.tmp-shots/m5c-custom-filled.png`、`.tmp-shots/m5c-custom-filled-swipe.png`）。
- 中文 j/q/x 第 1 篇：标题「j / q / x 专项」；开启拼音模式后拼音显示在汉字上方；键入 `jiejiezaijieshangmaixie,shunbianqujixin.` → 296 字/分、100% 准确、0 错误。
- 自定义文本「the thin thread」故意把 3 个 th 打成 ht → 结算出现「可能是 th / ht 打反（3 次）…」+「去练 th / ht」；点击后进入 th/ht 专项第一篇，标题与正文正确。
- 设置关闭打反检测 → 同样输入不再出现建议条；刷新后开关仍为关；再打开恢复。
- 自定义文本多篇：旧单篇自动迁移成列表；上传 `.txt` 成功、上传 `.pdf` 提示只支持 txt/md；5001 字时点击开始留在本页并提示超长；删除当前文本二次确认、列表数量减少、自动切到下一篇。
- PB：英文「当前文本」显示注入的 99 WPM；改文本后显示「暂无 PB」；专项记录不出现在 PB 榜；中文 PB 与英文分开。
- 结果页 / 历史：专项记录抬头「中文 · 专项 · j / q / x」「英文 · 专项 · th / ht」；选中专项记录时不显示 PB 区。
- 截图（临时目录，未提交）：`.tmp-shots/m5-drills.png`、`.tmp-shots/m5-result-suggestion.png`。

### 4.3 已知差异 / 未覆盖

- 真实微软拼音 / 五笔 / 双拼仍由用户手工复核（M3 遗留）；本机无头浏览器无法驱动系统 IME。
- 汉字模式下的打反检测是**推断**：上屏字不在语料注音表里时跳过，因此可能比拼音模式少计数。
- 专项记录进历史与趋势 / 热力图（按练习量），只是不进 PB / 关卡星级；若用户要求趋势也完全分开，验收时再调。
- 双写字母组只练不检测（打反检测只覆盖最小对立项）。
- `src/core/levels.ts` 里旧的 `buildEndlessTarget` / `ENDLESS_WORD_COUNT` 与 `content/index.ts` 的 `buildChineseEndlessSource` 仍保留但已无 UI 入口，属旧实现残留，未删除。
- 文件选择、系统保存对话框等原生交互仍按 M9 处理。

## 5. 文件地图（本轮）

| 文件 | 作用 |
|---|---|
| `src/core/types.ts` | `RunKind` 增加 `drill`、`DrillGroupId / DrillGroup / DrillText`、`Session.drillId`、`PracticeRun` 专项变体、`PracticeConfig.detectReversal` |
| `src/core/drills.ts` | 17 个分组定义、分类标题、打反检测（拼音 / 汉字 / 英文）、阈值挑选 |
| `src/core/drills.test.ts` | 打反检测与分组单测 |
| `src/content/drills.ts` | 51 篇专项文本 + 查询 |
| `src/content/index.ts` | 导出专项题库；`buildChinesePinyinLookup()` |
| `src/content/content.test.ts` | 专项题库与注音测试 |
| `src/core/session.ts` | 专项 Session 组装 |
| `src/core/history.ts` | 专项分桶；专项不算 PB |
| `src/core/stats.ts` | PB 榜改为按语言接收当前文本 id |
| `src/core/custom.ts` | `isCustomTextOverLimit` |
| `src/storage/db.ts` | Dexie v3 `customTexts` 表 |
| `src/storage/custom-text.ts` | 多篇文本读写、当前 id、旧数据迁移、清除选择 |
| `src/storage/prefs.ts` | `detectReversal` 默认值与读写 |
| `src/storage/backup.ts` | 备份偏好增加 `detectReversal`；Session 校验 `drillId` |
| `src/storage/sessions.ts` | 清除时清空 customTexts；导入写 detectReversal |
| `src/ui/state/practice-store.ts` | `startDrill`、`setDetectReversal`、专项 createRun / 存档 |
| `src/ui/pages/DrillsPage.tsx` | 专项分组页 |
| `src/ui/pages/CustomTextPage.tsx` | 多篇管理、切换 / 删除 / 超长提示；列表复用左滑删除 |
| `src/ui/components/SwipeToDeleteRow.tsx` | 通用左滑删除行：拖拽 / 回弹 / 键盘 / 圆形删除按钮 |
| `src/ui/components/SwipeableHistoryRow.tsx` | 结果页历史行内容，基于 SwipeToDeleteRow |
| `src/ui/pages/PracticePage.tsx` | 专项标题 / 返回、打反检测、结算建议回调 |
| `src/ui/pages/SettingsPage.tsx` | 打反检测开关 |
| `src/ui/pages/StatsPage.tsx` | 按语言读当前文本 id |
| `src/ui/pages/ResultPage.tsx` | 专项不显示 PB 区 |
| `src/ui/components/ResultOverlay.tsx` | 结算建议条 |
| `src/ui/format.ts` | 专项历史抬头 |
| `src/ui/router.tsx` / `App.tsx` | 新增 `/drills` |
| `src/styles/drills.css` / `custom.css` / `app.css` / `practice.css` | 专项页、文本列表、开关、建议条、汉字图标行书 |
| `vite.config.ts` | 忽略 `**/*.tmpdir/**`，避免 watcher EBUSY |

## 6. 必须保持的规则

- **core 纯净**：`drills.ts` 不碰 DOM / 存储 / React；检测只接收纯数据。
- **专项不混 PB**：`runKind='drill'` 的局永不算 PB、不进关卡星级；历史与结果页要能看出是专项。
- **当前文本 PB**：每语言各自的当前 id；文本一变即清零，不迁移旧文本的局。
- **空状态**：没有当前文本时只显示「空空如也 (・ω・)」，不写解释性段落。
- **我的文本删除**：必须走 `SwipeToDeleteRow`（与结果页历史同一套左滑 + 圆形按钮），不要退回文字「删除」按钮或二次确认弹窗；列表不要留左侧空滑道，左滑超出卡片的部分交给卡片 `overflow: hidden` 遮住。
- **打反检测**：默认开；文案必须带「可能是」；关闭时不影响界面；专项局不重复提示。
- **专项语料**：中文必须带注音、每组 10 篇；英文含 o/i/u 单字母组；不运行时 `fetch`。
- **闯关长度**：英文每关 50 词；中文每关 50–100 字，不要恢复旧的长短递增/526 字长文。
- **存储边界**：localStorage / IndexedDB 只在 `src/storage/`；UI 不直接碰。
- **全站视觉**：沿用 `body { zoom: 0.85 }`、返回键 `BackButton`、`#root` 滚动容器等既有规则。

## 7. 已知限制 / 技术债

- 真实 IME 未在无头浏览器中驱动；汉字模式打反检测只能推断。
- 专项记录计入趋势 / 热力图练习量（不进 PB）；是否要完全独立统计待用户确认。
- 专项没有单独的统计页 / 分组最佳成绩；当前只进历史。
- 专项 10 篇由每组 5 句句库按固定组合拼成，句子会在不同篇之间复用；这是为了在保证每组 10 篇的同时让单篇足够长。
- 旧无尽 builder 代码未删。
- 自定义文本「我的文本」不参与导出；换设备需重新提供文本（与原 M5 口径一致）。
- 导出位置自选仍是 M2 后续增强，未排期。
- M9 才做整个 APPDATA 目录清理与系统保存对话框。

## 8. 下一步

1. 用户按 AGENTS M5 验收清单逐条验收（重点：专项页面、打反提示一键进入、自定义文本删除 / 切换、PB 清零）。
2. 若有反馈，按 `M5 修复:` 提交；验收全部通过后再写 `M5 完成版`、勾选 AGENTS 验收项并进入 M6。
3. 建议用真实微软拼音复核汉字模式检测与专项练习。
