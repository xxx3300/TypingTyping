import { useEffect, useRef, useState, type ChangeEvent, type ReactElement } from 'react';

import {
  MAX_BACKUP_CHARS,
  parseBackup,
  type ExportPayload,
} from '../../storage/backup';
import {
  consumeClearNotice,
  consumeImportNotice,
  markClearNotice,
  markImportNotice,
  readLastExportPath,
  resetNewbiePrefs,
  writeLastExportPath,
} from '../../storage/prefs';
import {
  clearAppData,
  countSessions,
  exportAll,
  importAll,
} from '../../storage/sessions';
import BackButton from '../components/BackButton';
import ConfirmDialog from '../components/ConfirmDialog';
import FontSwitcher from '../components/FontSwitcher';
import PageCompanion from '../components/PageCompanion';
import PalettePicker from '../components/PalettePicker';
import SkinPicker from '../components/SkinPicker';
import StrictnessSlider from '../components/StrictnessSlider';
import ThemeSwitcher from '../components/ThemeSwitcher';
import { formatBackupStamp } from '../format';
import { saveBackupFile } from '../save-backup';
import { goBack, navigate } from '../router';
import { useOnboardingStore } from '../state/onboarding-store';
import { usePracticeStore } from '../state/practice-store';

/**
 * 设置页。M2 接上网页阶段的数据能力:
 * - 导出全部记录 + 界面偏好为单个 JSON
 * - 导入时二次确认,策略是「替换」而不是静默合并
 * - 清除本机练习数据:显示将删除的条数,清 Dexie 与应用 localStorage
 *
 * 数据位置在网页版显示「浏览器本地存储（IndexedDB）」，桌面版显示 Electron 真实 userData 路径。
 */

type Feedback = { readonly kind: 'ok' | 'error'; readonly text: string } | null;

type DialogState =
  | { readonly kind: 'clear'; readonly count: number }
  | {
      readonly kind: 'import';
      readonly payload: ExportPayload;
      readonly currentCount: number;
      readonly notes: readonly string[];
    }
  | { readonly kind: 'onboarding' }
  | null;

export default function SettingsPage(): ReactElement {
  const detectReversal = usePracticeStore((state) => state.config.detectReversal);
  const setDetectReversal = usePracticeStore((state) => state.setDetectReversal);
  const replayOnboarding = useOnboardingStore((state) => state.replay);
  const [count, setCount] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [dialog, setDialog] = useState<DialogState>(null);
  const [dataPath, setDataPath] = useState('浏览器本地存储（IndexedDB）');
  const [lastExportPath, setLastExportPath] = useState<string | null>(() =>
    readLastExportPath(),
  );
  const fileInputRef = useRef<HTMLInputElement>(null);

  // 桌面版显示真实用户数据目录；网页版保留 IndexedDB 文案
  useEffect(() => {
    const bridge = window.typingtypingDesktop;
    if (bridge === undefined) return;
    let cancelled = false;
    void bridge
      .getDataPath()
      .then((value) => {
        if (!cancelled) setDataPath(value);
      })
      .catch((error: unknown) => {
        console.error('读取数据目录失败', error);
      });
    void bridge
      .consumeCleanupNotice()
      .then((notice) => {
        if (!cancelled && notice !== null) setFeedback(notice);
      })
      .catch((error: unknown) => {
        console.error('读取清理结果失败', error);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // 首次进入:读记录数,并消费清理/导入后的一次性提示
  useEffect(() => {
    let cancelled = false;

    if (consumeClearNotice()) {
      setFeedback({ kind: 'ok', text: '数据已清除' });
    } else {
      const imported = consumeImportNotice();
      if (imported !== null) {
        setFeedback({ kind: 'ok', text: `已导入 ${imported} 条练习记录` });
      }
    }

    void countSessions()
      .then((value) => {
        if (!cancelled) setCount(value);
      })
      .catch((error: unknown) => {
        console.error('读取记录数失败', error);
        if (!cancelled) {
          setFeedback((current) =>
            current ?? { kind: 'error', text: '读取本机记录失败，请确认浏览器允许本地存储。' },
          );
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const handleExport = async (): Promise<void> => {
    if (busy) return;
    setBusy(true);
    setFeedback(null);

    try {
      const payload = await exportAll();
      const fileName = `TypingTyping-backup-${formatBackupStamp(new Date())}.json`;
      const result = await saveBackupFile(JSON.stringify(payload, null, 2), fileName);
      if (result.status === 'cancelled') {
        setFeedback({ kind: 'ok', text: '已取消导出' });
        return;
      }

      setCount(payload.sessions.length);
      if (result.path !== undefined) {
        setLastExportPath(result.path);
        writeLastExportPath(result.path);
      }
      setFeedback({
        kind: 'ok',
        text:
          result.path === undefined
            ? `已导出 ${payload.sessions.length} 条练习记录`
            : `已导出 ${payload.sessions.length} 条练习记录 → ${result.path}`,
      });
    } catch (error: unknown) {
      console.error('导出失败', error);
      setFeedback({ kind: 'error', text: '导出失败，请检查存储权限。' });
    } finally {
      setBusy(false);
    }
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>): Promise<void> => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file === undefined) return;

    if (file.size > MAX_BACKUP_CHARS) {
      setFeedback({ kind: 'error', text: '备份文件过大，无法导入。' });
      return;
    }

    setBusy(true);
    setFeedback(null);

    try {
      const text = await file.text();
      const parsed = parseBackup(text);
      if (!parsed.ok) {
        setFeedback({ kind: 'error', text: `导入失败：${parsed.error}` });
        return;
      }

      const currentCount = await countSessions().catch(() => 0);
      setDialog({
        kind: 'import',
        payload: parsed.payload,
        currentCount,
        notes: parsed.notes,
      });
    } catch (error: unknown) {
      console.error('读取备份文件失败', error);
      setFeedback({ kind: 'error', text: '读取备份文件失败，请重试。' });
    } finally {
      setBusy(false);
    }
  };

  const handleOpenClear = async (): Promise<void> => {
    if (busy) return;
    setBusy(true);
    setFeedback(null);

    try {
      await usePracticeStore.getState().awaitPendingSave();
      const currentCount = await countSessions();
      setCount(currentCount);
      setDialog({ kind: 'clear', count: currentCount });
    } catch (error: unknown) {
      console.error('读取记录数失败', error);
      setFeedback({ kind: 'error', text: '读取本机记录失败，无法清除。' });
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmClear = async (): Promise<void> => {
    if (dialog?.kind !== 'clear' || busy) return;
    setBusy(true);

    try {
      await usePracticeStore.getState().awaitPendingSave();
      await clearAppData();
      const desktop = window.typingtypingDesktop;
      if (desktop !== undefined) {
        // 桌面版连 Chromium 缓存目录一起删；主进程负责延迟清理并退出
        await desktop.clearUserData();
        return;
      }
      markClearNotice();
      window.location.reload();
    } catch (error: unknown) {
      console.error('清除数据失败', error);
      setBusy(false);
      setDialog(null);
      setFeedback({ kind: 'error', text: '清除失败，请关闭其他标签页后重试。' });
    }
  };

  const handleConfirmImport = async (): Promise<void> => {
    if (dialog?.kind !== 'import' || busy) return;
    setBusy(true);

    try {
      await usePracticeStore.getState().awaitPendingSave();
      await importAll(dialog.payload);
      markImportNotice(dialog.payload.sessions.length);
      window.location.reload();
    } catch (error: unknown) {
      console.error('导入失败', error);
      setBusy(false);
      setDialog(null);
      setFeedback({ kind: 'error', text: '导入失败，当前数据未被改动。' });
    }
  };

  const closeDialog = (): void => {
    if (!busy) setDialog(null);
  };

  const handleOpenOnboarding = (): void => {
    if (busy) return;
    setDialog({ kind: 'onboarding' });
  };

  const handleConfirmOnboarding = (): void => {
    resetNewbiePrefs();
    replayOnboarding();
    setDialog(null);
    navigate('/');
  };

  return (
    <section className="page page--companion settings-page">
      <header className="settings-hero">
        <div className="page__nav">
          <BackButton
            label="返回上一页"
            onClick={() => {
              goBack('/');
            }}
          />
        </div>

        <div className="page__head">
          <h1 className="page__title">设置</h1>
        </div>
      </header>

      <div className="card">
        <h2 className="card__title">外观</h2>
        <div className="card__row">
          <div>
            <div className="card__label">主题</div>
          </div>
          <ThemeSwitcher />
        </div>

        <div className="card__row">
          <div>
            <div className="card__label">背景皮肤</div>
          </div>
          <SkinPicker />
        </div>

        <div className="card__row card__row--font">
          <div>
            <div className="card__label">中文字体</div>
          </div>
          <FontSwitcher />
        </div>

        <div className="card__row">
          <div>
            <div className="card__label">字符配色</div>
          </div>
          <PalettePicker />
        </div>
      </div>

      <div className="card">
        <h2 className="card__title">练习</h2>

        <div className="card__row">
          <div>
            <div className="card__label">评级严格度</div>
          </div>
          <StrictnessSlider />
        </div>

        <div className="card__row">
          <div>
            <div className="card__label">打反检测</div>
            <div className="card__hint">
              推断韵母 / 声母互换，达到阈值时在结算页建议专项练习
            </div>
          </div>
          <div className="switch-wrap">
            <span className="switch__label">{detectReversal ? '开' : '关'}</span>
            <button
              type="button"
              role="switch"
              aria-checked={detectReversal}
              aria-label="打反检测"
              className={detectReversal ? 'switch switch--on' : 'switch'}
              onClick={() => {
                setDetectReversal(!detectReversal);
              }}
            >
              <span className="switch__thumb" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="card__row">
          <div>
            <div className="card__label">新手引导</div>
            <div className="card__hint">从 F / J 的凸点重新走一遍新手村，进度会清空</div>
          </div>
          <button type="button" className="button" disabled={busy} onClick={handleOpenOnboarding}>
            重新开始
          </button>
        </div>
      </div>

      <div className="card">
        <h2 className="card__title">数据</h2>

        <div className="card__row">
          <div>
            <div className="card__label">导出全部数据</div>
            <div className="card__hint">
              当前 {count ?? '—'} 条记录；单个 JSON 文件,跨设备迁移的唯一手段
            </div>
            <div className="card__hint card__hint--note">
              {lastExportPath === null
            ? '导出位置：每次导出时选择保存位置'
            : `上次导出：${lastExportPath}`}
            </div>
          </div>
          <button
            type="button"
            className="button"
            disabled={busy}
            onClick={() => {
              void handleExport();
            }}
          >
            导出
          </button>
        </div>

        <div className="card__row">
          <div>
            <div className="card__label">导入恢复</div>
            <div className="card__hint">选择之前导出的 JSON；会替换当前全部记录与偏好</div>
          </div>
          <button
            type="button"
            className="button"
            disabled={busy}
            onClick={() => {
              fileInputRef.current?.click();
            }}
          >
            选择文件
          </button>
        </div>

        <div className="card__row">
          <div>
            <div className="card__label">清除本机练习数据</div>
            <div className="card__hint">删除练习记录与本应用的偏好设置，删除后不可恢复</div>
            <div className="card__hint card__hint--note">
              数据存放位置
          {dataPath === '浏览器本地存储（IndexedDB）' ? '' : '（物理目录）'}：{dataPath}
            </div>
          </div>
          <button
            type="button"
            className="button button--danger"
            disabled={busy}
            onClick={() => {
              void handleOpenClear();
            }}
          >
            清除本机练习数据
          </button>
        </div>

        {feedback !== null ? (
          <p
            className={
              feedback.kind === 'error' ? 'data-status data-status--error' : 'data-status data-status--ok'
            }
            role="status"
          >
            {feedback.text}
          </p>
        ) : null}
      </div>

      <p className="page__foot">
        TypingTyping 1.0.0
        <br />
        作者：昀勰
      </p>

      <input
        ref={fileInputRef}
        type="file"
        className="file-input"
        accept=".json,application/json"
        onChange={(event) => {
          void handleFileChange(event);
        }}
      />

      <ConfirmDialog
        open={dialog !== null}
        title={
          dialog?.kind === 'clear'
            ? '清除本机练习数据？'
            : dialog?.kind === 'onboarding'
              ? '重新开始新手引导？'
              : '用备份替换当前数据？'
        }
        confirmLabel={
          dialog?.kind === 'clear'
            ? '确认清除'
            : dialog?.kind === 'onboarding'
              ? '重新开始'
              : '替换并导入'
        }
        danger={dialog?.kind === 'clear'}
        busy={busy}
        onCancel={closeDialog}
        onConfirm={() => {
          if (dialog?.kind === 'clear') {
            void handleConfirmClear();
          } else if (dialog?.kind === 'import') {
            void handleConfirmImport();
          } else if (dialog?.kind === 'onboarding') {
            handleConfirmOnboarding();
          }
        }}
      >
        {dialog?.kind === 'clear' ? (
          <>
            <p>
              将删除 <b>{dialog.count}</b> 条练习记录和本应用的界面偏好。
            </p>
            <p>删除范围：本应用的练习记录、自定义文本与界面偏好（{dataPath}）。删除后不可恢复。</p>
          </>
        ) : dialog?.kind === 'onboarding' ? (
          <>
            <p>新手村进度与「新手 / 老手」选择会被重置。</p>
            <p>确认后会回到启动动画，重新选择起点；正式练习记录不受影响。</p>
          </>
        ) : dialog?.kind === 'import' ? (
          <>
            <p>
              备份中有 <b>{dialog.payload.sessions.length}</b> 条记录，当前有{' '}
              <b>{dialog.currentCount}</b> 条。
            </p>
            <p>导入会替换当前全部记录与偏好设置，不会合并。</p>
            {dialog.notes.map((note) => (
              <p key={note}>{note}</p>
            ))}
          </>
        ) : null}
      </ConfirmDialog>

      <PageCompanion />
    </section>
  );
}
