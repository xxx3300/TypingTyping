# TypingTyping

中英双语打字训练器。本地优先、免安装、不联网：练英文 WPM，也练中文「字/分」。

> 当前版本 **1.0.0** · 作者 **yunxie** · Windows x64 绿色版

## 下载与运行

到 [Releases](https://github.com/xxx3300/TypingTyping/releases) 下载 `TypingTyping-1.0.0-win-x64.zip`：

1. 解压到本地磁盘（不要放 U 盘或网盘同步目录，也不要在压缩包里直接双击）。
2. 双击 `TypingTyping\TypingTyping.exe`。
3. 练习记录保存在 `TypingTyping\data\`，删掉该文件夹即清空记录；卸载 = 删除整个文件夹。

如果 Windows 提示「Windows 已保护你的电脑」或「不是 Microsoft 验证的应用」：这是对**从网上下载的未签名 exe** 的拦截，不是安装程序。点「更多信息 → 仍要运行」，或右键 exe → 属性 → 勾选「解除锁定」。

## 功能

- **英文**：净 / 原始 WPM、准确率、一致性、每秒击键 KPS，逐字着色与实时节奏折线。
- **中文**：汉字模式（输入法上屏判分）与拼音模式（逐字母），带声调注音，按「字/分」单独统计。
- **闯关**：中英各 100 章 × 10 关，共 2000 关；章节解锁、1–5 星评级（速度 + 准确率，含封顶）。
- **新手村**：16 关指法入门，准确率 ≥ 95% 才解锁下一关。
- **专项练习**：18 组易混韵母 / 声母 / 字母组合，打反检测可选。
- **自定义文本**：导入 `.txt` / `.md` 或直接粘贴，单独记 PB。
- **统计**：7 / 30 / 90 天趋势与 7 日滑动平均、日历热力图、中英分开的 PB 榜。
- **外观**：浅色 / 深色 / 跟随系统，四种背景皮肤，字符配色可自定义（含对比度校验）。
- **数据**：全本地，导出 / 导入 JSON，一键清除（删整个 `data/` 目录）。

## 技术栈

Vite + TypeScript（strict）· React 18 · Zustand · Dexie（IndexedDB）· Vitest · 手写 SVG · Electron + electron-builder（target: dir）

## 本地开发

```bash
pnpm install
pnpm dev
```

```bash
pnpm test      # 单元测试
pnpm build     # 产出 dist/
pnpm pack:win  # 打包 release/TypingTyping/ 绿色文件夹
```

> 不要直接双击 `dist/index.html`，它需要通过本地服务或 Electron 外壳打开。

## 打包与发布

`pnpm pack:win` 产出 `release/TypingTyping/`：`TypingTyping.exe`（启动器，带 `--no-sandbox` 转发）、`TypingTypingApp.exe`（Electron 主程序）、`resources/`、`locales/`。

发布包结构（zip 根目录）：`TypingTyping/` + `说明.txt`，**不含 `data/`**（避免把个人记录发出去）。

## 数据与隐私

- 不联网、不上传、不埋点，应用没有任何网络出口。
- 数据只在本机；应用内可导出 / 导入 JSON，也可一键清除。
- Windows 版数据在应用文件夹的 `data/`，网页版在 IndexedDB。

## 文档

- [AGENTS.md](AGENTS.md)：项目规则、指标口径、里程碑与验收（唯一规则来源）
- [HANDOVER.md](HANDOVER.md)：当前进度与交接
