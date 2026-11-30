import {getMolePool} from './mole-vocabulary.js';
import {getLessonSentences} from './lesson-sentences.js';
import {coursesForTextbook, filterCurriculum, textbookForSource} from './curriculum.js';
import {getSudokuCandidates} from './sudoku-vocabulary.js';

const PARADISE_TIME_WORDS = [
  ['早上', 'zǎo shang'], ['几点', 'jǐ diǎn'], ['半', 'bàn'], ['十二点', 'shí èr diǎn'], ['点', 'diǎn'],
  ['八点半', 'bā diǎn bàn'], ['晚上', 'wǎn shang'], ['现在', 'xiàn zài'], ['两点', 'liǎng diǎn'], ['六点', 'liù diǎn'],
];
const PARADISE_TIME_READING = [
  ['九只', 'jiǔ zhī'], ['小', 'xiǎo'], ['绵羊', 'mián yáng'], ['戴着', 'dài zhe'], ['小铃铛', 'xiǎo líng dang'],
  ['两只', 'liǎng zhī'], ['在', 'zài'], ['山上', 'shān shàng'], ['几只', 'jǐ zhī'], ['下山冈', 'xià shān gāng'],
];
const PARADISE_TIME_REVIEW = new Set(['早上', '几点', '半', '点', '晚上', '现在', '两点', '小', '在', '几只']);

const PARADISE_CALENDAR_CORE = [
  ['今天', 'jīn tiān'], ['昨天', 'zuó tiān'], ['明天', 'míng tiān'], ['星期', 'xīng qī'],
];
const PARADISE_CALENDAR_DIALOGUE = [
  ['星期日', 'xīng qī rì'], ['星期几', 'xīng qī jǐ'], ['几月', 'jǐ yuè'], ['几号', 'jǐ hào'],
  ['八月', 'bā yuè'], ['二十一号', 'èr shí yī hào'],
];
const PARADISE_CALENDAR_READING = [
  ['闹钟', 'nào zhōng'], ['太阳', 'tài yáng'], ['屋里', 'wū li'], ['昨晚', 'zuó wǎn'],
  ['睡觉', 'shuì jiào'], ['起床', 'qǐ chuáng'],
];
const PARADISE_CALENDAR_REVIEW = new Set(['星期几', '几月', '几号', '昨晚', '睡觉', '起床']);
const PARADISE_CALENDAR_DIALOGUE_DATES = [
  ['五月一号', 'wǔ yuè yī hào'], ['十一月十一号', 'shí yī yuè shí yī hào'],
  ['十二月二十五号', 'shí èr yuè èr shí wǔ hào'], ['六月十八号', 'liù yuè shí bā hào'],
  ['九月十号', 'jiǔ yuè shí hào'],
];
const PARADISE_CALENDAR_REVIEW_DATES = [
  ['二月十五号', 'èr yuè shí wǔ hào'], ['三月九号', 'sān yuè jiǔ hào'],
  ['四月二十号', 'sì yuè èr shí hào'], ['七月三十号', 'qī yuè sān shí hào'],
  ['十月十号', 'shí yuè shí hào'],
];
const paradiseCards = ({stage, lesson}, entries) => entries.map(([word, pinyin]) => ({id:`poison/paradise/${stage}/${lesson}/${word}`, word, pinyin}));

// Share the existing verified single-lesson pool; this game has no nine-word minimum.
export function getPoisonPool(selection,questions=[]){
  const pool=getMolePool({...selection,type:'mixed'},questions);
  const ordered=[...pool.words.filter(w=>w.word.length>1),...pool.words.filter(w=>w.word.length===1)];
  return {...pool,sentences:getLessonSentences(selection,questions),words:ordered.map(word=>({...word,id:word.id.replace(/^mole\//u,'poison/')}))};
}

export function getPoisonChallengePool(selection, questions = []) {
  const pool = getPoisonPool(selection, questions);
  const {source, stage, lesson, grade} = selection;
  if (source === 'paradise' && stage === '2A' && lesson === 3) {
    const words = paradiseCards(selection, PARADISE_TIME_WORDS);
    const readingWords = paradiseCards(selection, PARADISE_TIME_READING);
    const reviewWords = [...words, ...readingWords].filter(card => PARADISE_TIME_REVIEW.has(card.word));
    return {...pool, words, readingWords, reviewWords};
  }
  if (source === 'paradise' && stage === '2A' && lesson === 4) {
    const core = paradiseCards(selection, PARADISE_CALENDAR_CORE);
    const dialogue = paradiseCards(selection, PARADISE_CALENDAR_DIALOGUE);
    const reading = paradiseCards(selection, PARADISE_CALENDAR_READING);
    const review = [...dialogue, ...reading].filter(card => PARADISE_CALENDAR_REVIEW.has(card.word));
    return {
      ...pool,
      words:[...core, ...dialogue, ...paradiseCards(selection, PARADISE_CALENDAR_DIALOGUE_DATES)],
      defaultSelectionLimit:16,
      readingWords:[...core, ...reading],
      reviewWords:[...core, ...review, ...paradiseCards(selection, PARADISE_CALENDAR_REVIEW_DATES)],
    };
  }
  const textbook = textbookForSource(source);
  const course = source === 'personal' ? null : coursesForTextbook(textbook).find(item => item.stage === stage && item.lesson === lesson);
  if (source === 'paradise' && stage === '2A' && lesson === 5 && course?.vocabulary) {
    const entries = [...course.vocabulary.map(({word, pinyin}) => [word, pinyin]), ['不去', 'bú qù']];
    const pinyin = new Map(entries);
    const phrases = [
      ['去', '学校'], ['去', '邮局'], ['去', '公园'], ['去', '超市'], ['去', '图书馆'],
      ['不去', '商店'], ['不去', '学校'], ['不去', '车站'], ['不去', '公园'], ['不去', '超市'],
    ].filter(([action, place]) => pinyin.has(action) && pinyin.has(place))
      .map(([action, place]) => [action + place, `${pinyin.get(action)} ${pinyin.get(place)}`]);
    const sentences = phrases.map(([phrase, reading]) => [`我${phrase}。`, `Wǒ ${reading}.`]);
    return {
      ...pool,
      words:paradiseCards(selection, entries),
      readingWords:paradiseCards(selection, phrases),
      reviewWords:paradiseCards(selection, sentences),
    };
  }
  if (source === 'paradise' && course?.vocabulary) {
    const words = paradiseCards(selection, course.vocabulary.map(({word, pinyin}) => [word, pinyin]));
    const reading = getSudokuCandidates(selection, questions).words
      .filter(item => item.source.section?.includes('读一读')).slice(0, 12);
    if (reading.length === 1) {
      const extra = words.find(item => item.word !== reading[0].word);
      if (extra) reading.push(extra);
    }
    const readingWords = paradiseCards(selection, reading.map(({word, pinyin}) => [word, pinyin]));
    return {...pool, words, readingWords};
  }
  const scoped = source === 'personal' ? questions.filter(question => !question.textbook && question.grade === grade)
    : filterCurriculum(questions, {textbook, stage, lesson, scope:'lesson'});
  const characters = new Set(course?.characters ?? scoped.map(question => question.character));
  const characterCards = pool.words.filter(item => characters.has(item.word) && [...item.word].length === 1);
  const textbookWords = course?.vocabulary ? getSudokuCandidates(selection, questions).words : [];
  const reading = textbookWords.filter(item => item.source.section?.includes('读一读') && [...item.word].length > 1);
  const vocabulary = textbookWords.filter(item => item.source.section !== '课堂补充' && [...item.word].length > 1);
  const existingWords = new Map(pool.words.filter(item => [...item.word].length > 1).map(item => [item.word, item]));
  const examples = [...new Set(scoped.flatMap(question => question.words ?? []))]
    .filter(word => /^\p{Script=Han}{2,12}$/u.test(word))
    .map(word => existingWords.get(word) ?? {word});
  const preferred = reading.length ? reading : vocabulary.length ? vocabulary : examples;
  const extra = preferred.length === 1 ? [...vocabulary, ...examples].find(item => item.word !== preferred[0].word) : undefined;
  const readingWords = [...preferred.slice(0, 12), ...(extra ? [extra] : [])]
    .map(item => ({...item, id:`poison/reading/${item.word}`}));
  const words = characterCards.length >= 2 ? characterCards : [...characterCards, ...readingWords];
  return {...pool, words, readingWords};
}
