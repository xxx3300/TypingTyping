# TypingTyping

中英双语打字训练器，本地优先。先做网页端，最终打包为 Windows 绿色版文件夹（Electron）。

当前进度：**M1.1** —— 英文引擎、实时指标、虚拟滚动、临时结算、首页语言入口、20 个生成式关卡与无尽模式、按键转场。

交接文档：[HANDOVER.md](HANDOVER.md)

## 技术栈

- Vite + TypeScript（strict）
- React 18 + 原生 CSS 变量
- Zustand
- IndexedDB（Dexie，M2 起使用）
- Vitest
- 手写 SVG 图表

## 本地开发

```bash
pnpm install
pnpm dev
```

生产预览：

```bash
pnpm build
pnpm preview
```

> 不要直接双击 `index.html` 或 `dist/index.html`；它们需要通过本地服务或 Electron 外壳打开。

## 常用命令

| 命令 | 作用 |
|---|---|
| `pnpm dev` | 本地开发 |
| `pnpm test` | 单元测试 |
| `pnpm build` | 产出 `dist/` |
| `pnpm preview` | 预览构建产物 |

## 数据与隐私

- 默认不联网、不上传、不埋点。
- 练习数据只存在本机；M2 起提供导出 / 导入。
- AI 生成语料是唯一联网例外（M10），默认关闭，需用户显式配置 Key。

## 里程碑

详见 [AGENTS.md](AGENTS.md)。当前完成 M0 / M1 / M1.1；M2（存档 + 结果页 + 导出导入）已实现，待用户验收。
