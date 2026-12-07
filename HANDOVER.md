# TypingTyping · M8 + M11 交接文档

> 更新：2026-12-07。新对话先读 [AGENTS.md](AGENTS.md) + 本文件。
> **当前阶段：M7 复核通过；M8 皮肤 / 配色、M11 小宠物已实现并自测；M9 打包与导出位置已实现并产出安装物。**
>
> **M9 产物（2026-12-07）**：只保留 `release/TypingTyping/` 一个绿色文件夹。`TypingTyping.exe` 是轻薄启动器（负责 `--no-sandbox` 启动和文件夹图标），`TypingTypingApp.exe` 是 Electron 主程序；两个 exe 的 `CompanyName` 都是 `yunxie`、版权 `Copyright © 2026 yunxie`；不再产出单文件 exe。数据固定放在 `TypingTyping/data/`（应用文件夹内、动态解析 exe 目录），重新打包会自动保留，解决受限环境下 `%APPDATA%` 不可写导致的 IndexedDB 失败。桌面 preload 暴露 `saveBackup` / `getDataPath` / `consumeCleanupNotice` / `clearUserData`；导出走系统保存对话框；设置页显示真实 `data/` 物理路径，导出后显示上次文件完整路径；清除数据会关库后由主进程 detached 删除整个 data 目录并退出；失败会留下 `TypingTyping.cleanup-pending` 标记，下次启动在窗口创建前重试，并在设置页提示结果。应用图标、启动器、窗口图标、网页 favicon 已换成 `TypingTyping-logo` 的圆形版本。
>
> **已知**：网页版拿不到磁盘路径，只能显示「浏览器本地存储（IndexedDB）」；物理路径只在打包版可见，不代表某台固定电脑。Windows 的 SmartScreen「未知发布者」只能靠正式代码签名证书消除，版本信息里的 CompanyName 已改为 yunxie。

## 0.0 2026-12-07 晚：打包形态来回与启动问题

- **用户反馈（第一轮）**：双击绿色版先后弹「Windows 已保护你的电脑 / 无法识别的应用」和「你尝试安装的应用不是 Microsoft 验证的应用」，认为与安装有关；属性里没有「解除锁定」。
- **用户反馈（第二轮）**：改成单 exe 后「两个都弹，而且还打不开了」。
- **排查**：
  - 全盘（C: / D:）只有 `release/TypingTyping/` 下的 exe，**都没有 Zone.Identifier**；浏览器下载记录里没有 TypingTyping；无卸载项、无 `%APPDATA%\TypingTyping`、无 `%LOCALAPPDATA%\Programs` 安装目录、无 `%TEMP%` 解压残留 → 这个目录从未被“安装”过。
  - 主程序清单 `asInvoker`；两份 exe 都未签名。
  - 本会话的 agent shell 是 **Low 完整性级别**（`whoami /groups` 显示 S-1-16-4096），**任何 Electron 进程都起不来**（notepad 能起，Electron 不行；带 `--no-sandbox` 也不行），因此无法在会话内做 GUI 启动验证。
- **已做的改动（并已回退）**：先删掉 C# 启动器只留单 exe；用户反馈打不开后**恢复启动器**（64 位 `platform:x64`、`asInvoker` + `supportedOS` + `dpiAware` 清单、带 `--no-sandbox` 转发），并让启动器在 `resources/app.asar` 缺失时弹中文提示（只拷了单个 exe 的场景）。
- **产物**：`release/TypingTyping/`：`TypingTyping.exe` 126,976 字节（启动器）+ `TypingTypingApp.exe` 250,891,264 字节（Electron），`data/` 23 项保留。
- **打包配置**：`package.json` 增加 `npmRebuild: false`、`electronDist: node_modules/electron/dist`（离线可打包）。**注意**：受限会话里 Node 无法 spawn `csc.exe`（EPERM），`organize-release.mjs` 的最后一步编译需在普通终端执行；本次是在 pwsh 里手工补编译的。
- **验证**：`tsc` 两个 tsconfig 通过；`vite build` 因沙箱 esbuild `spawn EPERM` 未跑通，`dist/` 沿用上一版；GUI 启动未验证。
- **未提交**：`package.json` / `scripts/organize-release.mjs` / `electron/launcher/*` / AGENTS / HANDOVER 尚未 commit；`pnpm test` 未跑。

### 发布包（2026-12-07 晚）

- 结构：zip 根目录只有两项——`TypingTyping/`（程序文件夹）与 `说明.txt`（版本 1.0.0、作者 yunxie、为什么会被 Windows 拦、怎么运行、数据位置、卸载方式）。`data/` 不进包。
- 说明源文件：`packaging/说明.txt`（UTF-8 带 BOM，Windows 记事本不会乱码）。
- 生成命令（`说明.txt` 先复制到独立临时目录，避免包里多出 `packaging/` 这一层）：
  `tar -a -c -f release/TypingTyping-1.0.0-win-x64.zip -C release --exclude=TypingTyping/data TypingTyping -C <临时目录> 说明.txt`
- 产物：`release/TypingTyping-1.0.0-win-x64.zip`（约 155.8 MB，81 个条目，不提交 git）。


## 0. 快照

- 最后提交：`e9f7da8 文档: 更新交接提交号`。
- 本轮改动：
  - **2026-12-07 图标 / 清理重试 / 路径**：圆形 logo 去白底生成 `build/icon.ico`、`build/icon.png`、`electron/assets/icon.png`、`public/favicon.png`；窗口 / exe / favicon 全部换标。清除数据在 `data/` 同级写 `TypingTyping.cleanup-pending`，启动时在创建窗口前重试删除并在设置页提示成功 / 仍被占用。设置页显示真实数据目录（桌面加「物理目录」）；导出后把完整文件路径记到 `typingtyping.lastExportPath`，显示为「上次导出：…」。
  - **2026-12-07 打包 / 导出 / 角色**：新增 `electron/main.cjs` + `preload.cjs` + `launcher/Launcher.cs`、`src/desktop.d.ts`、`src/ui/save-backup.ts`；`package.json` 增加 `main` / `build` / `pack:win`，只输出 `release/TypingTyping/`（启动器 `TypingTyping.exe` + 主程序 `TypingTypingApp.exe`）；SettingsPage 导出改「另存为」、动态显示真实数据目录、桌面清除整个 userData；每局开始重置底部角色显示。
  - **2026-12-07 打包存储修复**：Electron 改用 `app://bundle/` 自定义安全协议承载 `dist`，不再用 `file://`；修复打包版结果 / 统计页「读取本机练习记录失败」与 IndexedDB UnknownError。练习页气泡改为 portal 到 body，`.practice-screen` 动画结束后不再保留 transform，消除气泡出现时的布局抖动。
  - `src/core/colors.ts` / `colors.test.ts`：字符配色只剩默认 / 自定义；对比度计算与自定义回退；用例改为 282 全量。
  - `src/core/types.ts`：`AppearanceConfig` 去掉 `intensity / effectColor`；`ColorPresetId` 只剩 `default / custom`；保留 `SkinId` 与 `TypingPalette`。
  - `src/storage/prefs.ts`：读写 `typingtyping.appearance`（皮肤 + 字符配色）；旧备份里的强度 / 效果色字段忽略；清除数据时一并删除。
  - `src/storage/backup.ts` / `sessions.ts`：备份 prefs 含 `strictness` 与精简后的 `appearance`，旧备份逐项回退；导入时写回。
  - `src/ui/state/appearance-store.ts`：皮肤 / 字符配色状态 + DOM 应用；固定 `--skin-opacity: 0.18`，无强度或效果色 setter。
  - `src/ui/state/theme-store.ts`：新增 `resolved`，主题切换时同步字符配色。
  - `src/ui/effects/SkinCanvas.tsx`：键盘键帽下沉 + 投影；光晕浅 / 深主题都用主题色并带浅拖尾；拖尾点击生成下坠碎片；固定 0.18、练习中 30%、reduced-motion 静态。
  - `src/ui/components/AppearanceHost.tsx`：应用 CSS 变量 + 挂载画布；`appearance-store` 启动时先应用一次。
  - `src/ui/components/SkinPicker.tsx` / `PalettePicker.tsx` / `StrictnessSlider.tsx`：设置页控件（皮肤只保留四档，字符配色只保留默认 / 自定义）。
  - `src/ui/pages/SettingsPage.tsx`：外观卡片「背景皮肤」在前，字符配色改名并删掉波浪下划线说明；练习卡片保留评级严格度。
  - `src/ui/pages/PracticePage.tsx` / `state/practice-store.ts`：结算与实时评级传入 `config.strictness`。
  - `src/styles/skin.css`：画布层、打字区实底、设置页滑块 / 色块 / 对比度样式。
  - `src/styles/tokens.css` / `practice.css`：`--color-cursor` 跟随字符配色。
  - `src/ui/App.tsx` / `src/main.tsx`：挂载 `AppearanceHost`、启动时应用外观、引入 `skin.css`。
  - `src/storage/backup.test.ts`：补 M8 备份往返 / 旧备份回退 / 非法值回退。
  - `AGENTS.md`：M7 勾选与复核结果；M8 实现口径（验收项仍待用户确认）。
- 验证：`pnpm test` **21 文件 / 282 用例通过**；`pnpm build` 通过（JS 约 2,12x kB，Vite 仅提示 chunk > 500 kB）。
- 开发地址：`http://127.0.0.1:5200/`；生产预览：`http://127.0.0.1:5201/`（本轮用 5201 + 新 `dist`）。

## 1. M7 复核（2026-12-06）

- 记录里此前没有单独写「用户验收通过」。本轮按用户指示「M7 验收通过就完成 M8」，按清单逐项复核：
  - `pnpm test` 20 文件 / **270 用例**通过、`pnpm build` 通过（M7 版本）；
  - 浏览器：清空 localStorage 后冷启动出现 6 个键帽动画 → 选择卡；「我是新手」→ `#/newbie` 16 关，首关 `F / J` 指法示意 + 跟打；输入 39 字全对 → 「过关！准确率 100.0%」；`localStorage.newbieProgress = {"completed":[1],"bestAccuracy":{"1":100}}`，未写 Session。
  - 其余交互（老手、先逛逛、盖章、跳过、设置页重进、清除数据后重现）沿用 2026-12-06 第二轮反馈的浏览器记录（见旧 HANDOVER §2.2）。
- `AGENTS.md` M7 已勾选并写复核结果；如用户认为仍需改动，按清单补验后再改状态。

## 2. M8 已实现口径

### 2.1 皮肤

- `none / keyboard / glow / trail`，默认 `none`。设置页标签是「背景皮肤」，排在「主题」之后。
- `keyboard`：整页 38px 圆角字母键帽网格（约 32 列）；键帽有底部投影，鼠标所在的那一个键下沉 4.5px、投影变薄、填充与边框变成主题色；浅色主题下也能看清字母。无精细指针设备保持静态网格。
- `glow`：浅色 / 深色主题都有主题色光晕（`--color-accent`），带一层浅浅的鼠标拖尾（520ms 衰减）；不支持自定义颜色。
- `trail`：小方格静态底纹 + 彩色方格拖尾；拖尾点只由 `pointermove` 产生，不监听按键；滑动时每 110ms 左右掉 1–2 个小碎屑，点击时在光标位置生成 12 个彩色小方块，初速度向上、受重力下落并旋转淡出。
- 画布元素不透明度固定 `0.18`（§9.2 上限）；练习进行中降到 `0.054`（30%），结算后恢复。设置页不再提供强度调整。
- `prefers-reduced-motion`：只画一次静态底纹，不启动 rAF、不绑定 pointermove；已用 CDP 模拟并在同一会话内比对 `canvas.toDataURL()`，前后完全一致。
- 打字区加 94% 实底（`.typing::before`），正文对比度不受皮肤影响；皮肤只在页面空白处可见。

### 2.2 字符配色

- 预设只剩「默认 / 自定义」；自定义三色（正确 / 错误 / 光标）。
- 实时显示三色对打字区实底的对比度；低于 4.5:1 显示红色提示，不阻止保存。
- 自定义初始颜色取当前主题实际显示的三色，避免切换后立刻低对比；非法颜色逐项回退默认色。
- 错误字符始终有波浪下划线（`.tchar--wrong` / `.plet--wrong` / `.pchar--wrong`），不依赖颜色；设置页已删掉这条说明文案。
- 光标颜色变量 `--color-cursor` 已接到打字页与拼音模式。

### 2.3 评级严格度

- 设置页滑块 0–100%，默认 100%（最严）；存 `PracticeConfig.strictness`，随备份导出 / 导入。
- 左端 0、右端 100 显示在轨道端点下方；拖动时拇指上方显示当前百分比；右侧固定宽度文案：<20「你就惯着你自己吧」、20–49「松松紧紧」、50–79「紧紧松松」、≥80「上压力！」。
- 滑块宽度固定 260px（不随文案长度变化）；窄屏回退到 220px 并把文案换到下一行。
- `computeRating` 已支持 `strictness`；实时评级（`PracticePage`）与落库评级（`practice-store`）都传该值。
- 最右端时 §8.3 九条校准样例继续由 `rating.test.ts` 锁定；滑块 s=0 的速度满分线减半也有测试。

### 2.4 设置页与结果页

- 设置页返回键与「设置」标题放进 `.settings-hero`，`position: sticky; top: 0`；滚动时头部用伪元素做向下渐隐的 `backdrop-filter: blur(20px)`，并用 `mask-image` 把模糊渐隐到透明。
- 液态玻璃：设置页 `.button`、`.segmented`、`.switch`、颜色输入与全站 `.back-button` 使用半透明底 + `backdrop-filter` + 高光边 + 内阴影 + 顶部高光渐变；主按钮 / 危险按钮保留主题色底。
- 删除设置页四条说明：跟随系统提示、练习中减弱提示、错误下划线提示、严格度只调速度提示。
- 结果页无记录时显示「去英文关卡」「去中文关卡」两个按钮；点击前先切全局语言再进关卡页。

### 2.5 键盘与拖尾

- 键盘键帽 38px，约 32 列；相邻行错开半个键位；鼠标只点亮所在的一个键帽，悬停 / 按下时键帽下沉 4.5px、收缩 1.4px 并变主题色。
- 拖尾滑动时生成少量向下碎屑（1–2 个 / 约 110ms，寿命 320–540ms），点击生成 12 个向外散开再下落的大碎片（寿命 550–900ms）。

## 3. 验收自测证据

### 3.1 自动化

- `pnpm test`：**21 文件 / 282 用例通过**。`core/colors.test.ts` 覆盖默认配色浅 / 深对比度、黑白 21:1、自定义坏色逐项回退；高对比 / 色盲友好与强度相关用例已随需求移除。
- `pnpm build`：typecheck + Vite 通过；JS 约 2,12x kB（语料内联），仅 chunk 体积提示。

### 3.2 浏览器（生产预览 5201，2026-12-06）

- 设置页四档皮肤可切换；默认 `none`；键盘皮肤画布 `getBoundingClientRect()` 与视口一致（1256×808）。
- 键盘皮肤浅色主题下字母网格清晰，键帽有投影 / 下沉；`opacity = 0.18`。
- 光晕在浅色主题下也渲染主题色光晕，并带浅拖尾；不再自动切深色，也没有颜色输入。
- 拖尾在模拟 pointermove 后出现彩色方格；点击空白处生成小方块碎片，向下坠落并渐隐。
- 练习中（第 1 关输入一个错误字符后）画布 `opacity = 0.054`。
- 字符配色只剩默认 / 自定义；自定义低对比色 `#333333` 显示 `1.4:1 ✕` 与红色警告。
- 错误字符 computed style 为 `underline / wavy`，颜色随配色。
- 严格度滑块：端点 0/100 在下方，拖动时气泡显示百分比；文案 10→「你就惯着你自己吧」、30→「松松紧紧」、60→「紧紧松松」、90→「上压力！」；宽度固定 260px（布局值）。
- 设置页滚动 650px 后 `.settings-hero` 顶部仍为 0（吸顶）；头部玻璃 + 渐隐模糊可见。
- 设置页按钮 / 分段 / 开关 / 返回键的 `backdrop-filter` 生效（实测 `blur(18px) saturate(1.7)`）。
- 结果页无记录时出现「去英文关卡」「去中文关卡」；点中文后 `language=zh` 且进入 `#/levels`（首关「春（一）」）。
- 设置页四条说明文案已不存在。
- reduced-motion（CDP 模拟，同一次 ego_script 内）画布在 pointermove 前后 `toDataURL()` 相同，且静态底纹非空。
- 截图：`.tmp-shots/m8f-home-keyboard-light.png`、`m8g-keyboard-stagger.png`、`m8b-glow-light.png`、`m8g-trail-move.png`、`m8f-trail-fragments.png`、`m8g-settings-sticky2.png`、`m8g-strictness.png`、`m8g-result-empty.png`（本地临时目录，已被 gitignore）。

### 3.3 已知差异

- 用户尚未对 M8 做验收确认；AGENTS M8 验收项保持 `[ ]`。
- 键盘皮肤在浅色主题下比之前明显，但仍受 0.18 总不透明度约束；如仍嫌太淡，需要先改 §9.2 上限。
- 光晕中心在 0.18 总不透明度下是淡紫色，不会盖住正文。
- `prefers-reduced-motion` 的验证用了 CDP `Emulation.setEmulatedMedia`；ego 的独立调用会丢失模拟状态，因此证据来自单次脚本。
- 无鼠标设备（`hover: none`）只做了代码路径，未在真实触屏设备验证。
- 皮肤 / 严格度不参与 Session 记录；历史成绩仍保留当时算出的星级，不会因滑块变化重算。

## 4. 文件地图（本轮）

| 文件 | 作用 |
|---|---|
| `src/core/colors.ts` | 默认字符配色、对比度、自定义回退 |
| `src/core/colors.test.ts` | 默认对比度 / 计算 / 回退 |
| `src/core/types.ts` | 皮肤 / 字符配色类型与校验；strictness |
| `src/ui/effects/SkinCanvas.tsx` | 三档 canvas 皮肤、光晕浅拖尾、拖尾点击碎片、静态降级 |
| `src/ui/components/AppearanceHost.tsx` | CSS 变量应用 + 画布挂载 |
| `src/ui/components/SkinPicker.tsx` | 背景皮肤四档 |
| `src/ui/components/PalettePicker.tsx` | 字符配色默认 / 自定义 / 对比度 |
| `src/ui/components/StrictnessSlider.tsx` | 评级严格度滑块 |
| `src/ui/state/appearance-store.ts` | 外观状态与 DOM 应用 |
| `src/styles/skin.css` | 画布、打字区实底、控件样式 |
| `src/storage/prefs.ts` / `backup.ts` / `sessions.ts` | 外观与严格度持久化 / 备份 |

## 5. M11 小宠物（2026-12-06，已合并现有角色）

- 不新增宠物素材：现有全身 / 半身角色直接当宠物。首页 4 张全身；练习、设置、结果、统计、关卡、新手村、自定义、专项用普通半身三张（05/06/07）。**嫌弃（08）与惊喜（09/09b）只给结算页**。
- 页面覆盖：`LevelsPage` / `NewbieVillagePage` / `CustomTextPage` / `DrillsPage` 补 `PageCompanion`；新手村 `speech={false}`，避免挡住右上角「跳过」。
- 首页气泡：`FullCharacter` 增加 `mouthX` / `mouthY`；气泡贴在角色脸侧（与角色边缘约 18px），垂直与嘴巴同高，舞台内左右夹紧不裁切；尾巴改成舞台坐标里的独立 SVG，从气泡内缘弯到嘴巴，不再靠外移/超长尾巴对嘴。
- 页面宠物气泡贴在**右下角半身角色头部左侧**（按角色 60vh 高度与 0.761 宽高比计算，不再固定右上角），练习气泡固定右下角（折线下方），都不带尾巴；淡入/淡出 220ms。
- 反应：连击 10/25/50/100/200/400；连续错误 ≥3（10 秒冷却）；实时净速度超过当前 PB 桶历史最快（8 秒后，每局一次）；开局问候、75 秒空闲、页面 45 秒轮换、点击换图；结算按高低分。
- 文字库 `src/ui/pet-lines.ts`：7 个场景各 51 条（首页 / 连击 / 破纪录 / 连续错误 / 页面问候 / 结算高分 / 结算低分），全部内置；**每条台词统一以颜文字收尾，不再使用句号 / 问号 / 叹号 / 省略号**；`pet-lines.test.ts` 9 例校验 ≥50、无空行、无重复、结尾格式。
- 验证：`pnpm test` **22 文件 / 291 用例**；`pnpm build` 通过。浏览器实测：首页气泡环 y≈268.2 / 嘴巴 273.5（第一张）、另一张 274.9 / 276.6；练习页连击 100% 后出现「手指别停…」、连续 3 个错后出现「主人，别皱眉…」；注入一条 1 WPM 的历史记录后，5 个正确字符 + 9 秒出现「主人破纪录了…」（测试记录已删）；设置 / 关卡页气泡在右上角空白，未挡卡片。
- 截图：`.tmp-shots/m11-home-bubble2.png`、`m11-home-bubble-right.png`、`m11-settings-pet2.png`、`m11-practice-pet.png`、`m11-levels-pet.png`。

## 6. 2026-12-06 复核：全站玻璃 + 中文语料

- **液态玻璃覆盖**：`src/styles/data.css` 末尾新增全站选择器，覆盖 `.card` / `.language-card` / `.level-card` / `.newbie-card` / `.custom-card` / `.drill-card` / `.stats-card` / `.chapter-tab` / `.home__link` / `.button` / `.back-button` / `.icon-button` / `.toolbar__button` / `.segmented` / `.switch` / `.result__panel` / `.dialog__panel` / `.history__item` / `.onboard-option` / `.onboard__skip` / `.intro__skip` / `.result__close`。主按钮保留强调色玻璃，选中态保留 accent 边框；分段控件内部 item 透明，只让容器磨砂。
- **中文语料重排**：`src/content/level-texts.json` 由 100 章 / 29 个作者改为 **100 章 / 86 位作者，同一作者最多 3 篇**。教材 42 章补真实作者（卖火柴的小女孩→安徒生、昆虫备忘录→汪曾祺等）；鲁迅保留 3 篇、毛泽东保留 3 篇，其余 26 章替换为故宫博物院、我的伯父鲁迅先生、北京的春节、汤姆·索亚历险记、海的女儿等 26 位作者的作品；每关 50–100 汉字、逐字注音重新生成。`content.test.ts` 新增作者上限与“教材不是作者”断言。
- **设置页顶栏**：`settings-hero::before` 改为全宽、透明磨砂：去掉 98% 深色渐变，只保留 `backdrop-filter` + 向下渐隐 mask；伪元素用 `left:50% / width:100vw / translateX(-50%)` 延伸到视口左右边缘，不再只覆盖内容宽度。
- **验证**：`pnpm test` **22 文件 / 292 用例**通过；`pnpm build` 通过。浏览器截图：`.tmp-shots/glass-home.png`、`glass-settings.png`、`glass-levels.png`、`glass-result-empty.png`、`settings-hero-transparent.png`；中文关卡页显示新章节（故宫博物院 / 黄传惕、我的伯父鲁迅先生 / 周晔等）。
- **遗留**：英文 100 章仍是 30 部公版书分章，部分作者（H. G. Wells 等）超过 3 章；本次按用户此前“中文作者最多 2/3 篇”的语境只重排了中文。若英文也要 ≤3 篇，需要再补 12 位以上公版作者并重建英文关卡。

## 7. 2026-12-06 反馈：严格度居中 + 键盘连续 + 碎屑变多

- **严格度文案居中**：`.strictness__word` 增加 `text-align: center`，四句状态文案在固定 150px 槽位居中；滑块宽度与端点数字不变。
- **键盘皮肤**：相邻行偏移由半个键距改为 **三分之一键宽**；列数向上取整、`offsetX = 0`，错开行左侧额外补一颗键，左右边缘连续铺满，不再出现行首空位。
- **拖尾碎屑**：滑动掉落由每 110ms 1–2 个改为 **每 60ms 6–9 个**；点击一次由 12 个改为 **40 个**。
- **首页气泡**：气泡贴角色脸侧，间距 **14 CSS px**；去掉独立长尾巴 SVG 与悬浮圆环，改为气泡下缘的**小三角**指向人物，不挡人物、不再出现横穿脸部的线条。
- **打字页人物层级**：`.practice-companion` 从 `z-index: 0` 提到 **1**，`.typing` 取消 stacking context、其 `::before` 底色降到 0，`typing__viewport` 与 `.chart` 提到 2；人物从打字区底色上方透出，但正文和折线仍压在人物上面；人物改为 `pointer-events: none`，不抢输入焦点。
- **拖尾长按**：`SkinCanvas` 增加 `pressed` 状态；pointerdown 后即使不移动也每 90ms 生成 8–12 个碎屑，pointerup / pointercancel / window blur 停止；点击仍保留 40 个初始爆发。
- **第 1 关评级**：保送 5 星增加 `accuracy ≥ 80 && speed > 0` 条件；全错不再 5 星，按正常封顶为 1 星；`rating.test.ts` 增加全错用例。
- **未解锁关卡卡片**：点击锁定关卡不再只弹 1.6 秒 toast，改为 `ConfirmDialog` 卡片，写明目标关、需先完成的上一关，并提供「去打上一关」；`openLevel` 的转场元素参数改为可选，跨章节也能直接开上一关。
- **新默认值**：主题 `dark`、皮肤 `trail`、严格度 `1.0`（100）；只影响未保存过偏好的用户，已有 localStorage 设置不被覆盖。
- **页面气泡贴近角色**：`.pet-speech--page` 不再固定右上角，按半身角色 60vh 高度 × 0.761 宽高比计算，贴在角色头部左侧（右偏移 = 角色宽 + 18px，底偏移 = 角色高 − 130px），实测气泡与角色间距约 16px。
- **设置页页脚**：版本改为 `TypingTyping 1.0.0`，下一行 `作者：昀勰`，两行居中（`text-align:center`，行高 1.8）；`package.json` 版本同步 1.0.0。
- **气泡透明度**：所有手绘气泡的填充由 100% 降到 **82%**（`bubble-fill` 与 reduced-motion 都改为 `fill-opacity: .82`）；首页小三角与内置尾巴同步 0.82，文字保持不透明。
- **启动动画多停留 1s**：动画约 2.62s 结束，`INTRO_MS` 改为 `2620 + 1000 = 3620ms` 后再退场（退场 280ms）；实测从刷新到 `.intro` 消失约 3.8s。
- **页面 / 练习气泡透明度**：`.pet-speech` 整体 opacity 改为 **0.5**（气泡底色与文字一起变淡），入场关键帧同步 0.5；关闭时用 `animation:none` 让 `.is-out` 的透明度过渡生效。首页气泡不受影响。
- **连续点击生气符号**：新增 `useAngerClicks`（700ms 内 3 次）；符号改为自绘 SVG「四道红色螺旋怒气」并整体旋转 45°，带脉冲与火星闪烁；触发时按人物实际位置固定（除以 body zoom 校准），生气 1.4s 内不换角色，不再跟着点击跳动；首页 / 页面半身角色可用，文字气泡照常。
- **透明卡片删除按钮**：不再加任何衬层；`SwipeToDeleteRow` 把 `.history__delete` 的 opacity 直接映射为左滑距离 `clamp(-offset / 64, 0, 1)`，静止为 0，滑 16px 为 0.25、30px 为 0.47、60px 为 0.94；结果页与自定义练习页都不会在静止时透红。
- **关卡手动解锁**：未解锁关卡弹窗改为「解锁关卡」，只有一个「解锁」按钮，去掉「先完成上一关」说明；点击立即写入按语言分开的 `typingtyping.unlockedLevels.<lang>`，卡片马上解锁，刷新后仍保留。正常完成上一关自动解锁下一关的逻辑不变。
- **拖尾碎屑**：滑动掉落由每 60ms 6–9 个改为 **9–12 个**，尺寸由 2.5–5px 改为 **4.5–8.5px**；长按碎屑约 **34%** 初速度向上（140–280px/s），先弹起再被重力拉下，其余仍向下。
- **生气符号素材替换**：把 `xiaoyunyun_images/生气符号.png` 裁掉透明边、补成方形并缩到 192×192，输出 `src/assets/anger-symbol.webp`；`AngerMark` 改为引用该 WebP，保留脉冲动效和锁定位置；锚点从人物左上角外 10px 收紧到 **6px**。
- **未解锁锁图标**：关卡卡片右上角的「未解锁」文字改为自绘 `LockIcon`（28px 圆框、17px 实心锁、主题色描边 / 锁体），锁定卡片透明度 0.48 → **0.55**；卡片 `aria-label` 仍保留「未解锁」。
- **当前关卡逻辑**：新增 `typingtyping.currentLevel.<lang>`。开始任意关卡写入该关；通关（≥1 星）后写入下一关；手动解锁写入新解锁关；无记录时取「已完成最高关 + 1」。中英各自用主题色高亮唯一当前关；当前关不在本页时，章节最后一张关卡下方出现「回到当前关卡」，点击切章并滚动到卡片；按钮为**中性液态玻璃、右对齐、随内容宽度**。
- **验证**：`tsc --noEmit`、`pnpm build` 通过；截图 `.tmp-shots/current-jump-right-glass.png`、`current-level-fallback.png`、`level-unlock-highlight2.png` 等。

## 8. 下一步

- 等用户验收 M8 / M11 / 语料 / 玻璃 / 本轮皮肤细节；通过后再写完成版提交，并进入 M9（Electron 壳 + 绿色版打包）。
- 若用户要求调整：皮肤视觉在 `src/ui/effects/SkinCanvas.tsx`；字符配色与对比度在 `src/core/colors.ts`；宠物台词在 `src/ui/pet-lines.ts`，气泡位置在 `practice.css` / `data.css`；中文语料在 `src/content/level-texts.json`。
- 提交建议：`M8 修复: 严格度文案居中、键盘三分之一连续排布、拖尾碎屑增加`。
