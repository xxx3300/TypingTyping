# TypingTyping · M3 交接文档

> 更新：2026-12-05。新对话先读 [AGENTS.md](AGENTS.md) + 本文件。
> **当前阶段：M3 实现完成，待用户验收**；最后提交 `c72b1c8 M3 修复: 设置页文字放大并去掉字体说明`。

## 0. 快照

- 最后提交：`c72b1c8 M3 修复: 设置页文字放大并去掉字体说明`（2026-12-05）；上一功能提交 `dc3dee8 M3 修复`。
- 第四轮反馈（删除字体说明、设置页文字放大）已提交；工作区干净。验收通过后再提交 `M3 完成版`（AGENTS 标题加 ✅ + 验收结果改为用户确认）。
- 验证：`pnpm test` **16 文件 / 211 用例通过**；`pnpm build` 通过；浏览器逐条见 §4。
- 本轮：中文语料与注音管线、汉字/拼音双模式、IME 适配层、模式不符提示、中文 20 关与无尽、中文指标口径、语言全局状态与备份字段、结果/历史文案；验收反馈的中文字体、排版和拼音图标。
- 下一步：用户按 §4 验收（尤其真实微软拼音）→ 提交 `M3 完成版` → M4。

## 1. 项目与运行

- 目录 `D:\Scripts\TypingTyping`；产品名 TypingTyping；GitHub `https://github.com/xxx3300/TypingTyping`（Private，`main`），`origin` 同址；作者 `xxx3300 <308093236+xxx3300@users.noreply.github.com>`。
- 提交：里程碑 / 可验收阶段完成提交一次，标题以阶段号开头（`M3 功能:` / `M3 完成版`）；每轮更新本文件。
- **不要双击** `index.html` / `dist/index.html`（CORS 白屏）；用 `pnpm dev` 或 `pnpm build` + `pnpm preview`。
- `pnpm` / `node` 不在 PATH（AGENTS §13.1）；沙箱下 esbuild 需放宽权限。验收服务 `http://localhost:5199/`。
- 本轮环境坑：编辑工具会在源文件旁生成 `.tmpdir` 原子写临时目录，Vite 文件监听在 Windows 上会 `EBUSY` 崩掉；改代码后重启 dev server 即可（不是项目 bug）。

## 2. 完成度

- **M0 ✅** 脚手架、主题、路由、core 单测、Zustand、Dexie 骨架。
- **M1 ✅** 引擎（§5.1）、每秒采样、WPM / 原始 WPM / 准确率 / 一致性 / KPS、§8.3 评级 + §8.3.1 曲线、600 词 + 5 段短文、虚拟滚动、折线、临时结算层。
- **M1.1 ✅** 首页角色 + 气泡、20 关 + 无尽、极简打字页、四工具、半身角色、结算卡片、T 键转场。
- **M2 ✅** 2026-12-05 用户验收：存档 v2、自动保存、历史、PB、结果页、导出 / 导入、清除、左滑删除、星级回填；152 用例、build 通过。
- **M3 实现完成（待验收）**：中文语料 498 字 + 160 词 + 8 段注音短文；注音管线；汉字模式（IME 上屏逐字判分）；拼音模式（无声调字母逐字母 + 带声调展示 + 双层着色）；模式不符提示；中文 20 关 + 无尽；`字/分` 指标；语言持久化与备份；用户反馈（字体三档、关卡无目标、字距/拼音位置、顶栏字号、拼音图标、设置页返回来处、工具栏放大、指标标签放大）；211 用例、build 通过。

## 3. 数据模型与口径（细则见 AGENTS M3）

- **语言**：`Language = 'en' | 'zh'`；`typingtyping.language` 存 localStorage（只经 `storage/prefs.ts`），随备份 `prefs.language` 导出 / 导入；首页语言卡 `is-active`；有未完成局切语言先弹 `ConfirmDialog`「放弃并切换」。
- **中文字体**：`zhFont = kai | xing | song`（楷体 / 行书 / 宋体），默认楷体；`typingtyping.zhFont` 存 localStorage，随备份 `prefs.zhFont`；通过 `<html data-zh-font>` + `--font-zh` 只作用于中文汉字。行书优先 `STXingkai`，缺字体回退楷体；不打包字体文件。
- **Session 增量**：`zhMode?: 'hanzi' | 'pinyin'`（中文局才有，backup 可选校验）；中文 `textLength` = 汉字数；`correctChars` / `typedChars` = 字 / 音节数；`submittedChars` = 字母或上屏字符数（准确率 / KPS 的分母）；`wpm` / `rawWpm` 字段在中文局表示 `字/分`。`SCHEMA_VERSION` 仍为 2（新增字段可选，旧备份可导入）。
- **中文指标**：净 / 原始速度 = 正确字数 / 提交字数 ÷ 分钟；字 = 汉字；标点、空格不算；拼音模式一个音节算一个字，字母只进准确率和 KPS。评级仍用 §8.3 / §8.3.1，中文速度传 CPM。
- **注音管线**：`src/content/zh-sources/*.source.json` 是人工维护源；`scripts/zh-annotate.py`（开发期，需 `pip install pypinyin`）生成 `src/content/zh-{chars,words,texts}.json`；生成物被 `import` 内联。规则：一 / 不本调，得 / 地 / 着轻声，常见轻声词校正，多音字按词义。`content.test.ts` 校验源与生成物一致、音节数 = 汉字数、每段 120–200 字、多音字样例、关卡抽题。
- **拼音目标**：无声调、小写、`ü → v`，标点半角（`，`→`,`、`。`→`.` 等）；展示层带声调。汉字模式引擎目标 = 原文，非严格模式下中文标点与半角等价；严格模式逐字节。
- **中文关卡**：20 关，1–5 常用字（20/24/28/32/36）、6–12 常用词（8–20 词）、13–19 各一篇短文、20 为前 4 段长文（526 汉字，对应 500 字验收）；无尽 = 随机 3 段短文（换行连接）。关卡 seed 固定；英文关卡定义不变。
- **模式切换**：`convertZhEngine` 保留计时、采样、已完成字的对错；半截音节退回该字起点；历史提交按已完成字数重建。
- **IME**：`TypingArea` 内隐藏 `<textarea data-ime-input>` 承接 composition，位置随光标行；`composition` 期间不记分；`compositionend` 提交 `event.data`，`input` 兜底；汉字模式收到纯拉丁 → 顶部提示不记分；拼音模式收到 composition → `pause('manual')` + 提示，正确输入后自动恢复。
- **星级**：`levelStars` 改为按语言分桶 `{ en: {}, zh: {} }`；`bestStarsByLevel(sessions, language)`；中英同号关卡不串星。
- **展示文案**：中文速度标签 `字/分`；结果 / 历史抬头 `中文 · 第 N 关`；结果详情额外显示 `汉字模式 / 拼音模式`。
- **中文排版**：汉字字距 `0.14em`；拼音在汉字上方、字号 `0.42 ×` 正文并带声调；换行做避头尾（收尾标点不落行首）。顶栏 `88px / 标题 36px / 眉标 15px`；拼音开关是工具栏第一个图标（仅中文局），不再用文字分段。
- **关卡页**：卡片只显示编号与星级，不显示目标值与「入门关」。
- **设置页返回**：`router.goBack()` 记录打开设置前的站内路由并返回；从练习进入设置再返回，回到同一局、保持暂停；直接打开 `#/settings` 时回首页。设置页不再有「返回练习」双按钮。
- **工具栏**：按钮 46×46、图标 23px、间距 6px、提示 13px；仅打字页工具栏放大，首页齿轮和返回箭头不变。
- **指标标签**：字/分、准确率、一致性、每秒击键 KPS 四个标签 11px → **17px**，数值字号不变。
- **设置页文字**：字体说明行已删除；卡片标签 21px、说明 16px、卡片标题 17px、分段 16px、按钮 17px、返回 16px、页脚 14px；中文字体默认仍为楷体。

## 4. 验收证据

- **测试 / 构建**：`pnpm test` 211 用例通过（16 文件）；`pnpm build` 通过（`pnpm` 不在 PATH 时用 `.tmp-bin/pnpm.cmd` shim 跑；直接 `tsc + vite build` 等价通过）。
- **中文入口**：首页中文卡可点、`is-active` 蓝色描边；刷新后语言保持中文；关卡页标题「中文打字」，卡片不显示目标值。
- **汉字模式**：合成 `compositionstart/end` 整句 30 字上屏 → 30 个 `.tchar--correct`、0 错、准确率 100%；逐字上屏 137 字 → 全绿、0 假错误；纯拉丁按键 → 顶部「请切换到中文输入法（Win + 空格）后再输入」、准确率保持 100%。
- **拼音模式**：带声调拼音显示（`máo shì zěn fū…`）、字母与汉字双层着色；`mao` → 汉字绿、`mao` 绿；错一个字母 → 该字母与对应汉字同时红；`，` 在拼音模式显示为半角 `,`，实际敲 `,` 判对。
- **模式不符**：拼音模式合成 composition → 「检测到输入法仍在中文状态，已暂停计时…」+「已暂停」徽标，准确率不变；下一次正确字母恢复并清除提示。
- **长文性能**：第 20 关 526 汉字，拼音目标 1645 字母；行高 96px 不变，DOM 只渲染 6 行 / 约 102 格；40 次输入 rAF 平均 6.4ms、最大 9.2ms。
- **落库 / 历史 / 导出**：中文汉字局 `textLength=123 / correctChars=123 / zhMode=hanzi`；拼音局 `textLength=123 / correctChars=123 / submittedChars=384 / zhMode=pinyin`；结果页抬头「中文 · 第 13 关」、指标标签「字/分」、meta 显示「拼音模式」；`exportAll()` 的 `prefs.language='zh'`、`prefs.zhFont`，Session 带 `language/zhMode`。
- **用户反馈五项**：设置页字体三档切换（`data-zh-font` 与 localStorage 同步；宋体/楷体实时生效；预览行跟随）；关卡卡片 `.level-card__goal` 数量 0；汉字字距 8.12px（58px 字号下 0.14em）、拼音字号 24.36px（0.42×）且 DOM 顺序 `tiān天`；顶栏标题 36px / 眉标 15px / 实测高 94px；工具栏第一个按钮 `aria-label` 在「拼音模式：开 / 关」间切换且开启时 `toolbar__button--on` 高亮。
- **第二轮反馈**：练习 → 设置 → 返回落回 `#/practice`，store 里 `cursor=1`、`paused=true`（不丢局）；首页 → 设置 → 返回落回 `#/`；工具栏按钮实测 46×46、图标 23px；提示文字 13px。
- **第三轮反馈**：打字页四个指标标签（字/分、准确率、一致性、每秒击键 KPS）实测 `font-size: 17px`，数值字号未变。
- **第四轮反馈**：设置页字体说明行不存在；`card__label` 21px、`card__hint` 16px、`card__title` 17px、`.segmented__item` 16px、`.button` 17px、返回 16px；中文字体默认 `kai`。
- **已知差异**：真实微软拼音未在无头浏览器中驱动，只用合成 composition 事件验证事件边界；请用户用真实输入法复核一次。

## 4.1 复核摘要

| 验收项 | 结果 |
|---|---|
| 整句 / 逐字上屏 | 通过（30 字 / 137 字，0 假错误） |
| 汉字模式判对错 | 通过 |
| 拼音逐字母 + 双层着色 | 通过（带声调显示，ü→v 有单测） |
| 模式不符提示 | 通过（两种提示 + 暂停 + 自动恢复，不掉准确率） |
| 多音字注音 | 通过（银行 / 音乐 / 地方 / 觉得 / 照片 单测；整段语料人工校对） |
| 500 字拼音性能 | 通过（526 汉字 / 行高 96 / 约 102 DOM 格 / 6.4ms 平均帧） |
| 用户反馈五项 | 通过（字体三档 + 持久化、关卡无目标、字距/拼音上移、顶栏字号、拼音图标） |
| 第二轮反馈 | 通过（设置返回来处且保留本局；工具栏 46×46 / 图标 23px） |
| 第三轮反馈 | 通过（四项指标标签 17px） |
| 第四轮反馈 | 通过（字体说明删除；设置页标签 21 / 说明 16 / 按钮 17） |
| test / build | 通过（16 文件 / 211 用例；build 通过） |

## 5. 文件地图（M3）

| 文件 | 作用 |
|---|---|
| `src/core/lines.ts` | 中文避头尾换行（收尾标点不落行首） |
| `src/core/pinyin.ts` | 带声调 → 无声调、音节拆分与格式校验 |
| `src/core/zh.ts` | 注音对齐、汉字/拼音目标、标点等价、模式切换保进度 |
| `src/core/types.ts` | `ZhMode / ChineseText / AnnotatedChinese / ZhUnit / ZhRunTarget`、Keystroke.index、引擎 cpm / 等价选项、Session.zhMode、LevelDefinition 语言化 |
| `src/core/engine.ts` | `commit` 逐字计分、标点等价、`speedUnit: 'cpm'`、Keystroke.index |
| `src/core/metrics.ts` | 中文按字 / 音节计速度，字母只进准确率 / KPS |
| `src/core/levels.ts` | 英文 20 关 + 中文 20 关（字 / 词 / 短文），`getLevel(language, id)` |
| `src/core/session.ts` | 中文 textLength、zhMode、units |
| `src/core/history.ts` | 星级按语言过滤 |
| `src/content/zh-*.json` | 498 字 / 160 词 / 8 段注音短文（生成物） |
| `src/content/zh-sources/*.source.json` | 人工维护的源文本 |
| `src/content/index.ts` | 中文语料索引、字/词/短文抽题、无尽拼接 |
| `scripts/zh-annotate.py` | 开发期注音管线（pypinyin，不参与构建） |
| `src/ui/components/TypingArea.tsx` | 隐藏 IME textarea、拼音格子渲染、中文测宽与虚拟滚动 |
| `src/ui/pages/PracticePage.tsx` | 汉字/拼音键盘分流、composition 提示、模式切换、字/分标签 |
| `src/ui/pages/HomePage.tsx` | 语言卡启用、当前语言、未完成局切换确认 |
| `src/ui/pages/LevelsPage.tsx` | 中文关卡、按语言回填星级 |
| `src/ui/router.tsx` | `goBack()` 记录来处并在设置页返回 |
| `src/ui/pages/SettingsPage.tsx` | 中文字体设置、返回来处 |
| `src/ui/state/practice-store.ts` | language / zhMode / zh / units、中文建局、模式切换、IME 提示、存档 |
| `src/ui/state/font-store.ts` / `src/ui/components/FontSwitcher.tsx` | 中文字体三档、`data-zh-font`、设置页预览 |
| `src/ui/components/PracticeToolbar.tsx` / `PracticeIcons.tsx` | 拼音模式图标开关（仅中文局） |
| `src/storage/prefs.ts` / `backup.ts` / `sessions.ts` | language / zhFont 偏好、zhMode 校验、导入导出 |
| `src/ui/components/{ResultOverlay,SpeedChart}.tsx` | 字/分文案 |
| `src/ui/pages/ResultPage.tsx` / `SwipeableHistoryRow.tsx` / `format.ts` | 中英区分的历史 / 详情 / 单位 |

## 6. 必须保持的规则

- **引擎**：AGENTS §5.1 全不变；英文 `speedUnit` 默认 wpm，中文 cpm；标点等价仅非严格模式。
- **数据**：`startedAt / endedAt` 墙钟；中文 `textLength` 用汉字数；PB 只算 ≥15 秒；清除只删应用键；网页阶段不显示 `%APPDATA%` 假路径。
- **目录**：`core/` 不碰 DOM / 存储 / React；`storage/` 是唯一 localStorage / IndexedDB 处；语料 `import` 内联、不 `fetch()`；pypinyin 只在 `scripts/` 开发期使用。
- **中文语料**：改文本必须同步改 `zh-sources` 再跑 `scripts/zh-annotate.py`；新增多音字词条补 `apply_rules` 或词级校正；`content.test.ts` 必须继续过。
- **UI**：拼音格子行高 96 / 可见 4 行；错误同时有颜色与下划线；模式切换不重置本局；模式不符只提示不扣分。

## 7. 已知限制 / 技术债

- **真实 IME 未驱动**：验收用合成 composition 事件；真实微软拼音的 composition 顺序（compositionend 后 input、候选窗位置）需用户手工复核。
- **拼音模式准确率按字母**：§8 的「中文准确率按上屏字符」针对汉字模式；拼音模式没有 IME 上屏，字母就是输入，故按字母统计（已在 AGENTS M3 记录）。若用户不认可，改这里只动 `metrics` 的 accuracy 分母。
- **模式切换掉半截音节**：切到另一模式时当前没打完的音节要重打（计时与已完成字保留），不是 bug。
- **行书字体依赖系统**：优先 `STXingkai`（华文行楷），Windows 没装该字体时回退楷体；设置里三项仍然可选，只是行书与楷体看起来可能接近。要稳定效果需以后自带字体文件（会明显增大体积，未做）。
- **中文 20 关是临时生成式**：字/词/短文关卡与种子都在 `levels.ts` / `content`，正式章节与解锁仍在 M6。
- **第 20 关 526 汉字**：超过 §11 单段 120–200 字，是四段拼成的长文测试样本，不是单段。
- 中文 `errorsByKey` 仍为空（M4 补）；统计页仍是 M4 占位；严格度滑块未做（M8）；导出位置不可选（M2 后续）。
- 共用 `TypingArea` 的英文路径未改口径；英文 207 用例与浏览器回归通过。

## 8. 后续待办（用户明确要求）

- [ ] **导出时自选保存位置**（M2 后续增强）：Web 优先 `showSaveFilePicker` + `TypingTyping-backup-YYYYMMDD-HHmm.json`，不支持 / 取消回退浏览器下载；M9 改 `dialog.showSaveDialog`；导出内容不变。未排期。
- [ ] **真实微软拼音复核**：用户用系统中文输入法在中文第 13 关整句上屏、逐字上屏各打一次，确认无假错误；如有问题记录按键顺序与输入法版本。

## 9. 下一步

1. 用户按 §4 验收 M3（重点：真实微软拼音、拼音模式双着色、模式不符提示、500 字长文）。
2. 确认后提交 `M3 完成版`（AGENTS 标题加 ✅ + 验收结果改为用户确认，本文件「待验收」同步修改）。
3. 进入 M4：统计页（7/30/90 天、趋势 + 7 日滑动平均、热力图、中英 PB、连续天数）。
