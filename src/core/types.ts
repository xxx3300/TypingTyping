/**
 * 领域类型与常量。
 *
 * 本文件只放类型声明与「全集」常量,不含任何业务逻辑,
 * 供 core / storage / ui 三层共同引用。引擎运行时行为在 engine.ts。
 */

/** 练习语言。英文走物理按键,中文走输入法上屏,指标口径不同 */
export type Language = 'en' | 'zh';

/**
 * 一局从哪来。
 *
 * level：闯关；custom：自定义文本（2026-12-05 起替代无尽）；
 * drill：专项练习（成绩单独统计，不进 PB、不进闯关星级）；
 * endless：旧无尽记录，只用于历史兼容，不再产生新记录。
 */
export type RunKind = 'level' | 'custom' | 'drill' | 'endless';

/**
 * 中文判分模式(§7.2)。
 *
 * hanzi: 系统中文输入法上屏,比对上屏的汉字
 * pinyin: 切英文键盘直接敲拼音字母,逐字母比对
 */
export type ZhMode = 'hanzi' | 'pinyin';

/**
 * 中文汉字字体预设(§9.7 / M3 验收反馈)。
 *
 * 只影响中文打字区的汉字;拼音、英文和界面文字不跟着变。
 * 用系统字体栈,不打包字体文件。
 */
export type ZhFont = 'kai' | 'xing' | 'song';

/** 中文字体全集。顺序即设置页展示顺序 */
export const ZH_FONTS = ['kai', 'xing', 'song'] as const satisfies readonly ZhFont[];

/**
 * 背景皮肤(§9.1)。
 *
 * none: 不装饰；keyboard: 字母键帽网格；glow: 鼠标光晕（仅深色）；
 * trail: 方格底纹 + 鼠标拖尾。
 */
export type SkinId = 'none' | 'keyboard' | 'glow' | 'trail';

/** 皮肤全集。顺序即设置页展示顺序 */
export const SKIN_IDS = ['none', 'keyboard', 'glow', 'trail'] as const satisfies readonly SkinId[];

/**
 * 打字字符配色预设(§9.3)。
 *
 * default: 默认绿 / 红；contrast: 高对比；colorblind: 红绿换蓝橙；
 * custom: 用户自选三个颜色。
 */
export type ColorPresetId = 'default' | 'contrast' | 'colorblind' | 'custom';

/** 配色预设全集。顺序即设置页展示顺序 */
export const COLOR_PRESET_IDS = [
  'default',
  'contrast',
  'colorblind',
  'custom',
] as const satisfies readonly ColorPresetId[];

/** 三个可配色的打字状态:正确 / 错误 / 当前光标 */
export interface TypingPalette {
  readonly correct: string;
  readonly wrong: string;
  readonly cursor: string;
}

/** 皮肤与配色偏好。全部只影响外观，不影响成绩 */
export interface AppearanceConfig {
  readonly skin: SkinId;
  /** 皮肤强度 0-1;实际不透明度上限为 0.18 × intensity(§9.2) */
  readonly intensity: number;
  /** 光晕 / 拖尾颜色 */
  readonly effectColor: string;
  readonly colorPreset: ColorPresetId;
  /** 仅 colorPreset === 'custom' 时生效 */
  readonly customColors: TypingPalette;
}

/**
 * 专项练习分组(§10.3)。
 *
 * 每组的成员是最小对立项:中文韵母 / 声母各两项(j/q/x 为三项),
 * 英文是容易打反的二元组;双写字母单独一组。
 */
export type DrillGroupId =
  | 'zh-final-ie-ei'
  | 'zh-final-ing-in'
  | 'zh-final-ang-an'
  | 'zh-final-eng-en'
  | 'zh-final-ong-eng'
  | 'zh-final-uo-ou'
  | 'zh-final-iao-ao'
  | 'zh-initial-zh-z'
  | 'zh-initial-ch-c'
  | 'zh-initial-sh-s'
  | 'zh-initial-l-n'
  | 'zh-initial-f-h'
  | 'zh-initial-j-q-x'
  | 'en-vowels-o-i-u'
  | 'en-pair-ie-ei'
  | 'en-pair-ou-uo'
  | 'en-pair-th-ht'
  | 'en-double';

/** 专项分组全集。顺序即题库 / 界面展示顺序 */
export const DRILL_GROUP_IDS = [
  'zh-final-ie-ei',
  'zh-final-ing-in',
  'zh-final-ang-an',
  'zh-final-eng-en',
  'zh-final-ong-eng',
  'zh-final-uo-ou',
  'zh-final-iao-ao',
  'zh-initial-zh-z',
  'zh-initial-ch-c',
  'zh-initial-sh-s',
  'zh-initial-l-n',
  'zh-initial-f-h',
  'zh-initial-j-q-x',
  'en-vowels-o-i-u',
  'en-pair-ie-ei',
  'en-pair-ou-uo',
  'en-pair-th-ht',
  'en-double',
] as const satisfies readonly DrillGroupId[];

/** 专项分组的大类。界面按它分栏 */
export type DrillCategory = 'zh-final' | 'zh-initial' | 'en';

/** 一个专项分组:标题 + 参与检测的最小对立项 */
export interface DrillGroup {
  readonly id: DrillGroupId;
  readonly language: Language;
  readonly category: DrillCategory;
  /** 展示标题,例如「ie / ei」 */
  readonly label: string;
  /**
   * 最小对立项。中文韵母 / 声母是拼音片段,英文是字母组合。
   * j/q/x 三项都属于同一组。
   */
  readonly members: readonly string[];
  /** 是否参与打反检测;双写字母只练不检测 */
  readonly detect: boolean;
}

/** 一篇专项练习文本 */
export interface DrillText {
  readonly id: string;
  readonly groupId: DrillGroupId;
  readonly language: Language;
  readonly text: string;
  /** 中文预注音(带声调),与汉字顺序一一对应;英文不填 */
  readonly pinyin?: string;
}

/**
 * 目标文本中单个字符的状态。
 *
 * idle:   还没输入
 * correct: 一次就输对
 * wrong:   当前显示为错误(严格模式下光标不前进时,下一次输入会覆盖这里)
 * fixed:   曾经打错,退格后改对了 —— 展示同 correct,但保留「按历史提交计准确率」的语义
 */
export type CharStatus = 'idle' | 'correct' | 'wrong' | 'fixed';

/** 暂停原因。idle = 连续 10 秒无输入;manual = 离开练习页或切走窗口 */
export type PauseReason = 'idle' | 'manual';

/**
 * 规范化后的输入事件。
 *
 * 硬约束:引擎只接收这个类型,不接收 DOM Event。
 * 所有事件都带 `t`(毫秒,由调用方提供,可来自 performance.now),
 * 保证引擎是纯函数、可在测试里完全控制时间。
 */
export type InputEvent =
  | { readonly type: 'char'; readonly ch: string; readonly t: number }
  | { readonly type: 'commit'; readonly text: string; readonly t: number }
  | { readonly type: 'backspace'; readonly t: number }
  | { readonly type: 'tick'; readonly t: number }
  | { readonly type: 'pause'; readonly t: number; readonly reason: PauseReason }
  | { readonly type: 'resume'; readonly t: number };

/** 创建引擎时的配置 */
export interface EngineOptions {
  /** 限时模式的时长上限;words / text 模式传 null 或省略 */
  readonly limitMs?: number | null;
  /** 严格模式:打错后光标不前进 */
  readonly strict?: boolean;
  /**
   * 速度单位。wpm = 每 5 个字符算 1 词(英文);cpm = 每个字符算 1 字(中文)。
   * 只影响每秒采样点的速度,不影响指标口径(指标由 metrics 按语言算)。
   */
  readonly speedUnit?: 'wpm' | 'cpm';
  /**
   * 字符等价判断。中文非严格模式下用它把「，」和「,」视为同一个字符(§7.1)。
   * 不传则严格逐字符比较。
   */
  readonly equivalent?: (expected: string, actual: string) => boolean;
}

/**
 * 一次按键或一次上屏的明细。
 * `t` 是墙钟毫秒,`activeT` 是排除暂停后的输入时间,采样与速度都用后者。
 */
export interface Keystroke {
  readonly t: number;
  readonly activeT: number;
  /** 提交时目标文本中的下标;超长输入等于目标长度。中文按字分组时用它归因 */
  readonly index: number;
  /** 目标文本(中文可能一次对应多个字) */
  readonly expected: string;
  /** 实际输入的内容 */
  readonly actual: string;
  readonly correct: boolean;
}

/**
 * 每秒采样点。
 * 速度口径:英文 WPM,中文 CPM,单位随 language 变化,由展示层负责标签。
 */
export interface SamplePoint {
  /** 相对开始的输入时间(毫秒),已排除暂停 */
  readonly t: number;
  /** 该秒内的即时净速度(正确字符),用于折线与一致性 */
  readonly speed: number;
  /** 该秒内的即时原始速度(全部字符,含错误) */
  readonly rawSpeed: number;
  /** 截至该采样点的累计准确率 0-100 */
  readonly accuracy: number;
  /** 该秒内的字符按键数/秒(含错误,不含退格) */
  readonly kps: number;
  /** 截至该采样点的累计错误字符数 */
  readonly errors: number;
}

/** 引擎状态。纯数据、可 JSON 序列化,便于单元测试与回放 */
export interface EngineState {
  readonly target: string;
  /** 光标所在的目标字符下标(按 Unicode 码点计) */
  readonly cursor: number;
  readonly status: readonly CharStatus[];
  /** 输入法尚未上屏的内容,只用于渲染,不计分(M3 用) */
  readonly composing: string;
  /** 第一个字符键按下的墙钟时间;未开始为 null */
  readonly startedAt: number | null;
  readonly endedAt: number | null;
  /** 最近一次事件/心跳的墙钟时间,指标用它算实时用时 */
  readonly now: number;
  /** 限时模式上限;其他模式为 null */
  readonly limitMs: number | null;
  readonly strict: boolean;
  /** 每秒采样点的速度除数:英文 5(按词算),中文 1(按字算) */
  readonly speedDivisor: number;
  /** 非严格模式下的字符等价判断;没有则为 null */
  readonly equivalent: ((expected: string, actual: string) => boolean) | null;
  readonly keystrokes: readonly Keystroke[];
  /** 当前暂停的起点;未暂停为 null */
  readonly pausedAt: number | null;
  readonly pauseReason: PauseReason | null;
  /** 已经结束的暂停总时长 */
  readonly pausedMs: number;
  /** 最近一次字符/退格输入时间,用于 10 秒空闲暂停 */
  readonly lastActivityAt: number | null;
  readonly samples: readonly SamplePoint[];
  /** 已生成采样点的输入时间(毫秒) */
  readonly lastSampleActiveMs: number;
  /** 连续正确提交字符数,只用于连击展示 */
  readonly consecutiveCorrect: number;
}

/** 一次练习的实时/结算指标 */
export interface PracticeMetrics {
  /** 有效输入时长(毫秒),已排除暂停 */
  readonly durationMs: number;
  /** 最终文本中的正确字符数(含改正后的) */
  readonly correctChars: number;
  /** 最终文本中已输入的字符数 */
  readonly typedChars: number;
  /** 历史总提交字符数(含被退格删掉的) */
  readonly submittedChars: number;
  /** 历史正确提交字符数 */
  readonly correctSubmissions: number;
  /** 历史错误提交字符数 */
  readonly errors: number;
  /** 历史提交的「字」数(中文按字分组;英文等于 submittedChars) */
  readonly submittedUnits: number;
  /** 净速度:英文 WPM,中文 CPM(字/分) */
  readonly netWpm: number;
  /** 原始速度:英文 WPM,中文 CPM(字/分) */
  readonly rawWpm: number;
  /** 准确率 0-100;没有提交时按 100 处理 */
  readonly accuracy: number;
  /** 每秒击键,含错误、不含退格与修饰键 */
  readonly kps: number;
  /** 一致性 0-100;样本不足 10 秒为 null,展示成「—」 */
  readonly consistency: number | null;
}

/** 星级 */
export type StarRating = 1 | 2 | 3 | 4 | 5;

/** 结算评级输入 */
export interface RatingInput {
  /** 净速度:英文 WPM,中文 CPM */
  readonly speed: number;
  /** 准确率 0-100 */
  readonly accuracy: number;
  readonly durationMs: number;
  /** 闯关关卡序号(1 起);自由练习 / 专项 / 无尽为 null 或省略 */
  readonly levelIndex?: number | null;
  /** 严格度 0-1,最右端 1 = 标准。默认 1 */
  readonly strictness?: number;
}

/** 结算评级结果 */
export interface RatingResult {
  /** 局太短时为 null */
  readonly stars: StarRating | null;
  readonly score: number | null;
  readonly speedScore: number;
  readonly accuracyScore: number;
  /** 本局实际使用的速度满分线 */
  readonly targetSpeed: number;
  readonly tooShort: boolean;
}

/** 一次完整练习的存档记录(M2 起使用) */
export interface Session {
  readonly id: string;
  /** 第一个字符键按下的墙钟时间;没开始就结束的局不会有记录 */
  readonly startedAt: number;
  readonly endedAt: number;
  readonly language: Language;
  readonly runKind: RunKind;
  /** runKind === 'level' 时为关卡序号 */
  readonly levelId?: number;
  /** runKind === 'drill' 时为专项分组 id */
  readonly drillId?: DrillGroupId;
  /** 有效输入时长(毫秒),已排除暂停 */
  readonly durationMs: number;
  /** 目标文本字符数 */
  readonly textLength: number;
  /** 最终文本中的正确字符数(含改正后的) */
  readonly correctChars: number;
  /** 最终文本中已输入的字符数 */
  readonly typedChars: number;
  /** 历史总提交字符数(含被退格删掉的) */
  readonly submittedChars: number;
  /** 历史错误提交字符数 */
  readonly errors: number;
  /** 净速度:英文为 WPM,中文为「字/分」,按 language 区分口径 */
  readonly wpm: number;
  /** 原始速度:含错误的输入量 */
  readonly rawWpm: number;
  /** 准确率 0-100 */
  readonly accuracy: number;
  /** 一致性 0-100;样本不足 10 秒为 null,展示成「—」 */
  readonly consistency: number | null;
  /** 每秒击键,含错误、不含退格与修饰键 */
  readonly kps: number;
  /** 逐键错误次数。英文有效,中文退化为空对象 */
  readonly errorsByKey: Readonly<Record<string, number>>;
  /** 中文判分模式;英文记录没有这个字段 */
  readonly zhMode?: ZhMode;
  /** 结算星级;局太短为 null */
  readonly stars: StarRating | null;
  /** 结算综合分;局太短为 null */
  readonly score: number | null;
  /** 本局每秒采样点;结果页/M4 趋势用 */
  readonly samples: readonly SamplePoint[];
  /** 使用了哪份语料 */
  readonly contentId?: string;
}

/** 语言全集。顺序即设置页展示顺序 */
export const LANGUAGES = ['en', 'zh'] as const satisfies readonly Language[];

/** 来源全集。顺序即界面展示顺序 */
export const RUN_KINDS = ['level', 'custom', 'drill', 'endless'] as const satisfies readonly RunKind[];

/** 星级全集 */
export const STAR_RATINGS = [1, 2, 3, 4, 5] as const satisfies readonly StarRating[];

/** 判断是否为支持的语言,用于校验外部输入(如导入的 JSON) */
export function isLanguage(value: unknown): value is Language {
  return typeof value === 'string' && (LANGUAGES as readonly string[]).includes(value);
}

/** 判断是否为支持的来源,用于校验外部输入 */
export function isRunKind(value: unknown): value is RunKind {
  return typeof value === 'string' && (RUN_KINDS as readonly string[]).includes(value);
}

/** 判断是否为合法星级 */
export function isStarRating(value: unknown): value is StarRating {
  return (STAR_RATINGS as readonly unknown[]).includes(value);
}

/** 判断是否为支持的中文判分模式 */
export function isZhMode(value: unknown): value is ZhMode {
  return value === 'hanzi' || value === 'pinyin';
}

/** 判断是否为支持的中文字体 */
export function isZhFont(value: unknown): value is ZhFont {
  return typeof value === 'string' && (ZH_FONTS as readonly string[]).includes(value);
}

/** 判断是否为支持的皮肤 */
export function isSkinId(value: unknown): value is SkinId {
  return typeof value === 'string' && (SKIN_IDS as readonly string[]).includes(value);
}

/** 判断是否为支持的配色预设 */
export function isColorPresetId(value: unknown): value is ColorPresetId {
  return (
    typeof value === 'string' &&
    (COLOR_PRESET_IDS as readonly string[]).includes(value)
  );
}

/** 判断是否为支持的专项分组 */
export function isDrillGroupId(value: unknown): value is DrillGroupId {
  return typeof value === 'string' && (DRILL_GROUP_IDS as readonly string[]).includes(value);
}

/**
 * 练习偏好。只存严格模式这类界面偏好,不是成绩。
 * M1.1 起档位由首页/关卡决定,不再存 wordCount / durationSec。
 */
export interface PracticeConfig {
  readonly strict: boolean;
  /** 打反检测：开启后推断最小对立项的互换,达阈值时结算页提示专项(§10.3) */
  readonly detectReversal: boolean;
  /** 评级严格度 0-1,最右端 1 = 标准;只缩放速度满分线(§8.3) */
  readonly strictness: number;
}

/** 中文内容类型:常用字 / 常用词 / 带注音短文 */
export type ChineseLevelKind = 'chars' | 'words' | 'text';
/** 一篇内置中文短文(带预注音) */
export interface ChineseText {
  readonly id: string;
  readonly title: string;
  readonly author: string;
  readonly source: string;
  readonly text: string;
  /** 与 text 中汉字顺序一一对应的带声调拼音,空格分隔 */
  readonly pinyin: string;
}

/**
 * 注音后的中文文本。pinyin 与 letters 都按「码点」对齐,
 * 标点、空格等非汉字位置为 null。
 */
export interface AnnotatedChinese {
  readonly text: string;
  /** 带声调拼音,展示用 */
  readonly pinyin: readonly (string | null)[];
  /** 无声调、可直接敲的字母(ü 写作 v),pinyin 模式比对用 */
  readonly letters: readonly (string | null)[];
}

/**
 * 中文计「字」单元。[start, end) 是引擎目标里的下标区间;
 * 汉字模式一个汉字一格,拼音模式一个音节的所有字母算一格。
 */
export interface ZhUnit {
  readonly charIndex: number;
  readonly start: number;
  readonly end: number;
}

/** 中文目标文本在某种判分模式下的引擎目标与展示信息 */
export interface ZhRunTarget {
  readonly mode: ZhMode;
  /** 引擎目标:汉字模式是原文,拼音模式是无声调字母串 */
  readonly target: string;
  /** 展示用原文(始终是汉字与标点) */
  readonly display: string;
  /** 引擎目标的每个下标属于原文第几个码点 */
  readonly owner: readonly number[];
  /** 计「字」单元(只含汉字) */
  readonly units: readonly ZhUnit[];
}

/**
 * 一关的静态定义（M6 正式语料）。
 *
 * 每一关都是一段成品文本，不再运行时抽词 / 抽字。
 * 中文带预注音；英文是纯 ASCII 文本。
 */
export interface LevelDefinition {
  /** 关卡序号，从 1 开始，中英各自独立编号 */
  readonly id: number;
  readonly language: Language;
  /** 章节 id，例如 zh-01 / en-03 */
  readonly chapterId: string;
  /** 章节标题（中文是篇名，英文是短关键词） */
  readonly chapterTitle: string;
  /** 英文篇名的中文翻译；只在章节标题处展示，不进正文与关卡卡片 */
  readonly chapterTitleZh?: string;
  readonly chapterAuthor: string;
  readonly chapterSource: string;
  /** 卡片与打字页标题，例如「春（一）」/「Pride 1」 */
  readonly title: string;
  /** 英文原书名；中文不填 */
  readonly workTitle?: string;
  readonly author: string;
  readonly source: string;
  readonly text: string;
  /** 中文逐字预注音；英文不填 */
  readonly pinyin?: string;
}

/** 一个章节：同一篇作品连续拆出的若干关 */
export interface LevelChapter {
  readonly id: string;
  readonly language: Language;
  readonly title: string;
  readonly author: string;
  readonly source: string;
  readonly levels: readonly LevelDefinition[];
  /** 英文篇名的中文翻译 */
  readonly titleZh?: string;
}

/** 当前这一局从哪来。旧无尽记录只在 Session 历史里保留，不再生成新局 */
export type PracticeRun =
  | { readonly kind: 'level'; readonly level: LevelDefinition }
  | {
      readonly kind: 'custom';
      readonly language: Language;
      readonly text: string;
      /** 当前文本标识；PB 只统计同一标识的局 */
      readonly contentId: string;
    }
  | {
      readonly kind: 'drill';
      readonly language: Language;
      readonly groupId: DrillGroupId;
      /** 训练文本 id；写进 Session.contentId,只作历史标记 */
      readonly textId: string;
      readonly text: string;
      /** 中文预注音;英文不填 */
      readonly pinyin?: string;
    }
  | { readonly kind: 'newbie'; readonly text: string };
