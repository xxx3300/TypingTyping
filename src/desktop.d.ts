/** Electron preload 暴露给渲染层的白名单接口（网页端为 undefined）。 */
interface DesktopBackupResult {
  readonly canceled: boolean;
  readonly filePath?: string;
}

interface DesktopBridge {
  readonly isDesktop: boolean;
  saveBackup(payload: {
    readonly contents: string;
    readonly defaultName: string;
  }): Promise<DesktopBackupResult>;
  getDataPath(): Promise<string>;
  consumeCleanupNotice(): Promise<{
    readonly kind: 'ok' | 'error';
    readonly text: string;
  } | null>;
  clearUserData(): Promise<{ readonly ok: boolean }>;
}

/** Chromium 的 File System Access API 最小声明（TS 内置 lib 未必包含）。 */
interface TypingSaveFileHandle {
  createWritable(): Promise<{
    write(data: Blob): Promise<void>;
    close(): Promise<void>;
  }>;
}

interface Window {
  readonly typingtypingDesktop?: DesktopBridge;
  showSaveFilePicker?(options?: {
    readonly suggestedName?: string;
    readonly types?: readonly {
      readonly description?: string;
      readonly accept: Readonly<Record<string, readonly string[]>>;
    }[];
  }): Promise<TypingSaveFileHandle>;
}
