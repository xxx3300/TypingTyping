const { contextBridge, ipcRenderer } = require('electron');

/**
 * 只暴露桌面端需要的白名单接口。
 * 渲染层不能直接拿到 Node / ipcRenderer。
 */
contextBridge.exposeInMainWorld('typingtypingDesktop', {
  isDesktop: true,
  saveBackup: (payload) => ipcRenderer.invoke('backup:save', payload),
  getDataPath: () => ipcRenderer.invoke('app:data-path'),
  consumeCleanupNotice: () => ipcRenderer.invoke('app:cleanup-notice'),
  clearUserData: () => ipcRenderer.invoke('app:clear-user-data'),
});
