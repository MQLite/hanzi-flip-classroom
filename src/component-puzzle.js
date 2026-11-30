import {FORM_CATALOG} from './construction-data.js';
import {getPuzzleRound} from './construction-core.js';

const PART_NUMBERS = '一二三四五六七八';

function node(tag, text, className) {
  const element = document.createElement(tag);
  if (text !== undefined) element.textContent = text;
  if (className) element.className = className;
  return element;
}

function button(label, className, onClick) {
  const element = node('button', label, className);
  element.type = 'button';
  element.onclick = onClick;
  return element;
}

function componentShape(component, renderGlyph, className = 'part-shape') {
  const shape = node('span', undefined, className);
  renderGlyph(shape, component.example.character, component.example.indices, {fit:true});
  return shape;
}

function introductions(pool, renderGlyph) {
  const details = node('details', undefined, 'component-introductions');
  details.append(node('summary', `${pool.introductionLabel} · ${pool.newComponents.length}`));
  const list = node('div', undefined, 'component-intro-list');
  for (const component of pool.newComponents) {
    const item = node('article');
    item.append(componentShape(component, renderGlyph, 'intro-glyph'), node('strong', component.name), node('p', component.english));
    list.append(item);
  }
  if (!pool.newComponents.length) list.append(node('p', '本课使用的这些部件已在此前课次出现，可以复习。'));
  details.append(list);
  return details;
}

function coverage(pool) {
  const box = node('div', undefined, 'construction-coverage');
  if (pool.independent.length) box.append(node('p', `独体字或规范中保留为整体的部件：${pool.independent.join('、')}。这些字不强拆，可到“笔画很忙”练习。`));
  if (pool.excluded.length) box.append(node('p', `这些字暂不出拼图题：${pool.excluded.join('、')}。可继续做笔画练习。`));
  if (pool.unsupported.length) box.append(node('p', `尚无核定资料：${pool.unsupported.join('、')}。本轮先练习已核定的字。`));
  return box;
}

function references() {
  const details = node('details', undefined, 'construction-references');
  details.append(node('summary', '教学资料依据'), node('p', '部件参考《现代常用独体字规范》《现代常用字部件及部件名称规范》；笔顺参考《通用规范汉字笔顺规范》，笔名参考教育部书法教育指导纲要。组合部件不等于最小部件，英文说明不作字源推断。'));
  return details;
}

function animatePart(root, source, target, origin) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !source.animate) return;

  const startTop = Math.max(6, Math.min(origin.top, window.innerHeight - origin.height - 6));
  const end = target.getBoundingClientRect();
  const x = end.left + (end.width - origin.width) / 2 - origin.left;
  const y = end.top + (end.height - origin.height) / 2 - startTop;
  const scale = Math.min(end.width / origin.width, end.height / origin.height);
  const ghost = source.cloneNode(true);
  ghost.classList.add('puzzle-part-flight');
  ghost.setAttribute('aria-hidden', 'true');
  ghost.tabIndex = -1;
  ghost.style.left = origin.left + 'px';
  ghost.style.top = startTop + 'px';
  ghost.style.width = origin.width + 'px';
  ghost.style.height = origin.height + 'px';
  root.querySelector('.component-puzzle').append(ghost);

  target.classList.add('is-landing');
  const motion = ghost.animate([
    {transform:'translate(0px, 0px) scale(1)'},
    {transform:'translate(0px, -20px) scale(1.25)', offset:.3},
    {transform:'translate(' + x + 'px, ' + y + 'px) scale(' + scale + ')'},
  ], {duration:620, easing:'cubic-bezier(.22,.65,.28,1)'});
  const settle = () => {
    ghost.remove();
    target.classList.remove('is-landing');
  };
  motion.onfinish = motion.oncancel = settle;
}

function pickPart(root, source, palette, index, id, previousCount, onAction) {
  const scrollTop = palette.scrollTop;
  const hadFocus = document.activeElement === source;
  onAction('part', id);

  const nextPalette = root.querySelector('.parts-palette');
  const nextCard = nextPalette?.children[index];
  if (!nextCard) return;
  nextPalette.scrollTop = scrollTop;
  if (hadFocus) nextCard.focus({preventScroll:true});

  const selected = root.querySelectorAll('.parts-tray .selected-part');
  if (selected.length !== previousCount + 1) return;
  const target = selected[previousCount];
  target.scrollIntoView({block:'nearest', inline:'nearest', behavior:'instant'});
  animatePart(root, source, target, nextCard.getBoundingClientRect());
}

function renderRoundReview(root, state, round, onAction, renderGlyph) {
  const review = node('section', undefined, 'puzzle-round-review');
  const heading = node('h3', '一起读一读');
  heading.id = 'puzzle-round-review-title';
  heading.tabIndex = -1;
  review.setAttribute('aria-labelledby', heading.id);
  review.append(node('p', `第 ${state.roundIndex + 1} / ${round.total} 轮`, 'puzzle-round-count'), heading);

  const characters = node('div', undefined, 'puzzle-round-characters');
  for (const {character} of round.targets) {
    const card = node('div', undefined, 'puzzle-round-character');
    card.append(node('span', character, 'puzzle-round-character-text'));
    renderGlyph(card, character, null, {fit:true});
    characters.append(card);
  }
  review.append(characters);

  if (state.roundIndex + 1 < round.total) {
    const next = button('下一轮', 'construction-primary', () => {
      onAction('next-round', null);
      const firstPart = root.querySelector('.part-card');
      firstPart?.scrollIntoView({block:'nearest', inline:'nearest', behavior:'instant'});
      firstPart?.focus({preventScroll:true});
    });
    review.append(next);
  } else {
    review.append(node('p', '本课拼图全部完成！', 'construction-celebrate'));
  }
  return review;
}

/** Render the current pinyin question and its selectable parts. */
export function renderComponentPuzzle(root, {state, pool, onAction, renderGlyph}) {
  const wrapper = node('div', undefined, 'component-puzzle');
  const round = getPuzzleRound(state);
  if (round.complete) {
    wrapper.append(renderRoundReview(root, state, round, onAction, renderGlyph), introductions(pool, renderGlyph), coverage(pool), references());
    root.append(wrapper);
    return;
  }

  if (!round.question) {
    wrapper.append(node('h3', '拼一拼', 'puzzle-heading'));
    const empty = node('div', undefined, 'construction-empty');
    empty.append(node('h3', '本课先练笔画'), node('p', '本课暂无带拼音的合体字可以拼。请切换“笔画很忙”。'));
    wrapper.append(empty, coverage(pool), references());
    root.append(wrapper);
    return;
  }

  const {target, partIds} = round.question;
  const componentFor = id => FORM_CATALOG.components[id] ?? pool.wholeComponents.get(id);
  const solved = state.feedback === 'matched';
  const prompt = node('div', undefined, 'puzzle-prompt');
  const pinyin = node('strong', target.pinyin, 'puzzle-pinyin');
  pinyin.lang = 'zh-Latn';
  pinyin.tabIndex = -1;
  const questionNumber = round.found.length + (solved ? 0 : 1);
  prompt.append(node('h3', '拼一拼', 'puzzle-heading'), pinyin, node('span', `本轮第 ${questionNumber} / ${round.targets.length} 字`, 'puzzle-question-count'));
  wrapper.append(prompt);

  const row = node('div', undefined, 'puzzle-workspace');
  const choices = node('section', undefined, 'puzzle-choices');
  choices.setAttribute('aria-label', '可选择的部件');
  const choicesHeading = node('div', undefined, 'puzzle-choices-heading');
  choicesHeading.append(node('h4', '部件'), node('span', `第 ${state.roundIndex + 1} / ${round.total} 轮`));
  choices.append(choicesHeading);
  const palette = node('div', undefined, 'parts-palette');
  for (const [index, id] of partIds.entries()) {
    const component = componentFor(id);
    const number = node('span', PART_NUMBERS[index], 'puzzle-part-number');
    number.setAttribute('aria-hidden', 'true');
    const card = button('', 'part-card', () => pickPart(root, card, palette, index, id, state.selected.length, onAction));
    card.setAttribute('aria-label', `选择${component.name}`);
    card.setAttribute('aria-description', `${PART_NUMBERS[index]}号部件`);
    card.disabled = solved;
    card.append(number, componentShape(component, renderGlyph), node('span', component.name));
    palette.append(card);
  }
  choices.append(palette);

  const assembly = node('section', undefined, 'puzzle-assembly');
  assembly.setAttribute('aria-label', '组合选中的部件');
  assembly.append(node('h4', '选中的部件'));
  const tray = node('div', undefined, 'parts-tray');
  tray.setAttribute('aria-label', '选中的部件');
  for (const [index, id] of state.selected.entries()) {
    const component = componentFor(id);
    const card = button('', 'selected-part', () => onAction('remove', index));
    card.setAttribute('aria-label', `移除第${index + 1}个${component.name}`);
    card.append(componentShape(component, renderGlyph), node('span', `${component.name} ×`));
    tray.append(card);
  }
  if (!state.selected.length) tray.append(node('p', solved ? '拼对了！' : '读拼音，选部件。'));
  const message = state.feedback === 'retry' ? '这一题再试试。' : '';
  const status = node('p', message, 'construction-status');
  status.setAttribute('role', 'status');
  const check = button('合一合', 'construction-primary', () => {
    onAction('check', null);
    const review = root.querySelector('.puzzle-round-review');
    review?.scrollIntoView({block:'nearest', inline:'nearest', behavior:'instant'});
    const focus = review?.querySelector('h3') ?? root.querySelector('.puzzle-next-question, .puzzle-check');
    focus?.focus({preventScroll:true});
  });
  check.classList.add('puzzle-check');
  check.disabled = !state.selected.length;
  assembly.append(tray);
  if (!solved) assembly.append(check, status);

  const answers = node('section', undefined, 'puzzle-answers');
  answers.setAttribute('aria-label', '拼出的汉字和本课发现');
  answers.append(node('h4', '拼出的字'));
  const reveal = node('div', undefined, 'puzzle-reveal');
  reveal.setAttribute('aria-live', 'polite');
  if (solved) {
    const card = node('article');
    renderGlyph(card, target.character, null, {parts:target.parts});
    card.append(node('strong', target.character), node('p', target.parts.map(part => FORM_CATALOG.components[part.id].name).join(' ＋ ')));
    reveal.append(card);
  }
  answers.append(reveal);
  if (solved) {
    const next = button('下一字', 'construction-primary puzzle-next-question', () => {
      onAction('next-question', null);
      const clue = root.querySelector('.puzzle-pinyin');
      clue?.scrollIntoView({block:'nearest', inline:'nearest', behavior:'instant'});
      clue?.focus({preventScroll:true});
    });
    answers.append(next);
  }
  answers.append(node('h4', `本轮拼出 ${round.found.length} / ${round.targets.length}`, 'puzzle-collection-label'));
  const collected = node('div', undefined, 'puzzle-collected');
  for (const character of round.found) collected.append(node('span', character));
  if (!round.found.length) collected.append(node('p', '找到的字会收集在这里。'));
  answers.append(collected);
  row.append(choices, assembly, answers);
  wrapper.append(row, introductions(pool, renderGlyph), coverage(pool), references());
  root.append(wrapper);
}
