import { existsSync } from 'node:fs';
import { readdir, rename, rm } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import path from 'node:path';

/**
 * 把 electron-builder 的 win-unpacked 整理成唯一的绿色版文件夹：
 *   release/TypingTyping/
 *     TypingTyping.exe     —— 启动器（64 位、asInvoker，负责带 --no-sandbox 启动）
 *     TypingTypingApp.exe  —— 真正的 Electron 主程序
 *     resources/ locales/ ...
 *
 * 启动器只做一件事：转发启动，不写注册表、不装任何东西、不请求管理员。
 * 之所以保留它，是因为部分受限环境里 Chromium 沙箱起不来，需要 --no-sandbox；
 * 同时它能在“只拷了一个 exe”时给出明确提示，而不是静默退出。
 */
const root = path.resolve('release');
const unpacked = path.join(root, 'win-unpacked');
const appDir = path.join(root, 'TypingTyping');
const oldGreen = path.join(root, 'TypingTyping-绿色版');
const oldPortable = path.join(root, 'TypingTyping.exe');
const appExe = path.join(appDir, 'TypingTyping.exe');
const realExe = path.join(appDir, 'TypingTypingApp.exe');
const dataDir = path.join(appDir, 'data');
const dataBackup = path.join(root, '.typingtyping-data-backup');
const csc = path.join(
  process.env.WINDIR ?? 'C:\\Windows',
  'Microsoft.NET',
  'Framework64',
  'v4.0.30319',
  'csc.exe',
);

async function removeOldOutputs() {
  await rm(oldGreen, { recursive: true, force: true });
  await rm(oldPortable, { force: true });
  await rm(appDir, { recursive: true, force: true });
  for (const entry of await readdir(root)) {
    if (/^TypingTyping[ .].*\.exe$/i.test(entry)) {
      await rm(path.join(root, entry), { force: true });
    }
  }
}

if (!existsSync(unpacked)) {
  throw new Error(`找不到 ${unpacked}，请先运行 electron-builder --win dir`);
}
if (!existsSync(csc)) {
  throw new Error(`找不到 C# 编译器：${csc}`);
}

// 重新打包时不覆盖用户数据：data 在应用目录内，先挪出去，换完程序再放回
await rm(dataBackup, { recursive: true, force: true });
if (existsSync(dataDir)) {
  await rename(dataDir, dataBackup);
}

await removeOldOutputs();
await rename(unpacked, appDir);
if (existsSync(dataBackup)) {
  await rename(dataBackup, dataDir);
}

// Electron 主程序改名，启动器占用 TypingTyping.exe
await rename(appExe, realExe);

const compile = spawnSync(
  csc,
  [
    '/nologo',
    '/target:winexe',
    '/platform:x64',
    `/win32icon:${path.join('build', 'icon.ico')}`,
    `/win32manifest:${path.join('electron', 'launcher', 'launcher.manifest')}`,
    `/out:${appExe}`,
    path.join('electron', 'launcher', 'Launcher.cs'),
    '/r:System.Windows.Forms.dll',
    '/r:System.Drawing.dll',
  ],
  {
    cwd: process.cwd(),
    encoding: 'utf8',
    windowsHide: true,
  },
);

if (compile.status !== 0) {
  throw new Error(`启动器编译失败：${compile.stderr || compile.stdout}`);
}

await rm(path.join(root, 'builder-debug.yml'), { force: true });
await rm(path.join(root, 'builder-effective-config.yaml'), { force: true });

console.log(`绿色版：${appDir}`);
