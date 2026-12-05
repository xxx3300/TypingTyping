/**
 * 专项题库(§10.3 / §11.1 M5)。
 *
 * 每个分组先维护 5 句短句(中文人工预注音),再按固定组合拼成 10 篇:
 * 每篇取 3 句,篇目比单句长,也不会出现「同一篇重复 10 次」。
 * 语料以 import 内联进 bundle,不运行时 fetch(§5 硬约束)。
 * 双写字母与 o/i/u 单字母组只练不检测:打反检测只覆盖最小对立项。
 */

import { DRILL_GROUPS } from '../core/drills';
import type { DrillGroupId, DrillText } from '../core/types';

interface DrillSentence {
  readonly text: string;
  /** 中文必填:带声调拼音,与汉字顺序一一对应;英文不填 */
  readonly pinyin?: string;
}

/** 每组 5 句的句库 */
const SENTENCES: Readonly<Record<DrillGroupId, readonly DrillSentence[]>> = {
  // ---------- 中文韵母:ie / ei ----------
  'zh-final-ie-ei': [
    {
      text: '姐姐写信谢谢妹妹，北边的雪已经停了。',
      pinyin: 'jiě jie xiě xìn xiè xie mèi mei běi biān de xuě yǐ jīng tíng le',
    },
    {
      text: '妹妹背着黑色的包，坐飞机去北方看雪。',
      pinyin: 'mèi mei bēi zhe hēi sè de bāo zuò fēi jī qù běi fāng kàn xuě',
    },
    {
      text: '谁把铁盒放在台阶上？请别忘记带走。',
      pinyin: 'shéi bǎ tiě hé fàng zài tái jiē shàng qǐng bié wàng jì dài zǒu',
    },
    {
      text: '这片叶子落在台阶上，颜色有点特别。',
      pinyin: 'zhè piàn yè zi luò zài tái jiē shàng yán sè yǒu diǎn tè bié',
    },
    {
      text: '妹妹说今天很累，想早点回家歇一歇。',
      pinyin: 'mèi mei shuō jīn tiān hěn lèi xiǎng zǎo diǎn huí jiā xiē yī xiē',
    },
  ],

  // ---------- 中文韵母:ing / in ----------
  'zh-final-ing-in': [
    {
      text: '今天心情很安静，听一首新歌，看窗外明亮的星星。',
      pinyin:
        'jīn tiān xīn qíng hěn ān jìng tīng yī shǒu xīn gē kàn chuāng wài míng liàng de xīng xing',
    },
    {
      text: '清晨的空气很轻，林子里传来鸟的叫声。',
      pinyin: 'qīng chén de kōng qì hěn qīng lín zi lǐ chuán lái niǎo de jiào shēng',
    },
    {
      text: '请把信放进信封，写清楚地址和姓名。',
      pinyin: 'qǐng bǎ xìn fàng jìn xìn fēng xiě qīng chǔ dì zhǐ hé xìng míng',
    },
    {
      text: '请把新买的信纸放进抽屉里，别弄乱了。',
      pinyin: 'qǐng bǎ xīn mǎi de xìn zhǐ fàng jìn chōu tì lǐ bié nòng luàn le',
    },
    {
      text: '清晨的公园很静，只有鸟在树间轻轻叫。',
      pinyin: 'qīng chén de gōng yuán hěn jìng zhǐ yǒu niǎo zài shù jiān qīng qīng jiào',
    },
  ],

  // ---------- 中文韵母:ang / an ----------
  'zh-final-ang-an': [
    {
      text: '天刚亮，爸爸在厨房做饭，香味飘到走廊。',
      pinyin: 'tiān gāng liàng bà ba zài chú fáng zuò fàn xiāng wèi piāo dào zǒu láng',
    },
    {
      text: '山上的风很大，我们站在高处看远方。',
      pinyin: 'shān shàng de fēng hěn dà wǒ men zhàn zài gāo chù kàn yuǎn fāng',
    },
    {
      text: '班长拿着红色的伞，慢慢走过操场。',
      pinyin: 'bān zhǎng ná zhe hóng sè de sǎn màn màn zǒu guò cāo chǎng',
    },
    {
      text: '广场上的人越来越多，大家都很高兴。',
      pinyin: 'guǎng chǎng shàng de rén yuè lái yuè duō dà jiā dōu hěn gāo xìng',
    },
    {
      text: '山间的泉水很凉，喝一口让人安心。',
      pinyin: 'shān jiān de quán shuǐ hěn liáng hē yī kǒu ràng rén ān xīn',
    },
  ],

  // ---------- 中文韵母:eng / en ----------
  'zh-final-eng-en': [
    {
      text: '风从门缝吹进来，灯下的影子轻轻晃动。',
      pinyin: 'fēng cóng mén fèng chuī jìn lái dēng xià de yǐng zi qīng qīng huàng dòng',
    },
    {
      text: '小城的人很早就起身，街上开始热闹。',
      pinyin: 'xiǎo chéng de rén hěn zǎo jiù qǐ shēn jiē shàng kāi shǐ rè nào',
    },
    {
      text: '春天的早晨，花坛边传来一阵歌声。',
      pinyin: 'chūn tiān de zǎo chén huā tán biān chuán lái yī zhèn gē shēng',
    },
    {
      text: '初春的风很冷，路上的行人走得很快。',
      pinyin: 'chū chūn de fēng hěn lěng lù shàng de xíng rén zǒu de hěn kuài',
    },
    {
      text: '教室里的灯还亮着，老师在认真备课。',
      pinyin: 'jiào shì lǐ de dēng hái liàng zhe lǎo shī zài rèn zhēn bèi kè',
    },
  ],

  // ---------- 中文韵母:ong / eng ----------
  'zh-final-ong-eng': [
    {
      text: '钟声从远处传来，风把窗子吹得响。',
      pinyin: 'zhōng shēng cóng yuǎn chù chuán lái fēng bǎ chuāng zi chuī de xiǎng',
    },
    {
      text: '空中的云很重，城市的灯一盏盏亮起来。',
      pinyin: 'kōng zhōng de yún hěn zhòng chéng shì de dēng yī zhǎn zhǎn liàng qǐ lái',
    },
    {
      text: '朋友们一起唱歌，声音在楼道里回荡。',
      pinyin: 'péng you men yī qǐ chàng gē shēng yīn zài lóu dào lǐ huí dàng',
    },
    {
      text: '天空中的风筝越飞越远，孩子们追着跑。',
      pinyin: 'tiān kōng zhōng de fēng zhēng yuè fēi yuè yuǎn hái zi men zhuī zhe pǎo',
    },
    {
      text: '老师傅做的汤很香，整条街都能闻到。',
      pinyin: 'lǎo shī fu zuò de tāng hěn xiāng zhěng tiáo jiē dōu néng wén dào',
    },
  ],

  // ---------- 中文韵母:uo / ou ----------
  'zh-final-uo-ou': [
    {
      text: '雨后的路上有水沟，走过去要小心。',
      pinyin: 'yǔ hòu de lù shàng yǒu shuǐ gōu zǒu guò qù yào xiǎo xīn',
    },
    {
      text: '周末我们去郊外，看秋天的落叶。',
      pinyin: 'zhōu mò wǒ men qù jiāo wài kàn qiū tiān de luò yè',
    },
    {
      text: '火车慢慢开过小站，窗口的灯光很柔和。',
      pinyin: 'huǒ chē màn màn kāi guò xiǎo zhàn chuāng kǒu de dēng guāng hěn róu hé',
    },
    {
      text: '周末的早上，我陪妈妈去菜市场买水果。',
      pinyin: 'zhōu mò de zǎo shàng wǒ péi mā ma qù cài shì chǎng mǎi shuǐ guǒ',
    },
    {
      text: '窗口的风有点凉，我把外套披在身上。',
      pinyin: 'chuāng kǒu de fēng yǒu diǎn liáng wǒ bǎ wài tào pī zài shēn shàng',
    },
  ],

  // ---------- 中文韵母:iao / ao ----------
  'zh-final-iao-ao': [
    {
      text: '小鸟在树梢上跳，风把树叶吹得飘起来。',
      pinyin: 'xiǎo niǎo zài shù shāo shàng tiào fēng bǎ shù yè chuī de piāo qǐ lái',
    },
    {
      text: '妈妈买了一袋苹果，放在桌上的小篮子里。',
      pinyin: 'mā ma mǎi le yī dài píng guǒ fàng zài zhuō shàng de xiǎo lán zi lǐ',
    },
    {
      text: '老师叫我们早点回家，路上不要跑跳。',
      pinyin: 'lǎo shī jiào wǒ men zǎo diǎn huí jiā lù shàng bù yào pǎo tiào',
    },
    {
      text: '树上的小鸟叫得很早，吵醒了整条街道。',
      pinyin: 'shù shàng de xiǎo niǎo jiào de hěn zǎo chǎo xǐng le zhěng tiáo jiē dào',
    },
    {
      text: '妈妈把香蕉放在桌上，叫我先洗手再吃。',
      pinyin: 'mā ma bǎ xiāng jiāo fàng zài zhuō shàng jiào wǒ xiān xǐ shǒu zài chī',
    },
  ],

  // ---------- 中文声母:zh / z ----------
  'zh-initial-zh-z': [
    {
      text: '早上，弟弟坐在桌前写字，窗外的树很安静。',
      pinyin: 'zǎo shàng dì di zuò zài zhuō qián xiě zì chuāng wài de shù hěn ān jìng',
    },
    {
      text: '这座城市的早晨很热闹，街上全是人。',
      pinyin: 'zhè zuò chéng shì de zǎo chén hěn rè nào jiē shàng quán shì rén',
    },
    {
      text: '组长正在整理资料，请大家稍等一下。',
      pinyin: 'zǔ zhǎng zhèng zài zhěng lǐ zī liào qǐng dà jiā shāo děng yī xià',
    },
    {
      text: '这只小猫总喜欢在沙发上睡觉。',
      pinyin: 'zhè zhī xiǎo māo zǒng xǐ huan zài shā fā shàng shuì jiào',
    },
    {
      text: '写字的时候坐直一点，眼睛离纸远一些。',
      pinyin: 'xiě zì de shí hou zuò zhí yī diǎn yǎn jing lí zhǐ yuǎn yī xiē',
    },
  ],

  // ---------- 中文声母:ch / c ----------
  'zh-initial-ch-c': [
    {
      text: '厨房里传来炒菜的声音，孩子在客厅唱歌。',
      pinyin: 'chú fáng lǐ chuán lái chǎo cài de shēng yīn hái zi zài kè tīng chàng gē',
    },
    {
      text: '春天来了，草地变绿，村口的小河也醒了。',
      pinyin: 'chūn tiān lái le cǎo dì biàn lǜ cūn kǒu de xiǎo hé yě xǐng le',
    },
    {
      text: '他穿着白衬衫，从车站走到茶馆。',
      pinyin: 'tā chuān zhe bái chèn shān cóng chē zhàn zǒu dào chá guǎn',
    },
    {
      text: '村口的小河很清，夏天常有孩子来玩。',
      pinyin: 'cūn kǒu de xiǎo hé hěn qīng xià tiān cháng yǒu hái zi lái wán',
    },
    {
      text: '厨师把菜端上桌，客人说味道不错。',
      pinyin: 'chú shī bǎ cài duān shàng zhuō kè rén shuō wèi dào bù cuò',
    },
  ],

  // ---------- 中文声母:sh / s ----------
  'zh-initial-sh-s': [
    {
      text: '山上的松树很密，风吹过时沙沙作响。',
      pinyin: 'shān shàng de sōng shù hěn mì fēng chuī guò shí shā shā zuò xiǎng',
    },
    {
      text: '上课的时候，老师让我们说说自己的想法。',
      pinyin: 'shàng kè de shí hou lǎo shī ràng wǒ men shuō shuō zì jǐ de xiǎng fǎ',
    },
    {
      text: '四月的河边，柳树的枝条垂到水面。',
      pinyin: 'sì yuè de hé biān liǔ shù de zhī tiáo chuí dào shuǐ miàn',
    },
    {
      text: '山脚下的小村庄很静，只有几声鸟叫。',
      pinyin: 'shān jiǎo xià de xiǎo cūn zhuāng hěn jìng zhǐ yǒu jǐ shēng niǎo jiào',
    },
    {
      text: '师傅说这道菜要少放盐，多撒点葱花。',
      pinyin: 'shī fu shuō zhè dào cài yào shǎo fàng yán duō sǎ diǎn cōng huā',
    },
  ],

  // ---------- 中文声母:l / n ----------
  'zh-initial-l-n': [
    {
      text: '老人坐在门口，手里拿着一本旧书。',
      pinyin: 'lǎo rén zuò zài mén kǒu shǒu lǐ ná zhe yī běn jiù shū',
    },
    {
      text: '南边的路很窄，两辆车勉强能通过。',
      pinyin: 'nán biān de lù hěn zhǎi liǎng liàng chē miǎn qiǎng néng tōng guò',
    },
    {
      text: '奶奶把牛奶放在桌上，叫我们趁热喝。',
      pinyin: 'nǎi nai bǎ niú nǎi fàng zài zhuō shàng jiào wǒ men chèn rè hē',
    },
    {
      text: '邻居家的老人每天早上去河边散步。',
      pinyin: 'lín jū jiā de lǎo rén měi tiān zǎo shàng qù hé biān sàn bù',
    },
    {
      text: '你把牛奶放进冰箱，别忘了关灯。',
      pinyin: 'nǐ bǎ niú nǎi fàng jìn bīng xiāng bié wàng le guān dēng',
    },
  ],

  // ---------- 中文声母:f / h ----------
  'zh-initial-f-h': [
    {
      text: '房间里的灯很亮，风从窗户吹进来。',
      pinyin: 'fáng jiān lǐ de dēng hěn liàng fēng cóng chuāng hu chuī jìn lái',
    },
    {
      text: '他喜欢喝热茶，也喜欢看窗外的风景。',
      pinyin: 'tā xǐ huan hē rè chá yě xǐ huan kàn chuāng wài de fēng jǐng',
    },
    {
      text: '放学以后，孩子们在操场上放风筝。',
      pinyin: 'fàng xué yǐ hòu hái zi men zài cāo chǎng shàng fàng fēng zhēng',
    },
    {
      text: '风吹过湖面，岸边的花轻轻晃动。',
      pinyin: 'fēng chuī guò hú miàn àn biān de huā qīng qīng huàng dòng',
    },
    {
      text: '孩子们放学回家，先洗手再吃饭。',
      pinyin: 'hái zi men fàng xué huí jiā xiān xǐ shǒu zài chī fàn',
    },
  ],

  // ---------- 中文声母:j / q / x ----------
  'zh-initial-j-q-x': [
    {
      text: '姐姐在街上买鞋，顺便去寄信。',
      pinyin: 'jiě jie zài jiē shàng mǎi xié shùn biàn qù jì xìn',
    },
    {
      text: '今天天气很好，我们一起去公园跑步。',
      pinyin: 'jīn tiān tiān qì hěn hǎo wǒ men yī qǐ qù gōng yuán pǎo bù',
    },
    {
      text: '小狗在院子里追蝴蝶，忽然又停下来。',
      pinyin: 'xiǎo gǒu zài yuàn zi lǐ zhuī hú dié hū rán yòu tíng xià lái',
    },
    {
      text: '小区门口新开了一家水果店，生意很好。',
      pinyin: 'xiǎo qū mén kǒu xīn kāi le yī jiā shuǐ guǒ diàn shēng yì hěn hǎo',
    },
    {
      text: '姐姐教我用旧报纸包书，说这样更整齐。',
      pinyin: 'jiě jie jiāo wǒ yòng jiù bào zhǐ bāo shū shuō zhè yàng gèng zhěng qí',
    },
  ],

  // ---------- 英文单字母:o / i / u ----------
  'en-vowels-o-i-u': [
    { text: 'olive oil is in the little blue bowl' },
    { text: 'the old owl sits on the oak and looks down' },
    { text: 'i will go out with my old brown coat' },
    { text: 'our little mouse is hiding under the sofa' },
    { text: 'you should try to focus on one thing' },
  ],

  // ---------- 英文组合:ie / ei ----------
  'en-pair-ie-ei': [
    {
      text: 'the thief tried to seize the field while neither piece of cheese pleased the chief',
    },
    {
      text: 'eight friends received their prizes and the ceiling seemed higher than the aisle',
    },
    {
      text: 'we believe this brief piece is enough and please keep your receipt in the envelope',
    },
    { text: 'the chief believes the field is quiet this evening' },
    { text: 'please keep the receipt and the piece of cheese' },
  ],

  // ---------- 英文组合:ou / uo ----------
  'en-pair-ou-uo': [
    { text: 'the young couple found the country road rough enough to slow down' },
    { text: 'we would shout if the soup were too hot to touch' },
    { text: 'a duo of scouts brought enough fruit for the journey home' },
    { text: 'the crowd shouted loud enough for the whole town' },
    { text: 'we found a small cloud above the mountain route' },
  ],

  // ---------- 英文组合:th / ht ----------
  'en-pair-th-ht': [
    { text: 'the path through the thicket was smooth and the weather held' },
    { text: 'both mother and brother thought the theatre was worth the trip' },
    { text: 'she thanked the author for the thoughtful gift and left' },
    { text: 'the weather was rather warm and the path was smooth' },
    { text: 'both brothers thought the author was worth thanking' },
  ],

  // ---------- 英文组合:双写字母 ----------
  'en-double': [
    { text: 'the little yellow ball rolled slowly down the hill' },
    { text: 'please call me after the meeting and we will fill the form' },
    { text: 'she kept the letter in a small green envelope' },
    { text: 'all the little children will meet at the old well' },
    { text: 'she will keep the yellow ribbon in a small box' },
  ],
};

/**
 * 10 篇的组合方式:每篇取 4 句且句句不重复。
 * 4 句比原单句长得多,也避免 10 篇里出现完全相同的句子顺序。
 * 固定组合保证同一篇每次打开完全一样,方便练习与比较。
 */
const COMBINATIONS: readonly (readonly [number, number, number, number])[] = [
  [0, 1, 2, 3],
  [1, 2, 3, 4],
  [2, 3, 4, 0],
  [3, 4, 0, 1],
  [4, 0, 1, 2],
  [0, 2, 4, 1],
  [1, 3, 0, 2],
  [2, 4, 1, 3],
  [3, 0, 2, 4],
  [4, 1, 3, 0],
];

/** 每组生成 10 篇;中文按句拼接(保留标点),英文用空格拼接 */
export const DRILL_TEXTS: readonly DrillText[] = DRILL_GROUPS.flatMap((group) => {
  const sentences = SENTENCES[group.id];

  return COMBINATIONS.map((combination, index) => {
    const picked = combination.map((sentenceIndex) => sentences[sentenceIndex]);
    const parts = picked.filter(
      (sentence): sentence is DrillSentence => sentence !== undefined,
    );

    return {
      id: `drill-${group.id}-${index + 1}`,
      groupId: group.id,
      language: group.language,
      text:
        group.language === 'zh'
          ? parts.map((sentence) => sentence.text).join('')
          : parts.map((sentence) => sentence.text).join(' '),
      ...(group.language === 'zh'
        ? { pinyin: parts.map((sentence) => sentence.pinyin ?? '').join(' ') }
        : {}),
    };
  });
});

/** 按分组 id 取专项文本,保持题库顺序 */
export function drillTextsFor(groupId: DrillGroupId): readonly DrillText[] {
  return DRILL_TEXTS.filter((text) => text.groupId === groupId);
}

/** 按 id 取一篇专项文本 */
export function getDrillText(id: string): DrillText | undefined {
  return DRILL_TEXTS.find((text) => text.id === id);
}
