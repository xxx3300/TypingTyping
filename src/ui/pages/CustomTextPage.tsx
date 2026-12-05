import { useEffect, useRef, useState, type ChangeEvent, type ReactElement } from 'react';

import { createCustomText } from '../../core/custom';
import { readCustomText, writeCustomText } from '../../storage/custom-text';
import BackButton from '../components/BackButton';
import { navigate } from '../router';
import { usePracticeStore } from '../state/practice-store';

/**
 * 自定义文本页：上传 / 粘贴自己的文本，替代原无尽模式。
 *
 * 没有文本时只显示「空空如也」+ 颜文字，不写其他说明。
 * 文本更新后内容标识变化，当前文本 PB 从零开始。
 */
export default function CustomTextPage(): ReactElement {
  const language = usePracticeStore((state) => state.language);
  const startCustom = usePracticeStore((state) => state.startCustom);
  const fileRef = useRef<HTMLInputElement>(null);
  const [text, setText] = useState('');

  useEffect(() => {
    const current = readCustomText();
    if (current !== null && current.language === language) {
      setText(current.text);
    } else {
      setText('');
    }
  }, [language]);

  const handleFile = async (event: ChangeEvent<HTMLInputElement>): Promise<void> => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    try {
      setText(await file.text());
    } catch (error: unknown) {
      console.error('读取文本文件失败', error);
    }
  };

  const handleStart = (): void => {
    const custom = createCustomText(language, text, Date.now());
    if (custom === null) return;

    writeCustomText(custom);
    startCustom(custom.text, custom.id);
    navigate('/practice');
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

      <div className="custom-editor">
        <textarea
          className="custom-editor__input"
          value={text}
          placeholder="空空如也 (・ω・)"
          spellCheck={false}
          onChange={(event) => {
            setText(event.target.value);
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
            disabled={text.trim().length === 0}
            onClick={handleStart}
          >
            开始练习
          </button>
        </div>
      </div>
    </section>
  );
}
