// YCT（一级）旧版样卷听力，第 1–20 题与各部分例题。按原文提取词语和短语。
const sample = [
  ['第一部分 · 身体', '这是我的手。', [
    ['口', 'kǒu', 'mouth'], ['耳朵', 'ěrduo', 'ear'], ['头发', 'tóufa', 'hair'],
    ['个子', 'gèzi', 'height'], ['眼睛', 'yǎnjing', 'eye'], ['手', 'shǒu', 'hand'], ['鼻子', 'bízi', 'nose'],
  ]],
  ['第二部分 · 人和个子', '爸爸的个子很高。', [
    ['中国人', 'Zhōngguórén', 'Chinese person'], ['我', 'wǒ', 'I / me'],
    ['和', 'hé', 'and / with'], ['爸爸', 'bàba', 'dad'], ['我和爸爸', 'wǒ hé bàba', 'dad and I'],
    ['个子', 'gèzi', 'height'], ['很', 'hěn', 'very'], ['高', 'gāo', 'tall'], ['很高', 'hěn gāo', 'very tall'],
  ]],
  ['第二部分 · 吃的、动物和心情', '我爱吃苹果。', [
    ['吃', 'chī', 'eat'], ['苹果', 'píngguǒ', 'apple'], ['吃苹果', 'chī píngguǒ', 'eat an apple'],
    ['鸟', 'niǎo', 'bird'], ['多', 'duō', 'many'], ['很多', 'hěn duō', 'a lot of'],
    ['不', 'bù', 'not'], ['高兴', 'gāoxìng', 'happy'], ['不高兴', 'bù gāoxìng', 'unhappy'],
  ]],
  ['第三部分 · 比大小和说时间', '我的眼睛小。', [
    ['你', 'nǐ', 'you'], ['的', 'de', 'shows possession'], ['你的', 'nǐ de', 'your / yours'],
    ['我的', 'wǒ de', 'my / mine'], ['大', 'dà', 'big'], ['小', 'xiǎo', 'small'],
    ['现在', 'xiànzài', 'now'], ['点', 'diǎn', 'o’clock'], ['四点', 'sì diǎn', 'four o’clock'],
  ]],
  ['第三部分 · 见面和饮食', '我喝牛奶。', [
    ['认识', 'rènshi', 'know / meet'], ['认识你', 'rènshi nǐ', 'meet you'],
    ['很高兴', 'hěn gāoxìng', 'very happy / glad'], ['他', 'tā', 'he'],
    ['喝', 'hē', 'drink'], ['牛奶', 'niúnǎi', 'milk'], ['喝牛奶', 'hē niúnǎi', 'drink milk'],
    ['面条儿', 'miàntiáor', 'noodles'],
  ]],
  ['第三部分 · 去哪里', '他去商店。', [
    ['我们', 'wǒmen', 'we / us'], ['去', 'qù', 'go'], ['商店', 'shāngdiàn', 'shop'],
    ['去商店', 'qù shāngdiàn', 'go to the shop'], ['这', 'zhè', 'this'], ['是', 'shì', 'to be'],
    ['这是', 'zhè shì', 'this is'],
  ]],
  ['第四部分 · 日期', '今天是七月二号。', [
    ['明天', 'míngtiān', 'tomorrow'], ['七', 'qī', 'seven'], ['月', 'yuè', 'month'],
    ['七月', 'qī yuè', 'July'], ['几', 'jǐ', 'how many'], ['号', 'hào', 'day of the month'],
    ['几号', 'jǐ hào', 'what day'], ['几月几号', 'jǐ yuè jǐ hào', 'what date'], ['七月几号', 'qī yuè jǐ hào', 'what day in July'],
  ]],
  ['第四部分 · 日期和数字', '七月二号我去学校。', [
    ['二', 'èr', 'two'], ['四', 'sì', 'four'], ['六', 'liù', 'six'], ['七', 'qī', 'seven'],
    ['二号', 'èr hào', 'the second'], ['七月二号', 'qī yuè èr hào', 'July 2'],
  ]],
  ['第四部分 · 年龄和食物', '我爱吃鱼。', [
    ['岁', 'suì', 'years old'], ['几岁', 'jǐ suì', 'how old'], ['六', 'liù', 'six'],
    ['六岁', 'liù suì', 'six years old'], ['什么', 'shénme', 'what'],
    ['吃什么', 'chī shénme', 'eat what'], ['鱼', 'yú', 'fish'], ['吃鱼', 'chī yú', 'eat fish'],
  ]],
  ['第四部分 · 家人和老师', '我爱我的妈妈。', [
    ['妈妈', 'māma', 'mum'], ['爱', 'ài', 'love'], ['吗', 'ma', 'yes/no question word'],
    ['爱你', 'ài nǐ', 'love you'], ['她', 'tā', 'she'], ['谁', 'shéi', 'who'],
    ['老师', 'lǎoshī', 'teacher'], ['我们的', 'wǒmen de', 'our / ours'],
  ]],
  ['第四部分 · 学校', '今天我去学校。', [
    ['今天', 'jīntiān', 'today'], ['在', 'zài', 'be at / in'], ['哪儿', 'nǎr', 'where'],
    ['在哪儿', 'zài nǎr', 'where is it?'], ['学校', 'xuéxiào', 'school'], ['在学校', 'zài xuéxiào', 'at school'],
  ]],
];

export const YCT_GAMES = ['mole', 'maze', 'poison'];
export const YCT_LISTENING_GROUPS = sample.map(([title], index) => ({lesson:index + 1, title}));

export function getYctListeningPool(lesson, mode) {
  const [title, sentence, rows] = sample[lesson - 1] ?? sample[0];
  return {
    label:`YCT 一级 · 听力 · ${title}`,
    note:'根据样卷听力原文整理。',
    words:rows.map(([word, pinyin, english]) => ({id:`${mode}/yct/${lesson}/${word}`, word, pinyin, english})),
    sentences:[{id:`yct-antidote/${lesson}`, sentence}],
  };
}
