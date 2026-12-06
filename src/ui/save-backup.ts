/**
 * 导出备份文件：优先使用桌面端保存对话框，其次 Chromium 的「另存为」，
 * 最后才回退浏览器默认下载，保证 Web 与 Electron 都能用。
 */
export type SaveBackupResult =
  | { readonly status: 'saved'; readonly path?: string; readonly downloaded: boolean }
  | { readonly status: 'cancelled' };

function downloadFallback(contents: string, fileName: string): void {
  const blob = new Blob([contents], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1_000);
}

function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === 'AbortError';
}

export async function saveBackupFile(
  contents: string,
  fileName: string,
): Promise<SaveBackupResult> {
  const desktop = window.typingtypingDesktop;
  if (desktop !== undefined) {
    const result = await desktop.saveBackup({ contents, defaultName: fileName });
    return result.canceled
      ? { status: 'cancelled' }
      : { status: 'saved', path: result.filePath, downloaded: false };
  }

  if (typeof window.showSaveFilePicker === 'function') {
    try {
      const handle = await window.showSaveFilePicker({
        suggestedName: fileName,
        types: [
          {
            description: 'JSON 文件',
            accept: { 'application/json': ['.json'] },
          },
        ],
      });
      const writable = await handle.createWritable();
      await writable.write(new Blob([contents], { type: 'application/json' }));
      await writable.close();
      return { status: 'saved', downloaded: false };
    } catch (error: unknown) {
      if (isAbortError(error)) return { status: 'cancelled' };
      console.error('保存对话框不可用，回退浏览器下载', error);
    }
  }

  downloadFallback(contents, fileName);
  return { status: 'saved', downloaded: true };
}
