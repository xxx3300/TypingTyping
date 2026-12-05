import { useEffect, useRef, useState, type ChangeEvent, type ReactElement } from 'react';

import {
  CUSTOM_TEXT_MAX_CHARS,
  createCustomText,
  isCustomTextOverLimit,
} from '../../core/custom';
import {
  deleteCustomTextById,
  listCustomTexts,
  migrateLegacyCustomText,
  readCurrentCustomTextId,
  saveCustomText,
  writeCurrentCustomTextId,
} from '../../storage/custom-text';
import type { CustomText } from '../../core/custom';
import BackButton from '../components/BackButton';
import ConfirmDialog from '../components/ConfirmDialog';
import { formatStartedAt } from '../format';
import { navigate } from '../router';
import { usePracticeStore } from '../state/practice-store';

/**
 * 自定义文本页：上传 / 粘贴自己的文本，替代原无尽模式。
 *
 * 文本存在 IndexedDB，可多篇保存、切换与删除；当前文本单独记 id，
 * 文本内容一变内容标识就变，当前文本 PB 从零开始。
 * 没有文本时只显示「空空如也」+ 颜文字，不写其他说明。
 */

type Notice = { readonly kind: 'ok' | 'error'; readonly text: string } | null;

/** 列表里的一条文本：第一行前 28 个字做标题 */
function previewOf(text: string): string {
  const firstLine = text.split('\n')[0] ?? text;
  return firstLine.length > 28 ? `${firstLine.slice(0, 28)}…` : firstLine;
}

export default function CustomTextPage(): ReactElement {
  const language = usePracticeStore((state) => state.language);
  const startCustom = usePracticeStore((state) => state.startCustom);
  const fileRef = useRef<HTMLInputElement>(null);

  const [texts, setTexts] = useState<readonly CustomText[] | null>(null);
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [notice, setNotice] = useState<Notice>(null);
  const [pendingDelete, setPendingDelete] = useState<CustomText | null>(null);
  const [deleting, setDeleting] = useState(false);

  // 切语言或首次进入:先迁移旧版单篇文本,再读该语言的列表与当前选中
  useEffect(() => {
    let cancelled = false;

    const load = async (): Promise<void> => {
      await migrateLegacyCustomText();
      const [rows, current] = await Promise.all([
        listCustomTexts(language),
        Promise.resolve(readCurrentCustomTextId(language)),
      ]);
      if (cancelled) return;

      setTexts(rows);
      const selected = rows.find((row) => row.id === current) ?? null;
      setCurrentId(selected?.id ?? null);
      setDraft(selected?.text ?? '');
      setNotice(null);
    };

    setTexts(null);
    void load().catch((error: unknown) => {
      console.error('读取自定义文本失败', error);
      if (!cancelled) {
        setTexts([]);
        setNotice({ kind: 'error', text: '读取本机文本失败，请确认浏览器允许本地存储。' });
      }
    });

    return () => {
      cancelled = true;
    };
  }, [language]);

  const handleFile = async (event: ChangeEvent<HTMLInputElement>): Promise<void> => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (!/\.(txt|md)$/i.test(file.name)) {
      setNotice({ kind: 'error', text: '只支持 .txt / .md 文本文件' });
      return;
    }

    try {
      const raw = await file.text();
      setDraft(raw);
      setNotice(
        isCustomTextOverLimit(raw)
          ? {
              kind: 'error',
              text: `文本超过 ${CUSTOM_TEXT_MAX_CHARS} 字，请删减后再开始练习`,
            }
          : null,
      );
    } catch (error: unknown) {
      console.error('读取文本文件失败', error);
      setNotice({ kind: 'error', text: '读取文本文件失败，请重试' });
    }
  };

  const handleStart = (): void => {
    if (isCustomTextOverLimit(draft)) {
      setNotice({
        kind: 'error',
        text: `文本超过 ${CUSTOM_TEXT_MAX_CHARS} 字，请删减后再开始练习`,
      });
      return;
    }

    const custom = createCustomText(language, draft, Date.now());
    if (custom === null) return;

    setNotice(null);

    void saveCustomText(custom)
      .then(() => {
        writeCurrentCustomTextId(language, custom.id);
        startCustom(custom.text, custom.id);
        navigate('/practice');
      })
      .catch((error: unknown) => {
        console.error('保存自定义文本失败', error);
        setNotice({ kind: 'error', text: '保存文本失败，请检查浏览器存储权限' });
      });
  };

  const handleSelect = (row: CustomText): void => {
    writeCurrentCustomTextId(language, row.id);
    setCurrentId(row.id);
    setDraft(row.text);
    setNotice(null);
  };

  const handleDelete = async (): Promise<void> => {
    if (pendingDelete === null || deleting) return;
    setDeleting(true);

    try {
      await deleteCustomTextById(pendingDelete.id);
      const rows = (texts ?? []).filter((row) => row.id !== pendingDelete.id);
      setTexts(rows);

      if (currentId === pendingDelete.id) {
        // 删掉当前文本后自动切到最近更新的一篇；一篇不剩才回到空状态
        const next = rows[0] ?? null;
        writeCurrentCustomTextId(language, next?.id ?? null);
        setCurrentId(next?.id ?? null);
        setDraft(next?.text ?? '');
      }
      setPendingDelete(null);
      setNotice({ kind: 'ok', text: '文本已删除' });
    } catch (error: unknown) {
      console.error('删除自定义文本失败', error);
      setNotice({ kind: 'error', text: '删除失败，请稍后重试' });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <section className="page custom-page">
      <div className="page__nav">
        <BackButton
          label="返回闯关页"
          onClick={() => {
            navigate('/levels');
          }}
        />
      </div>

      <div className="page__head">
        <h1 className="page__title">自定义文本</h1>
      </div>

      <div className={texts !== null && texts.length > 0 ? 'custom-layout' : 'custom-layout custom-layout--single'}>
        <div className="custom-editor">
          <textarea
            className="custom-editor__input"
            value={draft}
            placeholder="空空如也 (・ω・)"
            spellCheck={false}
            onChange={(event) => {
              setDraft(event.target.value);
              setNotice(null);
            }}
          />
          <div className="custom-editor__actions">
            <input
              ref={fileRef}
              className="file-input"
              type="file"
              accept=".txt,.md,text/plain,text/markdown"
              onChange={(event) => {
                void handleFile(event);
              }}
            />
            <button
              type="button"
              className="button"
              onClick={() => {
                fileRef.current?.click();
              }}
            >
              上传文本
            </button>
            <button
              type="button"
              className="button button--primary"
              disabled={draft.trim().length === 0}
              onClick={handleStart}
            >
              开始练习
            </button>
          </div>

          {notice !== null ? (
            <p
              className={
                notice.kind === 'error'
                  ? 'data-status data-status--error'
                  : 'data-status data-status--ok'
              }
              role="status"
            >
              {notice.text}
            </p>
          ) : null}
        </div>

        {texts !== null && texts.length > 0 ? (
          <aside className="custom-list" aria-label="我的文本">
            <h2 className="custom-list__title">我的文本</h2>
            <ul className="custom-list__items">
              {texts.map((row) => (
                <li
                  className={
                    row.id === currentId ? 'custom-text-row custom-text-row--active' : 'custom-text-row'
                  }
                  key={row.id}
                >
                  <button
                    type="button"
                    className="custom-text-row__main"
                    title={previewOf(row.text)}
                    onClick={() => {
                      handleSelect(row);
                    }}
                  >
                    <span className="custom-text-row__preview">{previewOf(row.text)}</span>
                    <span className="custom-text-row__meta">
                      {row.text.length} 字 · {formatStartedAt(row.updatedAt)}
                    </span>
                  </button>
                  <button
                    type="button"
                    className="custom-text-row__delete"
                    aria-label="删除这篇文本"
                    title="删除"
                    onClick={() => {
                      setPendingDelete(row);
                    }}
                  >
                    删除
                  </button>
                </li>
              ))}
            </ul>
          </aside>
        ) : null}
      </div>

      <ConfirmDialog
        open={pendingDelete !== null}
        title="删除这篇文本？"
        confirmLabel="确认删除"
        danger
        busy={deleting}
        onCancel={() => {
          if (!deleting) setPendingDelete(null);
        }}
        onConfirm={() => {
          void handleDelete();
        }}
      >
        <p>文本会从本机删除，删除后不可恢复。</p>
        {pendingDelete !== null && currentId === pendingDelete.id ? (
          <p>它正是当前文本，删除后当前文本 PB 会从零开始。</p>
        ) : null}
      </ConfirmDialog>
    </section>
  );
}
