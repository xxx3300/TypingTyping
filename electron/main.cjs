const { app, BrowserWindow, dialog, ipcMain, shell } = require('electron');
const path = require('node:path');
const fs = require('node:fs/promises');
const { spawn } = require('node:child_process');

/**
 * TypingTyping desktop shell.
 *
 * 渲染层仍是 Vite 打包出来的 dist；这里只负责窗口、保存对话框和用户数据路径。
 */
app.setName('TypingTyping');
app.setPath('userData', path.join(app.getPath('appData'), 'TypingTyping'));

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
  mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));

  // 外部链接交给系统浏览器，不在应用内打开
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/i.test(url)) void shell.openExternal(url);
    return { action: 'deny' };
  });
  mainWindow.webContents.on('will-navigate', (event, url) => {
    const current = mainWindow?.webContents.getURL() ?? '';
    if (url !== current && !url.startsWith('file://')) {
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

  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
