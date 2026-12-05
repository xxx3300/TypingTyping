/**
 * 专项题库(§10.3 / §11.1 M5)。
 *
 * 中文每组 3 篇短句,全部自写并人工预注音;英文每组 3 段短句。
 * 语料以 import 内联进 bundle,不运行时 fetch(§5 硬约束)。
 * 双写字母组只练不检测:打反检测只覆盖最小对立项。
 */

import type { DrillGroupId, DrillText } from '../core/types';

/** 全部专项文本。每组连续 3 篇,id 为「drill-组名-序号」 */
export const DRILL_TEXTS: readonly DrillText[] = [
  // ---------- 中文韵母:ie / ei ----------
  {
    id: 'drill-zh-final-ie-ei-1',
    groupId: 'zh-final-ie-ei',
    language: 'zh',
    text: '姐姐写信谢谢妹妹，北边的雪已经停了。',
    pinyin: 'jiě jie xiě xìn xiè xie mèi mei běi biān de xuě yǐ jīng tíng le',
  },
  {
    id: 'drill-zh-final-ie-ei-2',
    groupId: 'zh-final-ie-ei',
    language: 'zh',
    text: '妹妹背着黑色的包，坐飞机去北方看雪。',
    pinyin: 'mèi mei bēi zhe hēi sè de bāo zuò fēi jī qù běi fāng kàn xuě',
  },
  {
    id: 'drill-zh-final-ie-ei-3',
    groupId: 'zh-final-ie-ei',
    language: 'zh',
    text: '谁把铁盒放在台阶上？请别忘记带走。',
    pinyin: 'shéi bǎ tiě hé fàng zài tái jiē shàng qǐng bié wàng jì dài zǒu',
  },

  // ---------- 中文韵母:ing / in ----------
  {
    id: 'drill-zh-final-ing-in-1',
    groupId: 'zh-final-ing-in',
    language: 'zh',
    text: '今天心情很安静，听一首新歌，看窗外明亮的星星。',
    pinyin:
      'jīn tiān xīn qíng hěn ān jìng tīng yī shǒu xīn gē kàn chuāng wài míng liàng de xīng xing',
  },
  {
    id: 'drill-zh-final-ing-in-2',
    groupId: 'zh-final-ing-in',
    language: 'zh',
    text: '清晨的空气很轻，林子里传来鸟的叫声。',
    pinyin: 'qīng chén de kōng qì hěn qīng lín zi lǐ chuán lái niǎo de jiào shēng',
  },
  {
    id: 'drill-zh-final-ing-in-3',
    groupId: 'zh-final-ing-in',
    language: 'zh',
    text: '请把信放进信封，写清楚地址和姓名。',
    pinyin: 'qǐng bǎ xìn fàng jìn xìn fēng xiě qīng chǔ dì zhǐ hé xìng míng',
  },

  // ---------- 中文韵母:ang / an ----------
  {
    id: 'drill-zh-final-ang-an-1',
    groupId: 'zh-final-ang-an',
    language: 'zh',
    text: '天刚亮，爸爸在厨房做饭，香味飘到走廊。',
    pinyin: 'tiān gāng liàng bà ba zài chú fáng zuò fàn xiāng wèi piāo dào zǒu láng',
  },
  {
    id: 'drill-zh-final-ang-an-2',
    groupId: 'zh-final-ang-an',
    language: 'zh',
    text: '山上的风很大，我们站在高处看远方。',
    pinyin: 'shān shàng de fēng hěn dà wǒ men zhàn zài gāo chù kàn yuǎn fāng',
  },
  {
    id: 'drill-zh-final-ang-an-3',
    groupId: 'zh-final-ang-an',
    language: 'zh',
    text: '班长拿着红色的伞，慢慢走过操场。',
    pinyin: 'bān zhǎng ná zhe hóng sè de sǎn màn màn zǒu guò cāo chǎng',
  },

  // ---------- 中文韵母:eng / en ----------
  {
    id: 'drill-zh-final-eng-en-1',
    groupId: 'zh-final-eng-en',
    language: 'zh',
    text: '风从门缝吹进来，灯下的影子轻轻晃动。',
    pinyin: 'fēng cóng mén fèng chuī jìn lái dēng xià de yǐng zi qīng qīng huàng dòng',
  },
  {
    id: 'drill-zh-final-eng-en-2',
    groupId: 'zh-final-eng-en',
    language: 'zh',
    text: '小城的人很早就起身，街上开始热闹。',
    pinyin: 'xiǎo chéng de rén hěn zǎo jiù qǐ shēn jiē shàng kāi shǐ rè nào',
  },
  {
    id: 'drill-zh-final-eng-en-3',
    groupId: 'zh-final-eng-en',
    language: 'zh',
    text: '春天的早晨，花坛边传来一阵歌声。',
    pinyin: 'chūn tiān de zǎo chén huā tán biān chuán lái yī zhèn gē shēng',
  },

  // ---------- 中文韵母:ong / eng ----------
  {
    id: 'drill-zh-final-ong-eng-1',
    groupId: 'zh-final-ong-eng',
    language: 'zh',
    text: '钟声从远处传来，风把窗子吹得响。',
    pinyin: 'zhōng shēng cóng yuǎn chù chuán lái fēng bǎ chuāng zi chuī de xiǎng',
  },
  {
    id: 'drill-zh-final-ong-eng-2',
    groupId: 'zh-final-ong-eng',
    language: 'zh',
    text: '空中的云很重，城市的灯一盏盏亮起来。',
    pinyin: 'kōng zhōng de yún hěn zhòng chéng shì de dēng yī zhǎn zhǎn liàng qǐ lái',
  },
  {
    id: 'drill-zh-final-ong-eng-3',
    groupId: 'zh-final-ong-eng',
    language: 'zh',
    text: '朋友们一起唱歌，声音在楼道里回荡。',
    pinyin: 'péng you men yī qǐ chàng gē shēng yīn zài lóu dào lǐ huí dàng',
  },

  // ---------- 中文韵母:uo / ou ----------
  {
    id: 'drill-zh-final-uo-ou-1',
    groupId: 'zh-final-uo-ou',
    language: 'zh',
    text: '雨后的路上有水沟，走过去要小心。',
    pinyin: 'yǔ hòu de lù shàng yǒu shuǐ gōu zǒu guò qù yào xiǎo xīn',
  },
  {
    id: 'drill-zh-final-uo-ou-2',
    groupId: 'zh-final-uo-ou',
    language: 'zh',
    text: '周末我们去郊外，看秋天的落叶。',
    pinyin: 'zhōu mò wǒ men qù jiāo wài kàn qiū tiān de luò yè',
  },
  {
    id: 'drill-zh-final-uo-ou-3',
    groupId: 'zh-final-uo-ou',
    language: 'zh',
    text: '火车慢慢开过小站，窗口的灯光很柔和。',
    pinyin: 'huǒ chē màn màn kāi guò xiǎo zhàn chuāng kǒu de dēng guāng hěn róu hé',
  },

  // ---------- 中文韵母:iao / ao ----------
  {
    id: 'drill-zh-final-iao-ao-1',
    groupId: 'zh-final-iao-ao',
    language: 'zh',
    text: '小鸟在树梢上跳，风把树叶吹得飘起来。',
    pinyin: 'xiǎo niǎo zài shù shāo shàng tiào fēng bǎ shù yè chuī de piāo qǐ lái',
  },
  {
    id: 'drill-zh-final-iao-ao-2',
    groupId: 'zh-final-iao-ao',
    language: 'zh',
    text: '妈妈买了一袋苹果，放在桌上的小篮子里。',
    pinyin: 'mā ma mǎi le yī dài píng guǒ fàng zài zhuō shàng de xiǎo lán zi lǐ',
  },
  {
    id: 'drill-zh-final-iao-ao-3',
    groupId: 'zh-final-iao-ao',
    language: 'zh',
    text: '老师叫我们早点回家，路上不要跑跳。',
    pinyin: 'lǎo shī jiào wǒ men zǎo diǎn huí jiā lù shàng bù yào pǎo tiào',
  },

  // ---------- 中文声母:zh / z ----------
  {
    id: 'drill-zh-initial-zh-z-1',
    groupId: 'zh-initial-zh-z',
    language: 'zh',
    text: '早上，弟弟坐在桌前写字，窗外的树很安静。',
    pinyin: 'zǎo shàng dì di zuò zài zhuō qián xiě zì chuāng wài de shù hěn ān jìng',
  },
  {
    id: 'drill-zh-initial-zh-z-2',
    groupId: 'zh-initial-zh-z',
    language: 'zh',
    text: '这座城市的早晨很热闹，街上全是人。',
    pinyin: 'zhè zuò chéng shì de zǎo chén hěn rè nào jiē shàng quán shì rén',
  },
  {
    id: 'drill-zh-initial-zh-z-3',
    groupId: 'zh-initial-zh-z',
    language: 'zh',
    text: '组长正在整理资料，请大家稍等一下。',
    pinyin: 'zǔ zhǎng zhèng zài zhěng lǐ zī liào qǐng dà jiā shāo děng yī xià',
  },

  // ---------- 中文声母:ch / c ----------
  {
    id: 'drill-zh-initial-ch-c-1',
    groupId: 'zh-initial-ch-c',
    language: 'zh',
    text: '厨房里传来炒菜的声音，孩子在客厅唱歌。',
    pinyin: 'chú fáng lǐ chuán lái chǎo cài de shēng yīn hái zi zài kè tīng chàng gē',
  },
  {
    id: 'drill-zh-initial-ch-c-2',
    groupId: 'zh-initial-ch-c',
    language: 'zh',
    text: '春天来了，草地变绿，村口的小河也醒了。',
    pinyin: 'chūn tiān lái le cǎo dì biàn lǜ cūn kǒu de xiǎo hé yě xǐng le',
  },
  {
    id: 'drill-zh-initial-ch-c-3',
    groupId: 'zh-initial-ch-c',
    language: 'zh',
    text: '他穿着白衬衫，从车站走到茶馆。',
    pinyin: 'tā chuān zhe bái chèn shān cóng chē zhàn zǒu dào chá guǎn',
  },

  // ---------- 中文声母:sh / s ----------
  {
    id: 'drill-zh-initial-sh-s-1',
    groupId: 'zh-initial-sh-s',
    language: 'zh',
    text: '山上的松树很密，风吹过时沙沙作响。',
    pinyin: 'shān shàng de sōng shù hěn mì fēng chuī guò shí shā shā zuò xiǎng',
  },
  {
    id: 'drill-zh-initial-sh-s-2',
    groupId: 'zh-initial-sh-s',
    language: 'zh',
    text: '上课的时候，老师让我们说说自己的想法。',
    pinyin: 'shàng kè de shí hou lǎo shī ràng wǒ men shuō shuō zì jǐ de xiǎng fǎ',
  },
  {
    id: 'drill-zh-initial-sh-s-3',
    groupId: 'zh-initial-sh-s',
    language: 'zh',
    text: '四月的河边，柳树的枝条垂到水面。',
    pinyin: 'sì yuè de hé biān liǔ shù de zhī tiáo chuí dào shuǐ miàn',
  },

  // ---------- 中文声母:l / n ----------
  {
    id: 'drill-zh-initial-l-n-1',
    groupId: 'zh-initial-l-n',
    language: 'zh',
    text: '老人坐在门口，手里拿着一本旧书。',
    pinyin: 'lǎo rén zuò zài mén kǒu shǒu lǐ ná zhe yī běn jiù shū',
  },
  {
    id: 'drill-zh-initial-l-n-2',
    groupId: 'zh-initial-l-n',
    language: 'zh',
    text: '南边的路很窄，两辆车勉强能通过。',
    pinyin: 'nán biān de lù hěn zhǎi liǎng liàng chē miǎn qiǎng néng tōng guò',
  },
  {
    id: 'drill-zh-initial-l-n-3',
    groupId: 'zh-initial-l-n',
    language: 'zh',
    text: '奶奶把牛奶放在桌上，叫我们趁热喝。',
    pinyin: 'nǎi nai bǎ niú nǎi fàng zài zhuō shàng jiào wǒ men chèn rè hē',
  },

  // ---------- 中文声母:f / h ----------
  {
    id: 'drill-zh-initial-f-h-1',
    groupId: 'zh-initial-f-h',
    language: 'zh',
    text: '房间里的灯很亮，风从窗户吹进来。',
    pinyin: 'fáng jiān lǐ de dēng hěn liàng fēng cóng chuāng hu chuī jìn lái',
  },
  {
    id: 'drill-zh-initial-f-h-2',
    groupId: 'zh-initial-f-h',
    language: 'zh',
    text: '他喜欢喝热茶，也喜欢看窗外的风景。',
    pinyin: 'tā xǐ huan hē rè chá yě xǐ huan kàn chuāng wài de fēng jǐng',
  },
  {
    id: 'drill-zh-initial-f-h-3',
    groupId: 'zh-initial-f-h',
    language: 'zh',
    text: '放学以后，孩子们在操场上放风筝。',
    pinyin: 'fàng xué yǐ hòu hái zi men zài cāo chǎng shàng fàng fēng zhēng',
  },

  // ---------- 中文声母:j / q / x ----------
  {
    id: 'drill-zh-initial-j-q-x-1',
    groupId: 'zh-initial-j-q-x',
    language: 'zh',
    text: '姐姐在街上买鞋，顺便去寄信。',
    pinyin: 'jiě jie zài jiē shàng mǎi xié shùn biàn qù jì xìn',
  },
  {
    id: 'drill-zh-initial-j-q-x-2',
    groupId: 'zh-initial-j-q-x',
    language: 'zh',
    text: '今天天气很好，我们一起去公园跑步。',
    pinyin: 'jīn tiān tiān qì hěn hǎo wǒ men yī qǐ qù gōng yuán pǎo bù',
  },
  {
    id: 'drill-zh-initial-j-q-x-3',
    groupId: 'zh-initial-j-q-x',
    language: 'zh',
    text: '小狗在院子里追蝴蝶，忽然又停下来。',
    pinyin: 'xiǎo gǒu zài yuàn zi lǐ zhuī hú dié hū rán yòu tíng xià lái',
  },

  // ---------- 英文组合:ie / ei ----------
  {
    id: 'drill-en-pair-ie-ei-1',
    groupId: 'en-pair-ie-ei',
    language: 'en',
    text: 'the thief tried to seize the field while neither piece of cheese pleased the chief',
  },
  {
    id: 'drill-en-pair-ie-ei-2',
    groupId: 'en-pair-ie-ei',
    language: 'en',
    text: 'eight friends received their prizes and the ceiling seemed higher than the aisle',
  },
  {
    id: 'drill-en-pair-ie-ei-3',
    groupId: 'en-pair-ie-ei',
    language: 'en',
    text: 'we believe this brief piece is enough and please keep your receipt in the envelope',
  },

  // ---------- 英文组合:ou / uo ----------
  {
    id: 'drill-en-pair-ou-uo-1',
    groupId: 'en-pair-ou-uo',
    language: 'en',
    text: 'the young couple found the country road rough enough to slow down',
  },
  {
    id: 'drill-en-pair-ou-uo-2',
    groupId: 'en-pair-ou-uo',
    language: 'en',
    text: 'we would shout if the soup were too hot to touch',
  },
  {
    id: 'drill-en-pair-ou-uo-3',
    groupId: 'en-pair-ou-uo',
    language: 'en',
    text: 'a duo of scouts brought enough fruit for the journey home',
  },

  // ---------- 英文组合:th / ht ----------
  {
    id: 'drill-en-pair-th-ht-1',
    groupId: 'en-pair-th-ht',
    language: 'en',
    text: 'the path through the thicket was smooth and the weather held',
  },
  {
    id: 'drill-en-pair-th-ht-2',
    groupId: 'en-pair-th-ht',
    language: 'en',
    text: 'both mother and brother thought the theatre was worth the trip',
  },
  {
    id: 'drill-en-pair-th-ht-3',
    groupId: 'en-pair-th-ht',
    language: 'en',
    text: 'she thanked the author for the thoughtful gift and left',
  },

  // ---------- 英文组合:双写字母 ----------
  {
    id: 'drill-en-double-1',
    groupId: 'en-double',
    language: 'en',
    text: 'the little yellow ball rolled slowly down the hill',
  },
  {
    id: 'drill-en-double-2',
    groupId: 'en-double',
    language: 'en',
    text: 'please call me after the meeting and we will fill the form',
  },
  {
    id: 'drill-en-double-3',
    groupId: 'en-double',
    language: 'en',
    text: 'she kept the letter in a small green envelope',
  },
];

/** 按分组 id 取专项文本,保持题库顺序 */
export function drillTextsFor(groupId: DrillGroupId): readonly DrillText[] {
  return DRILL_TEXTS.filter((text) => text.groupId === groupId);
}

/** 按 id 取一篇专项文本 */
export function getDrillText(id: string): DrillText | undefined {
  return DRILL_TEXTS.find((text) => text.id === id);
}
