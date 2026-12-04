import catalog from './data/character-forms.json' with {type:'json'};
import {getMolePool} from './mole-vocabulary.js';
import {coursesForTextbook,textbookForSource,TEXTBOOK_QUESTIONS,PARADISE_QUESTIONS,ZHONGWEN_QUESTIONS} from './curriculum.js';

export const FORM_CATALOG=catalog;
export const STROKE_NAMES=catalog.strokeNames;
const originals=[...TEXTBOOK_QUESTIONS,...PARADISE_QUESTIONS,...ZHONGWEN_QUESTIONS];
const idsFor=record=>[...(record?.parts??[]).map(p=>p.id),...(record?.wholeId?[record.wholeId]:[])];

function resolveForms(words){
  const characters=[],unsupported=[];
  for(const {word,pinyin} of words){
    const record=catalog.characters[word];
    if(record)characters.push({...record,character:word,pinyin});
    else unsupported.push(word);
  }
  return {characters,unsupported};
}

export function getConstructionPool(selection,questions,grade=1){
  const pool=getMolePool({...selection,grade,type:'characters'},questions);
  const forms=resolveForms(pool.words),{characters,unsupported}=forms;
  const courses=selection.source==='personal'?[]:coursesForTextbook(textbookForSource(selection.source));
  const index=courses.findIndex(c=>c.stage===selection.stage&&c.lesson===selection.lesson);
  const course=courses[index],lessonCharacters=course?.characters;
  const strokeForms=selection.source==='zhongwen'&&course
    ? resolveForms(course.characterDetails.map(({character,pinyin})=>({word:character,pinyin})))
    : forms;
  const puzzles=characters.filter(c=>c.parts.length>1&&c.pinyin?.trim()&&(!lessonCharacters||lessonCharacters.includes(c.character)));
  const components=[...new Set(characters.flatMap(c=>c.parts.map(p=>p.id)))].map(id=>catalog.components[id]);
  const wholeComponents=new Map(characters.filter(c=>c.wholeId&&!catalog.components[c.wholeId]).map(c=>[
    c.wholeId, {name:c.character,example:{character:c.character,indices:null}},
  ]));
  const seen=new Set();
  for(const course of courses.slice(0,Math.max(0,index))){
    const prior=getMolePool({source:selection.source,stage:course.stage,lesson:course.lesson,grade,type:'characters'},originals);
    for(const word of prior.words)idsFor(catalog.characters[word.word]).forEach(id=>seen.add(id));
  }
  return {characters,puzzles,components,wholeComponents,newComponents:components.filter(c=>!seen.has(c.id)),label:pool.label,unsupported,
    strokes:{...strokeForms,label:pool.label},
    independent:characters.filter(c=>c.kind==='independent').map(c=>c.character),
    excluded:characters.filter(c=>!c.parts.length&&c.kind!=='independent').map(c=>c.character),
    introductionLabel:selection.source==='personal'?'本轮部件 · English':'本课新部件 · English'};
}
