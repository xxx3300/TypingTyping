import { useState, type ReactElement } from 'react';

import { HALF_CHARACTERS, pickRandom, type HalfCharacter } from '../characters';
import CrossfadeImage from './CrossfadeImage';

/**
 * 结果 / 统计 / 设置页底部的普通半身角色。
 *
 * 与打字页同款:低透明度、贴右下角、点击换图。
 * 星级情绪只用于打完一局后的 ResultOverlay,不用于历史结果页。
 */
export default function PageCompanion(): ReactElement {
  const [character, setCharacter] = useState<HalfCharacter>(() => pickRandom(HALF_CHARACTERS));

  return (
    <button
      type="button"
      className="page-companion"
      style={{ aspectRatio: character.aspect }}
      onClick={() => {
        setCharacter((current) => pickRandom(HALF_CHARACTERS, current));
      }}
      aria-label="换一个角色形象"
      title="主人，讨厌~"
    >
      <CrossfadeImage src={character.src} alt="" />
    </button>
  );
}
