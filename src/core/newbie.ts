/**
 * 新手村课程（M7）。
 *
 * 用户的设计：同一位置左右手对称为一关，先基准位，再上排、下排，
 * 最后一关用全字母句毕业。这里只放纯数据与解锁 / 达标判断，
 * 不碰 DOM、不读写存储；键盘指法映射也放在这里，便于单测。
 */

/** 手指。拇指不参与字母区，只留四指 */
export type Finger = 'pinky' | 'ring' | 'middle' | 'index';

/** 左手 / 右手 */
export type Hand = 'left' | 'right';

/** 课程章节。基准位 → 上排 → 下排 → 毕业 */
export type NewbieChapterId = 'home' | 'top' | 'bottom' | 'finale';

/** 一关的静态定义 */
export interface NewbieLesson {
  /** 1 起，顺序即解锁顺序 */
  readonly id: number;
  readonly chapter: NewbieChapterId;
  /** 卡片与顶栏标题，例如「F / J · 基准键」 */
  readonly title: string;
  /** 左右手对称的两个键；毕业关为 null */
  readonly leftKey: string | null;
  readonly rightKey: string | null;
  readonly leftFinger: Finger | null;
  readonly rightFinger: Finger | null;
  /** 进关前的指法提示 */
  readonly hint: string;
  /** 跟打时显示的小贴士 */
  readonly tip: string;
  /** 只含本关及之前已学键位的练习文本（小写 + 空格） */
  readonly text: string;
}

/** 通过标准：准确率 ≥ 95% */
export const NEWBIE_PASS_ACCURACY = 95;

/** 章节展示信息 */
export interface NewbieChapter {
  readonly id: NewbieChapterId;
  readonly title: string;
  readonly subtitle: string;
}

/** 章节顺序即展示顺序 */
export const NEWBIE_CHAPTERS: readonly NewbieChapter[] = [
  { id: 'home', title: '基准位', subtitle: '先把手指放对，再谈速度' },
  { id: 'top', title: '上排', subtitle: '从中指到小指，一根一根来' },
  { id: 'bottom', title: '下排', subtitle: '手腕别乱动，手指往下探' },
  { id: 'finale', title: '毕业', subtitle: '整张字母键盘，一次串起来' },
];

/**
 * 16 关。
 *
 * 文本经过设计：第 N 关只出现第 1–N 关学过的键，避免新手被没学过的字母劝退；
 * 每关约 40–50 个字符，打错 1–2 个仍有机会达到 95%。
 */
export const NEWBIE_LESSONS: readonly NewbieLesson[] = [
  {
    id: 1,
    chapter: 'home',
    title: 'F / J · 基准键',
    leftKey: 'f',
    rightKey: 'j',
    leftFinger: 'index',
    rightFinger: 'index',
    hint: '把左手食指放在 F，右手食指放在 J。两个键上都有小凸点，闭着眼睛也能摸到。',
    tip: '摸到凸点就停住，手腕悬空，别把重量压在手肘上。',
    text: 'ff jj fj jf ffj jjf fjf jfj ff jj fj jf',
  },
  {
    id: 2,
    chapter: 'home',
    title: 'D / K · 中指',
    leftKey: 'd',
    rightKey: 'k',
    leftFinger: 'middle',
    rightFinger: 'middle',
    hint: '中指从基准位向上一点就是 D 和 K。敲完立刻回到 F / J，不要留在上面。',
    tip: '每次按下 D 或 K，另外三根手指保持贴在基准位。',
    text: 'dd kk dk kd df jk fd kj dd kk dk kd',
  },
  {
    id: 3,
    chapter: 'home',
    title: 'S / L · 无名指',
    leftKey: 's',
    rightKey: 'l',
    leftFinger: 'ring',
    rightFinger: 'ring',
    hint: '无名指最容易偷懒。让 S 和 L 各归其位，其他手指不要跟着抬起来。',
    tip: '感觉无名指使不上劲是正常的，先求按准，不求按快。',
    text: 'ss ll sl ls sd lk ds kl ss ll sl ls',
  },
  {
    id: 4,
    chapter: 'home',
    title: 'A / ; · 小指',
    leftKey: 'a',
    rightKey: ';',
    leftFinger: 'pinky',
    rightFinger: 'pinky',
    hint: '小指负责 A 和分号。它们在最外侧，按完要主动收回基准位。',
    tip: '小指短，别用整条手臂去够；手掌位置保持不动。',
    text: 'aa ;; a; ;a as ;l sa l; aa ;; a; ;a',
  },
  {
    id: 5,
    chapter: 'home',
    title: 'G / H · 食指内伸',
    leftKey: 'g',
    rightKey: 'h',
    leftFinger: 'index',
    rightFinger: 'index',
    hint: '食指从 F / J 往中间伸一格就是 G / H。按完马上缩回凸点。',
    tip: 'G 和 H 是基准位里最远的两个键，慢一点没关系。',
    text: 'gg hh gh hg gf hj fg jh gg hh gh hg',
  },
  {
    id: 6,
    chapter: 'top',
    title: 'E / I · 上排中指',
    leftKey: 'e',
    rightKey: 'i',
    leftFinger: 'middle',
    rightFinger: 'middle',
    hint: '中指从 D / K 向上走一格，就是 E / I。上排不要用整只手去够。',
    tip: '按 E 或 I 时，食指仍然守着 F / J。',
    text: 'ee ii ei ie ed ik de ki ee ii ei ie',
  },
  {
    id: 7,
    chapter: 'top',
    title: 'R / U · 上排食指',
    leftKey: 'r',
    rightKey: 'u',
    leftFinger: 'index',
    rightFinger: 'index',
    hint: '食指从 F / J 斜上一步是 R / U。记住「斜上」，不是横着挪。',
    tip: '按 R / U 时手掌不要跟着转，靠食指自己伸展。',
    text: 'rr uu ru ur rf uj fr ju rr uu ru ur',
  },
  {
    id: 8,
    chapter: 'top',
    title: 'W / O · 上排无名指',
    leftKey: 'w',
    rightKey: 'o',
    leftFinger: 'ring',
    rightFinger: 'ring',
    hint: '无名指从 S / L 向上是 W / O。无名指容易连带中指一起动。',
    tip: '把动作拆开：先抬无名指，再落键，最后回位。',
    text: 'ww oo wo ow we oi ew io ww oo wo ow',
  },
  {
    id: 9,
    chapter: 'top',
    title: 'Q / P · 上排小指',
    leftKey: 'q',
    rightKey: 'p',
    leftFinger: 'pinky',
    rightFinger: 'pinky',
    hint: '小指从 A / ; 斜上是 Q / P。够不到就把手腕稍微平移一点，别翘起来。',
    tip: 'Q 和 P 在角落，按错很正常；看清再落指。',
    text: 'qq pp qp pq qa p; aq ;p qq pp qp pq',
  },
  {
    id: 10,
    chapter: 'top',
    title: 'T / Y · 上排内伸',
    leftKey: 't',
    rightKey: 'y',
    leftFinger: 'index',
    rightFinger: 'index',
    hint: '食指从 G / H 再向上，是 T / Y。上排的最后一对，按完回基准位。',
    tip: 'T / Y 容易和 R / U 混，先看目标再动手指。',
    text: 'tt yy ty yt tr yu rt uy tt yy ty yt',
  },
  {
    id: 11,
    chapter: 'bottom',
    title: 'V / M · 下排食指',
    leftKey: 'v',
    rightKey: 'm',
    leftFinger: 'index',
    rightFinger: 'index',
    hint: '食指从 F / J 向下是 V / M。往下探的时候，手腕别跟着掉下去。',
    tip: '下排键位低，手指要弯一点，用指尖按。',
    text: 'vv mm vm mv vf mj fv jm vv mm vm mv',
  },
  {
    id: 12,
    chapter: 'bottom',
    title: 'C / , · 下排中指',
    leftKey: 'c',
    rightKey: ',',
    leftFinger: 'middle',
    rightFinger: 'middle',
    hint: '中指从 D / K 向下是 C 和逗号。逗号用右手中指，不要用食指代劳。',
    tip: '逗号在英文里很常见，按完记得回到 K。',
    text: 'cc ,, c, ,c cd ,k dc k, cc ,, c, ,c',
  },
  {
    id: 13,
    chapter: 'bottom',
    title: 'X / . · 下排无名指',
    leftKey: 'x',
    rightKey: '.',
    leftFinger: 'ring',
    rightFinger: 'ring',
    hint: '无名指从 S / L 向下是 X 和句号。句号是小指旁边的邻居。',
    tip: '句号和 X 都用无名指，按完回到 S / L。',
    text: 'xx .. x. .x xs .l sx l. xx .. x. .x',
  },
  {
    id: 14,
    chapter: 'bottom',
    title: 'Z / / · 下排小指',
    leftKey: 'z',
    rightKey: '/',
    leftFinger: 'pinky',
    rightFinger: 'pinky',
    hint: '最后一对小指：Z 和斜杠。它们在最下角，够不到就轻轻转一下手腕。',
    tip: '小指按 Z / 斜杠时，手掌可以微调，但别整只手离开键盘。',
    text: 'zz // z/ /z za /; az ;/ zz // z/ /z',
  },
  {
    id: 15,
    chapter: 'bottom',
    title: 'B / N · 下排内伸',
    leftKey: 'b',
    rightKey: 'n',
    leftFinger: 'index',
    rightFinger: 'index',
    hint: '食指从 F / J 往中间下方伸，是 B / N。到这一关，26 个字母都见过了。',
    tip: 'B / N 在最中间，两个食指各走一半，不要一只手包办。',
    text: 'bb nn bn nb bv nm vb mn bb nn bn nb',
  },
  {
    id: 16,
    chapter: 'finale',
    title: '毕业挑战 · 全键盘',
    leftKey: null,
    rightKey: null,
    leftFinger: null,
    rightFinger: null,
    hint: '最后一关不学新键。用刚认识的整张字母键盘，把这句全字母的话打完整。',
    tip: '慢就是快。准确率 ≥ 95% 就毕业，速度以后再练。',
    text: 'the quick brown fox jumps over the lazy dog',
  },
];

/** 课程总数 */
export const NEWBIE_LESSON_COUNT = NEWBIE_LESSONS.length;

/** 按 id 取关；越界返回 undefined */
export function getNewbieLesson(id: number): NewbieLesson | undefined {
  return NEWBIE_LESSONS.find((lesson) => lesson.id === id);
}

/** 某一关是否解锁：第 1 关永远开放，其余要上一关已完成 */
export function isNewbieLessonUnlocked(
  id: number,
  completed: ReadonlySet<number>,
): boolean {
  if (id <= 1) return true;
  return completed.has(id - 1);
}

/** 当前应该练的下一关：第一个未完成的关卡；全部完成返回 null */
export function nextNewbieLessonId(
  completed: ReadonlySet<number>,
): number | null {
  for (const lesson of NEWBIE_LESSONS) {
    if (!completed.has(lesson.id)) return lesson.id;
  }
  return null;
}

/** 准确率是否达到通过线 */
export function isNewbiePassed(accuracy: number): boolean {
  return Number.isFinite(accuracy) && accuracy >= NEWBIE_PASS_ACCURACY;
}

/** 某一关（含）之前已经学过的键位；毕业关返回全部字母与标点 */
export function learnedKeysThrough(id: number): ReadonlySet<string> {
  const keys = new Set<string>();
  for (const lesson of NEWBIE_LESSONS) {
    if (lesson.id > id) break;
    if (lesson.leftKey !== null) keys.add(lesson.leftKey);
    if (lesson.rightKey !== null) keys.add(lesson.rightKey);
  }
  return keys;
}

/** 练习文本里出现的非空格字符是否都学过；用于测试课程顺序 */
export function textUsesLearnedKeys(
  text: string,
  id: number,
): boolean {
  const learned = learnedKeysThrough(id);
  for (const ch of text) {
    if (ch === ' ') continue;
    if (!learned.has(ch)) return false;
  }
  return true;
}

/** 键盘三排，用于指法示意图 */
export const KEYBOARD_ROWS: readonly (readonly string[])[] = [
  ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
  ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', ';'],
  ['z', 'x', 'c', 'v', 'b', 'n', 'm', ',', '.', '/'],
];

/** 键位 → 手与手指；未知键返回 null */
export function fingerForKey(key: string): { readonly hand: Hand; readonly finger: Finger } | null {
  const lower = key.toLowerCase();

  if ('qaz'.includes(lower)) return { hand: 'left', finger: 'pinky' };
  if ('wsx'.includes(lower)) return { hand: 'left', finger: 'ring' };
  if ('edc'.includes(lower)) return { hand: 'left', finger: 'middle' };
  if ('rfvtgb'.includes(lower)) return { hand: 'left', finger: 'index' };

  if ('yhnujm'.includes(lower)) return { hand: 'right', finger: 'index' };
  if ('ik,'.includes(lower)) return { hand: 'right', finger: 'middle' };
  if ('ol.'.includes(lower)) return { hand: 'right', finger: 'ring' };
  if ('p;/'.includes(lower)) return { hand: 'right', finger: 'pinky' };

  return null;
}
