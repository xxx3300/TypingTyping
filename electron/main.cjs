const { app, BrowserWindow, dialog, ipcMain, shell, protocol } = require('electron');
const path = require('node:path');
const fs = require('node:fs/promises');
const fsSync = require('node:fs');
const { spawn } = require('node:child_process');

// 用 app:// 自定义安全协议承载 dist，避免 file:// 下 IndexedDB 被 Chromium 拒绝
protocol.registerSchemesAsPrivileged([
  {
    scheme: 'app',
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      corsEnabled: true,
      stream: true,
    },
  },
]);

/**
 * TypingTyping desktop shell.
 *
 * 渲染层仍是 Vite 打包出来的 dist；这里只负责窗口、保存对话框和用户数据路径。
 */
app.setName('TypingTyping');
const defaultUserDataPath = app.isPackaged
  ? path.join(path.dirname(app.getPath('exe')), 'data')
  : path.join(app.getPath('appData'), 'TypingTyping');
const userDataPath = process.env.TYPINGTYPING_USER_DATA || defaultUserDataPath;
const cleanupMarkerPath = path.join(
  path.dirname(userDataPath),
  'TypingTyping.cleanup-pending',
);
app.setPath('userData', userDataPath);

/** 启动时自动清理的结果，由设置页通过 IPC 取走一次 */
let cleanupNotice = null;

/**
 * 上次清除数据时目录被占用（或进程中途退出），标记文件还在。
 * 必须在创建窗口、启动 Chromium 之前重试，避免它再次锁住目录。
 */
function retryPendingCleanup() {
  if (!fsSync.existsSync(cleanupMarkerPath)) return;

  try {
    if (fsSync.existsSync(userDataPath)) {
      fsSync.rmSync(userDataPath, { recursive: true, force: true });
    }
    if (fsSync.existsSync(userDataPath)) {
      cleanupNotice = {
        kind: 'error',
        text: '上次清除数据未完成：数据目录仍被占用，关闭占用它的程序后会继续重试。',
      };
      return;
    }
    fsSync.rmSync(cleanupMarkerPath, { force: true });
    cleanupNotice = { kind: 'ok', text: '上次清除数据的残留目录已清理。' };
  } catch (error) {
    console.error('重试清理用户数据失败', error);
    cleanupNotice = {
      kind: 'error',
      text: '上次清除数据未完成：数据目录仍被占用，关闭占用它的程序后会继续重试。',
    };
  }
}

retryPendingCleanup();

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
};

/** 把 app://bundle/... 映射到 dist 目录；app:// 是 secure origin，IndexedDB 可正常用 */
function registerAppProtocol() {
  const distRoot = path.resolve(__dirname, '..', 'dist');
  protocol.handle('app', async (request) => {
    const url = new URL(request.url);
    let relative = decodeURIComponent(url.pathname).replace(/^\/+/, '');
    if (relative === '') relative = 'index.html';

    const filePath = path.resolve(distRoot, relative);
    if (filePath !== distRoot && !filePath.startsWith(`${distRoot}${path.sep}`)) {
      return new Response('Not found', { status: 404 });
    }

    try {
      const body = await fs.readFile(filePath);
      const type = MIME_TYPES[path.extname(filePath).toLowerCase()] ?? 'application/octet-stream';
      return new Response(body, { headers: { 'content-type': type } });
    } catch {
      return new Response('Not found', { status: 404 });
    }
  });
}

/** @type {BrowserWindow | null} */
let mainWindow = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 700,
    backgroundColor: '#12111d',
    autoHideMenuBar: true,
    show: false,
    icon: path.join(__dirname, 'assets', 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  mainWindow.setMenuBarVisibility(false);
  mainWindow.once('ready-to-show', () => {
    mainWindow?.show();
  });
  mainWindow.loadURL('app://bundle/index.html');

  // 外部链接交给系统浏览器，不在应用内打开
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/i.test(url)) void shell.openExternal(url);
    return { action: 'deny' };
  });
  mainWindow.webContents.on('will-navigate', (event, url) => {
    const current = mainWindow?.webContents.getURL() ?? '';
    if (url.startsWith('app://bundle/')) return;
    if (url !== current) {
      event.preventDefault();
      if (/^https?:/i.test(url)) void shell.openExternal(url);
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  ipcMain.handle('backup:save', async (event, payload) => {
    const senderWindow = BrowserWindow.fromWebContents(event.sender) ?? mainWindow;
    const contents = typeof payload?.contents === 'string' ? payload.contents : '';
    const rawName = typeof payload?.defaultName === 'string' ? payload.defaultName : '';
    if (contents.length === 0) {
      return { canceled: true };
    }

    const defaultName = path.basename(rawName) || 'TypingTyping-backup.json';
    const result = await dialog.showSaveDialog(senderWindow ?? undefined, {
      title: '导出全部数据',
      defaultPath: path.join(app.getPath('documents'), defaultName),
      filters: [{ name: 'JSON 文件', extensions: ['json'] }],
    });

    if (result.canceled || !result.filePath) {
      return { canceled: true };
    }

    const filePath = result.filePath.toLowerCase().endsWith('.json')
      ? result.filePath
      : `${result.filePath}.json`;
    await fs.writeFile(filePath, contents, 'utf8');
    return { canceled: false, filePath };
  });

  ipcMain.handle('app:data-path', () => app.getPath('userData'));

  ipcMain.handle('app:cleanup-notice', () => {
    const notice = cleanupNotice;
    cleanupNotice = null;
    return notice;
  });

  ipcMain.handle('app:clear-user-data', async (event) => {
    const senderWindow = BrowserWindow.fromWebContents(event.sender) ?? mainWindow;
    const userData = app.getPath('userData');

    await dialog.showMessageBox(senderWindow ?? undefined, {
      type: 'info',
      title: '数据已清除',
      message: '练习记录与偏好已清除。',
      detail: '应用会关闭，并在退出后清理本地缓存目录。',
      buttons: ['退出应用'],
      noLink: true,
    });

    // 标记放在 userData 外面：即便目录删失败也不会被一起删掉，下次启动可重试
    try {
      fsSync.writeFileSync(cleanupMarkerPath, userData, 'utf8');
    } catch (error) {
      console.error('写入清理标记失败', error);
    }

    // Chromium 运行时占用 userData；交给独立 cmd 进程等本进程退出后再删
    const command = `ping 127.0.0.1 -n 3 >nul & rmdir /s /q "${userData}"`;
    spawn('cmd.exe', ['/c', command], {
      detached: true,
      stdio: 'ignore',
      windowsHide: true,
    }).unref();

    app.quit();
    return { ok: true };
  });

  registerAppProtocol();
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
