# TypingTyping · M2 交接文档

> 更新：2026-12-05。新对话先读 [AGENTS.md](AGENTS.md) + 本文件。
> **当前阶段：M2 已实现并通过本地验收，等待用户确认**；确认后以 `M2 完成版` 提交，再进 M3。

## 0. 快照

- M2 代码提交 `22f48c2 M2 功能: 存档、结果页、导出导入与界面放大`；文档随后提交，M2 等待用户确认。
- 验证：`pnpm test` **14 文件 / 152 用例通过**；`pnpm build` 通过（`dist/` 相对路径 `./assets/`）；浏览器逐条验收见 §4。
- 本轮：Session v2（`runKind` + 墙钟）、Dexie v2 迁移、`storage/sessions.ts`、自动落库、结果页历史 / PB、导出导入清除、左滑删除、内容区加宽放大 + 三页半身角色、删副标题与空状态说明、统计页占位文案；后续补了大字号打字页、节奏图 200 高、首页 1260 卡区与结算表情。
- 下一步：用户确认 → 打勾 AGENTS M2 + 写验收结果 + 复跑测试构建 → 提交 `M2 完成版` → M3。

## 1. 项目与运行

- 目录 `D:\Scripts\TypingTyping`；产品名 TypingTyping；GitHub `https://github.com/xxx3300/TypingTyping`（Private，`main`），`origin` 同址；作者 `xxx3300 <308093236+xxx3300@users.noreply.github.com>`。
- 提交：里程碑 / 可验收阶段完成提交一次，标题以阶段号开头（`M2 功能:` / `M2 完成版`）；每轮更新本文件。
- **不要双击** `index.html` / `dist/index.html`（CORS 白屏）；用 `pnpm dev` 或 `pnpm build` + `pnpm preview`。
- `pnpm` / `node` 不在 PATH（AGENTS §13.1）；沙箱下 esbuild 需放宽权限。验收服务 `http://localhost:5199/`。

## 2. 完成度

- **M0 ✅** 脚手架、主题、路由、core 单测、Zustand、Dexie 骨架。
- **M1 ✅** 引擎（§5.1）、每秒采样、WPM / 原始 WPM / 准确率 / 一致性 / KPS、§8.3 评级 + §8.3.1 曲线、600 词 + 5 段短文、虚拟滚动、折线、临时结算层。
- **M1.1 ✅** 2026-12-05 验收：首页角色 + 气泡、20 关 + 无尽、极简打字页、四工具、半身角色、结算卡片、T 键转场（见 AGENTS §9.4 / §9.7、`M1.1 完成版`）。
- **M2（待确认）** 存档 v2、自动保存、历史、PB、结果页、导出 / 导入、清除、左滑删除、星级回填；152 用例、build 通过。

## 3. 数据模型与口径（细则见 AGENTS M2）

- **Session**：`id / startedAt / endedAt / language('en'|'zh') / runKind('level'|'endless') / levelId? / durationMs / textLength / correctChars / typedChars / submittedChars / errors / wpm / rawWpm / accuracy / consistency / kps / errorsByKey / stars(1–5|null) / score / samples / contentId?`。旧 `mode` 已删；`startedAt` / `endedAt` 存墙钟；`consistency = null` 表示样本 < 10 秒（显示「—」）；`stars` / `score` 结束时算好存下，导入时校验类型。
- **PB**：关卡按 `语言+levelId`、无尽按 `语言` 分桶；只算有评级的局（≥ 15 秒）；主指标净速度，另记最高准确率 / KPS / 星级 / 一致性；不物化，从 sessions 现算（`src/core/history.ts`）。
- **导出**：`{ app: 'TypingTyping', kind: 'typingtyping.backup', schemaVersion: 2, exportedAt, sessions: [], prefs: { theme, strict } }`；导入**替换**全部记录与偏好并二次确认显示条数；校验 app / kind / schemaVersion（拒绝未来版本）/ 类型 / 重复 id / samples 上限；v1 走 `migrateSessionV1`（`storage/backup.ts` 有单测）。
- **清除**：清 sessions/meta → 删应用写入的 localStorage（只删 `typingtyping.*`）→ `db.delete()` → 刷新；灰字 `数据存放位置：浏览器本地存储（IndexedDB）`；`%APPDATA%` 目录 + detached + 重试归 M9，M2 不显示假路径。
- **迁移**：`SCHEMA_VERSION = 2`；`db.ts` 先 `version(1)` 再 `version(2).upgrade(...)`；索引 `'id, startedAt, [language+runKind], [runKind+levelId]'`；`migrateSessionV1/migrateSessions` 有单测。
- **左滑删除**：整条左滑 64px，右侧 44px 圆钮（并列、非弹窗、无红底）；列表左留 72px 抽屉（`width +72 / margin-left -72 / padding-left 72`），左右边框完整；右滑 0.2 阻尼，拖 11px 松手过冲 -1.6px 回 0；> 64px 继续拖有阻尼；松手 `cubic-bezier(0.22, 1.75, 0.36, 1)`（120ms 到 -67px 再回 -64px）；同时只开一行，点记录先收起；删除不二次确认，删后 sessions / 详情 / PB / 计数重算，删空显示空状态；`Delete` / `Backspace` 展开并聚焦删除按钮。

## 4. 验收证据

- 刷新后历史仍在；结果页四项与练习实时值一致。
- 导出 v2 JSON；导入 60 条后完整还原（含 PB）。清除显示「将删除 60 条」→ 0 条 →「数据已清除」。
- 历史左滑：64px 露出 44px 圆钮，无红底；右滑回弹；删 60 → 59，详情 / PB 跟着切；`Delete` 聚焦删除按钮。
- UI：`.page` 1435px（内容 1307）；首页 / 关卡页 / 打字页同步放大；三页半身角色 48vh / 0.2 / 卡片外 52px 热区；结算 1–2 星 08、4–5 星 09/09b、3 星普通。
- 截图（gitignore）：`.tmp-shots/` 下 `m2-result-final-left`、`m2-left-swipe-full-page`、`practice-chart-big`。
- 已知差异：清除后自动刷新（无单独「立即重启」）；导出位置自选属后续增强；`%APPDATA%` 目录清理归 M9。

## 4.1 复核摘要

| 验收项 | 结果 |
|---|---|
| 历史 / 四项 / 导入 / 清除 / 左滑 | 通过（60 条 v2；删除 60→59，PB 88→84） |
| 无副标题 + 大界面 + 三页角色 | 通过（`.page` 1435px；52px 热区） |
| 结算角色情绪 | 通过（5 星 `09b`/`09`；1 星 `08`；3 星普通） |
| schema 迁移 | 通过（`schema.test.ts` 9 用例，v1→v2） |
| test / build | 通过（14 文件 / 152 用例） |

## 5. 文件地图（M2）

| 文件 | 作用 |
|---|---|
| `src/core/types.ts` / `session.ts` / `history.ts` | Session 结构与类型守卫；`buildSession`；PB 分桶 / 新纪录 / 星级回填 |
| `src/storage/schema.ts` / `backup.ts` / `sessions.ts` / `db.ts` / `prefs.ts` | 版本迁移；导出格式与导入校验；save/list/latest/count/delete/export/import/clear；Dexie v1/v2 + 新索引；主题 / 严格模式与提示 |
| `src/ui/state/practice-store.ts` | 结束组装 Session 并异步保存、墙钟起点、等待 pending save、星级回填 |
| `src/ui/pages/ResultPage.tsx` / `SettingsPage.tsx` | 最新一局 + 四项 + PB + 历史；导出 / 导入 / 清除、条数、位置说明、版本号页脚 |
| `src/ui/components/PageCompanion.tsx` / `SwipeableHistoryRow.tsx` / `ConfirmDialog.tsx` | 三页半身角色；左滑删除（translate、圆钮、双向回弹、键盘 Delete）；二次确认 |
| `src/ui/format.ts` / `src/styles/data.css` | 用时 / 日期 / 关卡标签 / 备份文件名；结果 / 历史 / 设置 / 确认框样式 |
| `src/assets/characters/half/08–09b` | 08 嫌弃、09/09b 惊喜（结算页星级情绪）；映射见该目录 README |

未改口径：`engine.ts`、`metrics.ts`、`rating.ts`、`levels.ts`、`content/`、`practice.css`。

## 6. 必须保持的规则

- **引擎**：按 AGENTS §5.1（首字符计时、10 秒空闲暂停、默认打错前进、严格模式不前进、退格不抹历史、大小写 / 标点严格、净 WPM 用最终文本、原始 WPM 用历史提交、超长计错）；一致性 `100 × (1 − 标准差 ÷ 均值)` 钳 0–100，样本 < 10 秒为 null；评级九样例在 `src/core/rating.test.ts`，改参数前必须全过；第 1 关有评级固定 5 星，自由 / 无尽 `levelIndex=null`。
- **数据**：`startedAt` / `endedAt` 必须墙钟，不要用 `engine.startedAt`（`performance.now`）；结果页四项直接读 Session 未取整值，展示与练习页一致（WPM / 准确率 / 一致性取整、KPS 一位小数）；PB 只算 ≥ 15 秒；清除只删应用键，禁止 `localStorage.clear()`；网页阶段不显示 `%APPDATA%` 假路径。
- **目录**：`core/` 不碰 DOM / 存储 / React；`storage/` 是唯一 localStorage / IndexedDB 处；`ui/` 不放业务规则；语料 `import` 内联、不 `fetch()`。

## 7. 已知限制 / 技术债

- **M2 已提交**：`22f48c2`；等用户确认后打勾 AGENTS M2、写验收结果，提交 `M2 完成版`。
- 迁移只用纯函数单测，未引 `fake-indexeddb` 做真实 upgrade；真实老库（v1 空表）已在浏览器成功升级。
- PB 现算（每次读全部 sessions 内存过滤），M4 统计页可考虑索引 / 缓存。
- `errorsByKey` 仍为空（M1 未按目标键归因，M4 补）；无尽不是真无限（1200 词 ≈ 10 分钟+，M6 接续写）；中文入口禁用（M3）；统计页仍是 M4 占位；严格度滑块未做（M8，现用 `strictness=1`）。
- 导出保存位置不可选（浏览器默认下载）；用户 2026-12-05 要求以后做成自选（§8、AGENTS「M2 后续增强」）。
- **M1 / M1.1 旧验收项未勾**：M1 原档位已由 M1.1 覆盖，历史文档保留原样；不要为补勾回头改已验收行为。

## 8. 后续待办（用户明确要求）

- [ ] **导出时自选保存位置**：Web 优先 `showSaveFilePicker` + 建议名 `TypingTyping-backup-YYYYMMDD-HHmm.json`，不支持 / 取消回退浏览器下载；Electron M9 改 `dialog.showSaveDialog`（preload 白名单，取消不生成文件）；导出内容与现有 JSON 一致。未排期，不提前实现。

## 9. 下一步

1. 等用户确认 M2。
2. 确认后：AGENTS M2 验收全部改 `[x]`、标题加 `✅`、写验收结果（152 用例 / build / 浏览器证据）；本文件改「M2 已完成」；复跑 `pnpm test` / `pnpm build`；提交 `M2 完成版`。
3. 再进 M3：IME 适配层、汉字模式判分、拼音模式逐字母、注音语料管线。
