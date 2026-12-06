import { existsSync } from 'node:fs';
import { readdir, rename, rm, stat } from 'node:fs/promises';
import path from 'node:path';

/**
 * 把 electron-builder 的默认产物整理成用户能直接拿走的两个东西：
 *   release/TypingTyping-绿色版/   —— 解压即用的绿色文件夹
 *   release/TypingTyping.exe       —— 单文件便携版
 */
const root = path.resolve('release');
const unpacked = path.join(root, 'win-unpacked');
const green = path.join(root, 'TypingTyping-绿色版');
const portable = path.join(root, 'TypingTyping.exe');

if (!existsSync(unpacked)) {
  throw new Error(`找不到 ${unpacked}，请先运行 electron-builder --win`);
}

await rm(green, { recursive: true, force: true });
await rename(unpacked, green);

const candidates = (await readdir(root, { withFileTypes: true }))
  .filter((entry) => entry.isFile() && /^TypingTyping[ .].*\.exe$/i.test(entry.name))
  .map((entry) => path.join(root, entry.name))
  .filter((file) => path.basename(file) !== path.basename(portable));

if (candidates.length > 0) {
  // 取体积最大的那个，避免误把其他小 exe 当便携版
  let best = candidates[0];
  for (const candidate of candidates.slice(1)) {
    const [bestSize, size] = await Promise.all([
      stat(best).then((value) => value.size),
      stat(candidate).then((value) => value.size),
    ]);
    if (size > bestSize) best = candidate;
  }
  await rm(portable, { force: true });
  await rename(best, portable);
} else if (!existsSync(portable)) {
  console.warn('没有找到便携版 exe，只整理了绿色文件夹');
}

await rm(path.join(root, 'builder-debug.yml'), { force: true });
await rm(path.join(root, 'builder-effective-config.yaml'), { force: true });

console.log(`绿色版：${green}`);
console.log(`单文件：${portable}`);
