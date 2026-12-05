# 角色素材

## 原图

用户提供的原图保留在项目根目录 `xiaoyunyun_images/`，不要删除：

- `角色形象_01b_站姿母版.png` — 全身站姿
- `角色形象_02_屈膝坐姿.png` — 全身屈膝坐姿
- `角色形象_03_侧身站姿.png` — 全身侧身站姿
- `角色形象_04_交腿坐姿.png` — 全身交腿坐姿
- `角色形象_05_半身正面.png` — 半身正面
- `角色形象_06_半身侧颜.png` — 半身侧颜
- `角色形象_07_半身低头.png` — 半身低头
- `角色形象_08_半身嫌弃.png` — 半身嫌弃
- `角色形象_09_半身惊喜.png` — 半身惊喜
- `角色形象_09b_半身惊喜_放光版.png` — 半身惊喜（放光版）

## 应用副本

`full/`、`half/` 是按 alpha 边界裁剪并缩放后的 WebP 副本，供 Vite `import` 使用。原图不要覆盖或删除；需要重新生成时按相同命名输出。

| 应用文件 | 来源 | 用途 |
|---|---|---|
| `full/01-standing-front.webp` | 01b 站姿母版 | 首页随机全身 |
| `full/02-sitting-knees.webp` | 02 屈膝坐姿 | 首页随机全身 |
| `full/03-standing-side.webp` | 03 侧身站姿 | 首页随机全身 |
| `full/04-sitting-crossed.webp` | 04 交腿坐姿 | 首页随机全身 |
| `half/05-half-front.webp` | 05 半身正面 | 结算 / 打字页 / 设置 / 统计 |
| `half/06-half-side.webp` | 06 半身侧颜 | 结算 / 打字页 / 设置 / 统计 |
| `half/07-half-lowered.webp` | 07 半身低头 | 结算 / 打字页 / 设置 / 统计 |
| `half/08-half-disgust.webp` | 08 半身嫌弃 | 结算页 1–2 星 |
| `half/09-half-surprise.webp` | 09 半身惊喜 | 结算页 4–5 星 |
| `half/09b-half-surprise-glow.webp` | 09b 半身惊喜（放光版） | 结算页 4–5 星 |

首页气泡左右位置按图片姿态在 `src/ui/characters.ts` 中配置；不要按文件名猜位置。
