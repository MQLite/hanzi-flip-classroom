export const QUESTION_BANK_SOURCES = [
  ['paradise','汉语乐园（1A–3B）'],
  ['textbook','中文乐园（新版）'],
  ['zhongwen','中文（暨南大学版）'],
  ['personal','个人 / 通用题库'],
  ['yct','YCT 词语练习'],
];

export const bankSourceOptions = QUESTION_BANK_SOURCES.map(([value,label]) =>
  `<option value="${value}">${label}</option>`).join('');
