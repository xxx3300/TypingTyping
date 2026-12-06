# TypingTyping · M8 交接文档

> 更新：2026-12-06。新对话先读 [AGENTS.md](AGENTS.md) + 本文件。
> **当前阶段：M7 按验收清单复核通过；M8 皮肤 + 配色已实现并自测，待用户验收。** M9 未开始。

## 0. 快照

- 最后提交：`7e5d20e M6 文档: 更新交接`（本轮改动尚未提交）。
- 本轮改动：
  - `src/core/colors.ts` / `colors.test.ts`（新增）：三套预设配色、对比度计算、自定义色回退、强度钳制；15 个用例。
  - `src/core/types.ts`：新增 `SkinId / ColorPresetId / TypingPalette / AppearanceConfig` 与校验函数；`PracticeConfig` 新增 `strictness`。
  - `src/storage/prefs.ts`：读写 `typingtyping.appearance`；`PracticeConfig.strictness` 解析与默认值 1；清除数据时一并删除。
  - `src/storage/backup.ts` / `sessions.ts`：备份 prefs 新增 `strictness` 与 `appearance`，旧备份逐项回退；导入时写回。
  - `src/ui/state/appearance-store.ts`（新增）：皮肤 / 强度 / 颜色 / 配色状态，写 DOM 的 `data-skin` 与 CSS 变量。
  - `src/ui/state/theme-store.ts`：新增 `resolved`，跟随系统切换时同步皮肤依赖的主题。
  - `src/ui/effects/SkinCanvas.tsx`（新增）：canvas 皮肤（keyboard / glow / trail），0.18 不透明度上限、练习中 30%、reduced-motion 静态、无精细指针静态网格。
  - `src/ui/components/AppearanceHost.tsx`（新增）：应用 CSS 变量 + 挂载画布；`appearance-store` 启动时先应用一次。
  - `src/ui/components/SkinPicker.tsx` / `PalettePicker.tsx` / `StrictnessSlider.tsx`（新增）：设置页控件。
  - `src/ui/pages/SettingsPage.tsx`：外观卡片新增皮肤 / 配色行，练习卡片新增评级严格度。
  - `src/ui/pages/PracticePage.tsx` / `state/practice-store.ts`：结算与实时评级传入 `config.strictness`。
  - `src/styles/skin.css`（新增）：画布层、打字区实底、设置页滑块 / 色块 / 对比度样式。
  - `src/styles/tokens.css` / `practice.css`：新增 `--color-cursor`，光标与拼音光标跟随配色。
  - `src/ui/App.tsx` / `src/main.tsx`：挂载 `AppearanceHost`、启动时应用外观、引入 `skin.css`。
  - `src/storage/backup.test.ts`：补 M8 备份往返 / 旧备份回退 / 非法值回退。
  - `AGENTS.md`：M7 勾选与复核结果；M8 实现口径（验收项仍待用户确认）。
- 验证：`pnpm test` **21 文件 / 288 用例通过**；`pnpm build` 通过（JS 约 2,125 kB，Vite 仅提示 chunk > 500 kB）。
- 开发地址：`http://127.0.0.1:5200/`；生产预览：`http://127.0.0.1:5201/`（本轮用 5201 + 新 `dist`）。

## 1. M7 复核（2026-12-06）

- 记录里此前没有单独写「用户验收通过」。本轮按用户指示「M7 验收通过就完成 M8」，按清单逐项复核：
  - `pnpm test` 20 文件 / **270 用例**通过、`pnpm build` 通过（M7 版本）；
  - 浏览器：清空 localStorage 后冷启动出现 6 个键帽动画 → 选择卡；「我是新手」→ `#/newbie` 16 关，首关 `F / J` 指法示意 + 跟打；输入 39 字全对 → 「过关！准确率 100.0%」；`localStorage.newbieProgress = {"completed":[1],"bestAccuracy":{"1":100}}`，未写 Session。
  - 其余交互（老手、先逛逛、盖章、跳过、设置页重进、清除数据后重现）沿用 2026-12-06 第二轮反馈的浏览器记录（见旧 HANDOVER §2.2）。
- `AGENTS.md` M7 已勾选并写复核结果；如用户认为仍需改动，按清单补验后再改状态。

## 2. M8 已实现口径

### 2.1 皮肤

- `none / keyboard / glow / trail`，默认 `none`。设置页标签是「背景皮肤」，排在「主题」之后，避免被理解成文字配色。
- `keyboard`：整页圆角字母键帽网格；鼠标靠近（130px 内）亮起、字母下移 2px 模拟下压；无精细指针设备保持静态网格。字母 alpha 已调高，在 0.18 总透明度下仍能看出「键帽上有字」。
- `glow`：仅深色主题渲染；鼠标位置径向光晕，颜色由设置页 color input 控制。在浅色主题下选中「光晕」会自动切到深色主题，避免点了没反应；若随后手动切回浅色，光晕隐藏并提示。
- `trail`：小方格静态底纹 + 彩色方格拖尾；拖尾点只由 `pointermove` 产生，不监听按键。
- 画布元素不透明度 = `0.18 × intensity × (练习中 ? 0.3 : 1)`；实测 intensity 100% 时 `0.18`，练习中 `0.054`。
- `prefers-reduced-motion`：只画一次静态底纹，不启动 rAF、不绑定 pointermove；已用 CDP 模拟并在同一会话内比对 `canvas.toDataURL()`，前后完全一致。
- 打字区加 94% 实底（`.typing::before`），正文对比度不受皮肤影响；皮肤只在页面空白处可见。

### 2.2 配色

- 预设：默认 / 高对比 / 色盲友好（蓝橙）；自定义三色（正确 / 错误 / 光标）。
- 预设与自定义都实时显示三色对打字区实底的对比度；低于 4.5:1 显示红色提示「对比度低于 4.5:1…」，不阻止保存。
- 自定义初始颜色取当前主题实际显示的三色，避免切换后立刻低对比；非法颜色逐项回退默认色。
- 错误字符始终有波浪下划线（`.tchar--wrong` / `.plet--wrong` / `.pchar--wrong`），不依赖颜色。
- 光标颜色变量 `--color-cursor` 已接到打字页与拼音模式。

### 2.3 评级严格度

- 设置页滑块 0–100%，默认 100%（最严）；存 `PracticeConfig.strictness`，随备份导出 / 导入。
- `computeRating` 已支持 `strictness`；实时评级（`PracticePage`）与落库评级（`practice-store`）都传该值。
- 最右端时 §8.3 九条校准样例继续由 `rating.test.ts` 锁定；滑块 s=0 的速度满分线减半也有测试。

## 3. 验收自测证据

### 3.1 自动化

- `pnpm test`：**21 文件 / 288 用例通过**。新增 `core/colors.test.ts` 15 例：三套预设 × 浅深两主题对比度均 ≥ 4.5、色盲预设蓝橙、黑白色 21:1、自定义坏色逐项回退、强度钳制。
- `pnpm build`：typecheck + Vite 通过；JS 2,125.02 kB（语料内联），仅 chunk 体积提示。

### 3.2 浏览器（生产预览 5201，2026-12-06）

- 设置页四档皮肤可切换；默认 `none`；键盘皮肤画布 `getBoundingClientRect()` 与视口一致（1256×808）。
- 浅色主题点「光晕」会自动切到深色并立即出现画布；键盘皮肤在浅色 / 深色下都能看到字母网格（截图 `m8-home-keyboard-light-2.png` / `m8-home-keyboard-dark.png`）。
- 强度 100% 时画布 `opacity = 0.18`；练习中（第 1 关输入一个错误字符后）`opacity = 0.054`。
- 拖尾在模拟 pointermove 后出现彩色方格（`m8-trail-live.png`；截图需和移动同一脚本内完成，否则 900ms 后拖尾已消失）。
- 配色切高对比后 `--color-correct / --color-wrong / --color-cursor` 变为 `#9dffbd / #ffb1ae / #d9c9ff`；自定义低对比色 `#333333` 显示 `1.4:1 ✕` 与红色警告。
- 错误字符 computed style 为 `underline / wavy`，颜色随配色。
- 严格度滑块从 100 调到 30，localStorage 写 `strictness: 0.3`；再调回 100。
- reduced-motion（CDP 模拟，同一次 ego_script 内）画布在 pointermove 前后 `toDataURL()` 相同，且静态底纹非空。
- 截图：`.tmp-shots/m8-home-keyboard-light-2.png`、`m8-home-keyboard-dark.png`、`m8-home-glow-dark.png`、`m8-trail-live.png`、`m8-practice-keyboard-2.png`（本地临时目录，已被 gitignore）。

### 3.3 已知差异

- 用户尚未对 M8 做验收确认；AGENTS M8 验收项保持 `[ ]`。
- 拖尾在 0.18 不透明度下比较克制，弱于「炫技」；如用户想更明显，只能调强度上限或提高内部 alpha，需确认不破坏 §9.2。
- `prefers-reduced-motion` 的验证用了 CDP `Emulation.setEmulatedMedia`；ego 的独立调用会丢失模拟状态，因此证据来自单次脚本。
- 无鼠标设备（`hover: none`）只做了代码路径，未在真实触屏设备验证。
- 皮肤 / 严格度不参与 Session 记录；历史成绩仍保留当时算出的星级，不会因滑块变化重算。

## 4. 文件地图（本轮）

| 文件 | 作用 |
|---|---|
| `src/core/colors.ts` | 配色预设、对比度、自定义回退、默认外观 |
| `src/core/colors.test.ts` | 预设对比度 / 计算 / 回退 / 强度 |
| `src/core/types.ts` | 皮肤 / 配色 / 外观类型与校验；strictness |
| `src/ui/effects/SkinCanvas.tsx` | 三档 canvas 皮肤与静态降级 |
| `src/ui/components/AppearanceHost.tsx` | CSS 变量应用 + 画布挂载 |
| `src/ui/components/SkinPicker.tsx` | 皮肤 / 强度 / 效果色 |
| `src/ui/components/PalettePicker.tsx` | 配色预设 / 自定义 / 对比度 |
| `src/ui/components/StrictnessSlider.tsx` | 评级严格度滑块 |
| `src/ui/state/appearance-store.ts` | 外观状态与 DOM 应用 |
| `src/styles/skin.css` | 画布、打字区实底、控件样式 |
| `src/storage/prefs.ts` / `backup.ts` / `sessions.ts` | 外观与严格度持久化 / 备份 |

## 5. 下一步

- 等用户验收 M8；通过后再写「M8 完成版」提交，并进入 M9（Electron 壳 + 绿色版打包）。
- 若用户要求调整：皮肤视觉在 `src/ui/effects/SkinCanvas.tsx`；配色与对比度在 `src/core/colors.ts`；设置页交互在三个 Picker 组件。
- 提交建议：先 `M7 文档: 复核记录`，再 `M8 功能: 四档皮肤、配色预设与评级严格度`；验收通过后补 `M8 完成版`。
