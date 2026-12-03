export function shuffleYctChoices(size, random = Math.random) {
  const indexes = Array.from({length:size}, (_, index) => index);
  for (let index = size - 1; index > 0; index--) {
    const swap = Math.floor(random() * (index + 1));
    [indexes[index], indexes[swap]] = [indexes[swap], indexes[index]];
  }
  return indexes;
}

export function isYctAnswered(question, response) {
  if (question.kind === 'choice') return Number.isInteger(response) && response >= 0 && response < question.options.length;
  if (question.kind === 'order') return Array.isArray(response) && response.length === question.tokens.length &&
    new Set(response).size === question.tokens.length &&
    response.every(index => Number.isInteger(index) && index >= 0 && index < question.tokens.length);
  return typeof response === 'string' && Boolean(response.trim());
}

export function yctResponseText(question, response) {
  if (question.kind === 'choice') {
    const option = question.options[response];
    return typeof option === 'string' ? option : option?.text ?? '';
  }
  if (question.kind === 'order') return Array.isArray(response) ? response.map(index => question.tokens[index]).join('') : '';
  return typeof response === 'string' ? response.normalize('NFC').trim() : '';
}

export function gradeYct(questions, responses) {
  const sections = {};
  let correct = 0;
  const results = questions.map((question,index) => {
    const response = responses[index];
    const expected = question.kind === 'choice' ? [yctResponseText(question,question.answer)] : question.answer;
    const selected = yctResponseText(question,response);
    const matches = question.kind === 'choice' ? response === question.answer : expected.includes(selected);
    const right = isYctAnswered(question,response) && matches;
    const section = sections[question.section] ??= {correct:0, total:0};
    section.total++;
    if (right) {
      correct++;
      section.correct++;
    }
    return {index, question, right, selected, expected};
  });
  return {correct,total:questions.length,sections,results};
}
