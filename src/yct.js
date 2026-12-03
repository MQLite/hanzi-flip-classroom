import {GAME_ORDER} from './game-order.js';
import {bankSourceOptions} from './question-bank-sources.js';
import {YCT_GAMES,YCT_LISTENING_GROUPS} from './yct-listening.js';
import './yct.css';

const sourceSelect = document.querySelector('#bank-source');
const groupSelect = document.querySelector('#yct-group');
const params = new URLSearchParams(location.search);
const course = new URLSearchParams(params.get('course') ?? '');
const defaultStages = {paradise:'1A',textbook:'1A',zhongwen:'1',personal:''};

function mapUrl(source = course.get('source')) {
  const url = new URL('./',location.href);
  if (!Object.hasOwn(defaultStages,source)) return url;
  const returning = source === course.get('source');
  url.search = new URLSearchParams({
    source,
    stage:(returning && course.get('stage')) || defaultStages[source],
    lesson:(returning && course.get('lesson')) || '1',
    grade:(returning && course.get('grade')) || '1',
  }).toString();
  return url;
}

function renderLinks() {
  const links = GAME_ORDER.filter(game => YCT_GAMES.includes(game.id)).map(game => {
    const link = document.createElement('a');
    const url = new URL('./',location.href);
    url.search = new URLSearchParams({mode:game.id,source:'yct',stage:'1',lesson:groupSelect.value});
    if (course.size) url.searchParams.set('course',course);
    link.href = url;
    link.textContent = game.label;
    return link;
  });
  document.querySelector('#yct-games').replaceChildren(...links);
}

sourceSelect.innerHTML = bankSourceOptions;
sourceSelect.value = 'yct';
sourceSelect.onchange = () => location.assign(mapUrl(sourceSelect.value));
for (const anchor of document.querySelectorAll('[data-home]')) anchor.href = mapUrl();
for (const {title,lesson} of YCT_LISTENING_GROUPS) groupSelect.add(new Option(title,lesson));
const lesson = Number(params.get('lesson'));
groupSelect.value = YCT_LISTENING_GROUPS.some(group => group.lesson === lesson) ? lesson : 1;
groupSelect.onchange = () => {
  const url = new URL(location.href);
  url.searchParams.set('lesson',groupSelect.value);
  history.replaceState(null,'',url);
  renderLinks();
};
renderLinks();
