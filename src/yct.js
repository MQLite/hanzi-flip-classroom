import {bankSourceOptions} from './question-bank-sources.js';
import {YCT_LEVELS,YCT_SECTIONS} from './yct-questions.js';
import {gradeYct,isYctAnswered,shuffleYctChoices} from './yct-core.js';
import './yct.css';

const get = id => document.getElementById(id);
const sourceSelect = get('bank-source');
const levelSelect = get('yct-level');
const questionPanel = get('yct-question');
const questionNav = get('yct-question-list');
const params = new URLSearchParams(location.search);
const course = new URLSearchParams(params.get('course'));
const defaults = {paradise:'1A',textbook:'1A',zhongwen:'1',personal:''};
let level = Object.hasOwn(YCT_LEVELS,params.get('level')) ? params.get('level') : '1';
let attempt = null;
let index = 0;
let audio;

function element(tag,text,className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function button(label,action,className) {
  const node = element('button',label,className);
  node.type = 'button';
  node.addEventListener('click',action);
  return node;
}

function mapUrl(source = course.get('source')) {
  const url = new URL('./',location.href);
  if (!Object.hasOwn(defaults,source)) return url;
  const returning = source === course.get('source');
  url.search = new URLSearchParams({
    source,
    stage:(returning && course.get('stage')) || defaults[source],
    lesson:(returning && course.get('lesson')) || '1',
    grade:(returning && course.get('grade')) || '1',
  }).toString();
  return url;
}

function mayLeave() {
  return !attempt || !attempt.responses.some(response => Array.isArray(response) ? response.length : response !== undefined && response !== '') ||
    window.confirm('退出这次测试？已作答的内容会清除。');
}

function stopAudio() {
  audio?.pause();
  audio = undefined;
}

function show(view) {
  for (const name of ['intro','attempt','results']) get(`yct-${name}`).hidden = name !== view;
  levelSelect.disabled = view === 'attempt';
}

function readImage(image) {
  const icon = element('span',image.icon,'yct-picture');
  icon.setAttribute('role','img');
  icon.setAttribute('aria-label',image.alt);
  return icon;
}

function renderIntro() {
  attempt = null;
  stopAudio();
  show('intro');
  const current = YCT_LEVELS[level];
  get('yct-description').textContent = current.description;
  get('yct-sections').replaceChildren(...Object.entries(YCT_SECTIONS).flatMap(([section,label]) => {
    const count = current.questions.filter(question => question.section === section).length;
    return count ? [element('li',`${label} ${count} 题`)] : [];
  }));
}

function startTest() {
  const {questions} = YCT_LEVELS[level];
  const choices = questions.map(question => question.kind === 'choice' ?
    shuffleYctChoices(question.options.length) : []);
  attempt = {questions,choices,responses:Array(questions.length)};
  show('attempt');
  openQuestion(0);
}

function answered(indexToCheck) {
  return isYctAnswered(attempt.questions[indexToCheck],attempt.responses[indexToCheck]);
}

function renderNavigation() {
  const total = attempt.questions.length;
  const count = attempt.questions.filter((_, position) => answered(position)).length;
  get('yct-progress').textContent = `已答 ${count} / ${total} 题`;
  for (const [position,node] of [...questionNav.children].entries()) {
    node.classList.toggle('is-answered',answered(position));
    if (position === index) node.setAttribute('aria-current','step');
    else node.removeAttribute('aria-current');
  }
  get('yct-submit').textContent = '交卷';
  get('yct-submit').setAttribute('aria-description',`还有 ${total-count} 题未作答`);
}

function renderAudio(question) {
  const row = element('div',undefined,'yct-listening');
  const status = element('p','可重听录音。','yct-note');
  status.setAttribute('role','status');
  row.append(button('播放听力',async () => {
    stopAudio();
    const playback = new Audio(`${import.meta.env.BASE_URL}audio/yct/${question.clip}.wav`);
    audio = playback;
    playback.addEventListener('ended', () => {
      if (audio === playback) status.textContent = '可重听录音。';
    },{once:true});
    try {
      await playback.play();
      if (audio === playback) status.textContent = '正在播放。';
    } catch {
      if (audio === playback) status.textContent = '录音未能播放，请再试一次。';
    }
  },'yct-play'),status);
  return row;
}

function renderChoices(question,position) {
  const choices = element('fieldset',undefined,'yct-options');
  choices.classList.toggle('picture-options',typeof question.options[0] !== 'string');
  choices.append(element('legend','答案选项','sr-only'));
  for (const answer of attempt.choices[position]) {
    const option = question.options[answer];
    const label = element('label',undefined,'yct-option');
    const radio = element('input');
    radio.type = 'radio';
    radio.name = 'yct-response';
    radio.value = answer;
    radio.checked = attempt.responses[position] === answer;
    radio.addEventListener('change', () => {
      attempt.responses[position] = answer;
      renderNavigation();
    });
    if (typeof option === 'string') label.append(radio,element('span',option));
    else {
      radio.setAttribute('aria-label',option.alt);
      label.append(radio,readImage(option));
    }
    choices.append(label);
  }
  return choices;
}

function renderOrder(question,position) {
  const tray = element('div',undefined,'yct-order');
  function draw(focus) {
    const selected = attempt.responses[position] ?? [];
    const answer = element('div',undefined,'yct-token-tray');
    answer.setAttribute('aria-label','已选词语');
    const options = element('div',undefined,'yct-token-options');
    options.setAttribute('aria-label','可选词语');
    function token(id,alreadySelected) {
      const node = button(question.tokens[id], () => {
        attempt.responses[position] = alreadySelected ? selected.filter(item => item !== id) : [...selected,id];
        draw(id);
        renderNavigation();
      });
      node.dataset.token = id;
      if (alreadySelected) node.setAttribute('aria-label',`移除${question.tokens[id]}`);
      return node;
    }
    if (!selected.length) answer.append(element('p','点选词语，按顺序放到这里。','yct-note'));
    for (const id of selected) answer.append(token(id,true));
    question.tokens.forEach((_,id) => { if (!selected.includes(id)) options.append(token(id,false)); });
    tray.replaceChildren(answer,options);
    if (focus !== undefined) tray.querySelector(`[data-token="${focus}"]`)?.focus();
  }
  draw();
  return tray;
}

function renderCharacter(question,position) {
  const field = element('div',undefined,'yct-writing');
  const input = element('input');
  input.type = 'text';
  input.maxLength = 16;
  input.autocomplete = 'off';
  input.setAttribute('aria-label','填写一个汉字');
  input.value = attempt.responses[position] ?? '';
  input.addEventListener('input', () => {
    attempt.responses[position] = input.value;
    renderNavigation();
  });
  field.append(element('p',question.sentence),input);
  return field;
}

function openQuestion(position) {
  stopAudio();
  index = position;
  const {questions} = attempt;
  const question = questions[position];
  const meta = element('p',`${YCT_LEVELS[level].label} · ${YCT_SECTIONS[question.section]} · 第 ${position+1} / ${questions.length} 题`,'yct-question-meta');
  const title = element('h2',question.prompt);
  title.tabIndex = -1;
  const guide = element('p',question.promptEnglish,'yct-english');
  guide.lang = 'en';
  questionPanel.replaceChildren(meta,title,guide);
  if (question.clip) questionPanel.append(renderAudio(question));
  if (question.image) questionPanel.append(readImage(question.image));
  if (question.kind === 'choice') questionPanel.append(renderChoices(question,position));
  else if (question.kind === 'order') questionPanel.append(renderOrder(question,position));
  else questionPanel.append(renderCharacter(question,position));

  const actions = element('div',undefined,'yct-controls question-actions');
  const previous = button('上一题', () => openQuestion(position-1));
  previous.disabled = position === 0;
  const next = button('下一题', () => openQuestion(position+1),'yct-primary');
  next.disabled = position === questions.length-1;
  actions.append(previous,next);
  questionPanel.append(actions);

  if (position === 0 || questionNav.children.length !== questions.length) {
    questionNav.replaceChildren(...questions.map((_,number) => {
      const jump = button(String(number+1), () => openQuestion(number));
      jump.setAttribute('aria-label',`第 ${number+1} 题`);
      return jump;
    }));
  }
  renderNavigation();
  title.focus();
}

function submit() {
  stopAudio();
  const score = gradeYct(attempt.questions,attempt.responses);
  attempt = null;
  show('results');
  get('yct-score').textContent = `${score.correct} / ${score.total}`;
  get('yct-section-scores').replaceChildren(...Object.entries(score.sections).map(([section,result]) =>
    element('li',`${YCT_SECTIONS[section]} ${result.correct} / ${result.total}`)));
  const review = get('yct-review');
  const missed = score.results.filter(result => !result.right);
  review.replaceChildren(element('h2',missed.length ? '错题与未答题' : '全部答对'));
  if (missed.length) {
    const list = element('ol',undefined,'yct-review-list');
    for (const {index:position,question,selected,expected} of missed) {
      const item = element('li');
      item.append(element('strong',`第 ${position+1} 题 · ${YCT_SECTIONS[question.section]}`));
      if (question.image) item.append(readImage(question.image));
      item.append(element('p',question.transcript ?? question.sentence ?? question.tokens?.join(' · ') ?? question.prompt));
      item.append(element('p',`你的答案 ${selected || '未作答'}`,'yct-note'));
      item.append(element('p',`参考答案 ${expected.join(' / ')}`,'yct-correct'));
      list.append(item);
    }
    review.append(list);
  }
  get('yct-result-title').focus();
}

sourceSelect.innerHTML = bankSourceOptions;
sourceSelect.value = 'yct';
sourceSelect.addEventListener('change', () => {
  if (!mayLeave()) { sourceSelect.value = 'yct'; return; }
  location.assign(mapUrl(sourceSelect.value));
});
for (const anchor of document.querySelectorAll('[data-home]')) {
  anchor.href = mapUrl();
  anchor.addEventListener('click', event => { if (!mayLeave()) event.preventDefault(); });
}
for (const [number,section] of Object.entries(YCT_LEVELS)) levelSelect.add(new Option(`YCT ${section.label}`,number));
levelSelect.value = level;
levelSelect.addEventListener('change', () => {
  level = levelSelect.value;
  const url = new URL(location.href);
  url.searchParams.set('level',level);
  history.replaceState(null,'',url);
  renderIntro();
});
get('yct-start').addEventListener('click',startTest);
get('yct-submit').addEventListener('click',submit);
get('yct-retry').addEventListener('click',startTest);
get('yct-change-level').addEventListener('click', () => { renderIntro(); levelSelect.focus(); });
get('yct-exit').addEventListener('click', () => { if (mayLeave()) { renderIntro(); get('yct-start').focus(); } });
window.addEventListener('pagehide',stopAudio);
renderIntro();
