# TypingTyping · M7 交接文档

> 更新：2026-12-06。新对话先读 [AGENTS.md](AGENTS.md) + 本文件。
> **当前阶段：M7 新手引导已实现并自测，待用户验收。** M8–M11 未开始。

## 0. 快照

- 最后提交：`e0bc646 M6 功能: 中英各扩展到 1000 关，未解锁点击提示，结算用时单行`。
- 上一阶段：`M7 文档: 更新交接`；`b28417f M7 修复: 选择卡去掉外层卡片，先随便逛逛加白色光圈`；`481a6d6 M7 修复: 跳过新手村按钮加边框`；`c7fc04d M7 修复: 卡片转场后回到页面顶部`；`6df6f97 M7 修复: 精简选择卡与说明注释，关卡卡片变形转场`；`8da60d4 M7 功能: 新手村 16 关与首次选择、启动动画`。
- 本轮改动：
  - `src/core/newbie.ts` / `newbie.test.ts`（新增）：16 关课程（15 个左右手对称键位 + 毕业挑战）、键盘三排、指法映射、顺序解锁、95% 达标判断。
  - `src/storage/prefs.ts`：新增 `onboardingChoice` / `onboardingSeen` / `newbieProgress` 的读写与 `resetNewbiePrefs`；清除数据时一并删除。
  - `src/ui/state/onboarding-store.ts`（新增）：启动动画、选择卡阶段与 `language` intent。
  - `src/ui/components/TypingIntro.tsx`（新增）：键帽弹入 → 逐键下压 → 字母飞入组成 typing → 品牌字；Q 弹回弹，可跳过。
  - `src/ui/components/OnboardingChoice.tsx`（新增）：背景压暗 + 模糊的「我是新手 / 我是老手」卡，可「先随便逛逛」。
  - `src/ui/components/OnboardingHost.tsx`（新增）：冷启动流程、选择 / 跳过、语言卡再次触发。
  - `src/ui/components/KeyboardDiagram.tsx` / `FingerGuide.tsx`（新增）：指法键盘与左右手示意图。
  - `src/ui/components/NewbieDrill.tsx`（新增）：新手村跟打（复用 core 引擎，不写 Session）。
  - `src/ui/pages/NewbieVillagePage.tsx`（新增）：村庄地图、指法介绍、跟打、失败重练、过关 / 毕业、跳过盖章。
  - `src/styles/newbie.css`（新增）：启动动画、选择卡、村庄、键盘、手部、跟打、结算动画与 reduced-motion。
  - `src/ui/App.tsx` / `router.tsx`：新增 `/newbie` 路由与 `OnboardingHost`。
  - `src/ui/pages/HomePage.tsx`：未选过新手 / 老手时，点中 / 英语言卡先弹选择卡；选过后正常进关卡。
  - `src/ui/pages/LevelsPage.tsx`：新手村卡改为进入 `/newbie`，不再直接开一局。
  - `src/ui/pages/SettingsPage.tsx`：练习卡片新增「新手引导 · 重新开始」（二次确认）。
  - `src/styles/tokens.css`：新增 `--finger-*` 指法颜色。
  - `src/main.tsx`：引入 `newbie.css`。
  - `AGENTS.md`：M7 口径与验收清单已改版，勾选待用户验收。
- 验证：`pnpm test` **20 文件 / 270 用例通过**；`pnpm build` 通过（JS 约 2,112 kB，Vite 仅提示 chunk > 500 kB）。
- 开发地址：`http://127.0.0.1:5200/`；生产预览：`http://127.0.0.1:5201/`（`pnpm preview`，本轮验证使用 5201）。

### 0.1 2026-12-06 第二轮反馈（已实现，待验收）

- **选择卡**只保留三个元素：两张「我是新手 / 我是老手」卡 + 「先随便逛逛」。删除眉标、标题、说明、脚注、卡片内描述与底部按钮文案。
- **删除新手村说明性注释**：章节副标题、顶部规则行、指法 legend、小提示、跟打 hintline / tip / note、结算 note、已跳过提示、毕业副文案、启动动画字幕与「按任意键跳过」。
- 手部示意图大拇指外移：`x=112 y=86 rotate(38 120 86)`。
- 「跳过新手村」从文字链接改为带 1px 边框、圆角的胶囊按钮。
- 选择卡去掉外层大卡片：两张选项卡直接浮在压暗背景上；「先随便逛逛」去掉边框与底色，只保留白色发光。
- 关卡转场在卡片移向中心的过程中同步过渡到主题色（背景、圆角、阴影一起变），到中心时已经是键帽色；保持卡片比例，不再变成正方形，直接放大。
- **闯关关卡转场**：点击关卡卡片 → 卡片移到屏幕中央并缩小到 0.82 → 保持宽高比变成主题色键帽状（显示关卡编号）→ 放大铺满 → 切到打字页淡出。`body zoom 0.85` 用转场层反向 zoom 抵消；`prefers-reduced-motion` 直接切页。
- **1000 关扩展**：中英各 1000 关（100 章 × 10 关）。原 300 关完全保留，英文追加 30 部公版书后段的不重复段落；中文追加 42 篇教材散文 + 8 篇鲁迅 + 20 篇毛泽东。前 300 关的进度与星级不变；扩展部分放宽作者上限。
- 结算「用时」去掉空格（如 `1分1秒`），数值 `nowrap`，窄窗口不再折成两行。
- 未解锁关卡不再 `disabled`：点击只弹「未解锁」短提示，不跳转、不加其他说明；解锁后点击从该关开始。
- 练习旧关时「下一关」仍是 `id + 1`，不跳过已解锁 / 已打过的下一关。
- 验证：`pnpm test` 20 文件 / 270 用例；`pnpm build` 通过（JS 约 2,112 kB）。生产预览检查了 10/1000、100 个章节、点击未解锁弹「未解锁」、第 11 关正常进入。

## 1. M7 已实现口径

### 1.1 启动与选择

- 冷启动先播约 2.5 秒启动动画：6 个键帽（T Y P I N G）弹入、逐键下压、字母飞入组成 `typing`，随后出现 `TypingTyping` 品牌字；点击 / 按任意键跳过；`prefers-reduced-motion` 时 `OnboardingHost` 直接跳过动画。
- 首次打开（`onboardingSeen` 未写）动画后弹选择卡，背景暗色遮罩 + 模糊：
  - **我是新手** → 写 `choice=newbie`，进入 `/newbie`；
  - **我是老手** → 写 `choice=veteran` + `newbieDone`，从启动进入时回首页，从语言卡进入时直接进 `/levels`；
  - **先随便逛逛** → 只写 `onboardingSeen`，关闭卡片；之后点首页中 / 英语言卡会再次弹卡。
- 选择卡打开时锁 body / #root 滚动，`.app__main` 设 `inert`；关闭后恢复。
- 已选过（choice 非空）时，点语言卡不再弹卡。

### 1.2 新手村

- 16 关：F/J、D/K、S/L、A/;、G/H、E/I、R/U、W/O、Q/P、T/Y、V/M、C/,、X/.、Z//、B/N、毕业挑战。
- 每关先看指法介绍：键盘（左右手新键分别用紫 / 粉高亮，已学键按手指色，未学键灰色）、左右手 SVG（当前手指高亮）；再进入跟打。
- 跟打只使用本关及之前学过的键；毕业关用全字母句 `the quick brown fox jumps over the lazy dog`。
- 准确率 ≥ 95% 过关；未达标只显示「再练一次 / 回地图」，不写任何成绩；达标才解锁下一关。
- 跟打复用 `createEngine` / `applyEvent` / `computeMetrics`，但**不调用 `saveSession`**；结果只写 localStorage 的 `newbieProgress`（已完成 id + 最佳准确率）。
- 最后一关通过或点「跳过新手村」→ 写 `newbieDone`，关卡页新手村卡盖绿色对勾章；跳过后村庄显示「已跳过」提示，仍可继续。
- 若通过村庄时还没有 onboarding choice，会补写 choice（完成 = newbie，跳过 = veteran）。

### 1.3 设置页

- 练习卡片新增「新手引导」行，按钮「重新开始」。
- 二次确认后 `resetNewbiePrefs()` 清空 `newbieDone / onboardingChoice / onboardingSeen / newbieProgress`，`replay()` 回到启动动画（reduced-motion 下直接显示选择卡），并导航首页。

## 2. 验收自测证据

### 2.1 自动化

- `pnpm test`：**20 文件 / 270 用例通过**。新增 `core/newbie.test.ts` 9 例：
  - 16 关 = 15 对称键位 + 毕业；
  - 15 对键位顺序与左右对称；
  - 每关文本只含已学键位，毕业关覆盖 26 字母 + `; , . /`；
  - 顺序解锁、下一关、95% 达标、键盘 30 键与指法映射。
- `pnpm build`：typecheck + Vite 通过；JS 917.14 kB（语料内联），仍是 chunk > 500 kB 提示。

### 2.2 浏览器（生产预览 5201，2026-12-06）

- 首次打开：启动动画可见（6 个 `.intro__key`），约 2.6 秒后出现选择卡；`onboardingSeen` 在动画结束后写 1。
- 选择卡：背景压暗；「我是新手」进入 `#/newbie`；「我是老手」写 `choice=veteran` + `newbieDone`，语言卡进入时进 `#/levels`，关卡页出现新手村章。
- 跳过选择：点「先随便逛逛」回首页；再点英文 / 中文卡，选择卡再次出现；从语言卡弹出的选择卡点「先随便逛逛」进入 `#/levels`，`choice` 仍为空，下次点语言卡仍会弹。
- 村庄：16 个 `.newbie-level`；首关「从这里开始」；通过第 1 关后 localStorage 为 `{"completed":[1],"bestAccuracy":{"1":100}}`，第 2 关解锁；刷新后进度仍在。
- 跟打：第 1 关输入全对 → 「过关！」，准确率 100.0%；第 2 关输入全错 → 「再稳一点」，0.0%，没有「下一关」；再练一次可重开。
- 毕业：注入 1–15 关进度后打第 16 关全字母句 → 「毕业！」，`newbieDone=1`，进度 16 关；回地图出现「新手村毕业」横幅。
- 跳过村庄：点「跳过新手村」→ 二次确认 → `#/levels` 且新手村卡盖章。
- 设置页：点「重新开始」→ 二次确认 → 回到启动动画 / 选择卡；村庄进度与 choice 被清空。
- 清除所有数据：设置页清除 → 刷新后启动动画 + 选择卡重新出现（`onboardingSeen/choice/progress/done` 均为空）。
- 主题：浅色 / 深色下选择卡、村庄、指法键盘、跟打结果均检查；新键左右色、手部左右色、键盘手指色可读。
- 引导成绩：设置页记录数保持 0；新手村局未写 Session。

### 2.3 已知差异

- `prefers-reduced-motion` 的跳过逻辑已接在 `begin()` / `replay()`，但当前 ego 浏览器无法通过 CDP 模拟该媒体查询，因此未做自动化截图验证。
- 启动动画每次冷启动都会播放；返回站内页面不会重播。
- 新手村进度与 choice **不参与现有 JSON 备份**（备份只含主题 / 严格模式 / 语言 / 中文字体 / Session），换设备后需要重新走村庄；如需要可后续纳入备份。
- 村庄进度只写 localStorage，不清 IndexedDB；清除全部数据时一并清掉。
- 旧 M5 的单篇新手村成绩 `newbieDone` 会被 M7 复用为「已通过」章；老用户第一次进入 M7 也会看到一次启动动画 + 选择卡，可点「我是老手」跳过。

## 3. 文件地图（本轮）

| 文件 | 作用 |
|---|---|
| `src/core/newbie.ts` | 16 关课程、键盘 / 指法映射、解锁与达标 |
| `src/core/newbie.test.ts` | 课程、对称、文本、解锁测试 |
| `src/storage/prefs.ts` | onboarding choice / seen / village progress |
| `src/ui/state/onboarding-store.ts` | 启动动画 / 选择卡阶段 |
| `src/ui/components/TypingIntro.tsx` | 启动打字动画 |
| `src/ui/components/OnboardingChoice.tsx` | 新手 / 老手选择卡 |
| `src/ui/components/OnboardingHost.tsx` | 启动流程与选择落点 |
| `src/ui/components/KeyboardDiagram.tsx` | 指法键盘 |
| `src/ui/components/FingerGuide.tsx` | 左右手示意图 |
| `src/ui/components/NewbieDrill.tsx` | 村庄跟打与过关判断 |
| `src/ui/pages/NewbieVillagePage.tsx` | 村庄地图 / 指法 / 跟打 / 跳过 |
| `src/styles/newbie.css` | 上述全部样式与动效 |
| `src/ui/pages/HomePage.tsx` | 语言卡选择卡触发 |
| `src/ui/pages/LevelsPage.tsx` | 新手村卡入口改 `/newbie` |
| `src/ui/pages/SettingsPage.tsx` | 重新开始新手引导 |
| `src/ui/App.tsx` / `router.tsx` | `/newbie` 路由与 Host |

## 4. 下一步

- 等用户验收 M7；验收通过后再勾 AGENTS M7 验收项、写「M7 完成版」提交。
- 若用户要求修改：优先改 `src/content` 不涉及的课程文本 / 视觉参数在 `newbie.css`；课程与解锁在 `core/newbie.ts`。
- M8 皮肤 + 配色尚未开始。
