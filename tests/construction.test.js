import {describe,it,expect} from 'vitest';
import {createPuzzleState,getPuzzleRound,selectPuzzlePart,removePuzzlePart,checkPuzzle,nextPuzzleQuestion,nextPuzzleRound,createStrokeState,placeStroke,undoStroke,nextStrokeCharacter} from '../src/construction-core.js';
import {isJourneyStageComplete} from '../src/island-journey-data.js';

const target=(character,pinyin,...ids)=>({character,pinyin,parts:ids.map(id=>({id}))});
const targets=[target('明','míng','日','月'),target('好','hǎo','女','子'),target('林','lín','木','木'),target('呆','dāi','口','木'),target('杏','xìng','木','口')];
const choose=(state,...ids)=>ids.reduce(selectPuzzlePart,state);
const chars=[{character:'三',names:['横','横','横']},{character:'十',names:['横','竖']}];
const geometry={medians:[[[100,700],[800,700]],[[200,450],[700,450]],[[80,180],[850,180]]]};
describe('pinyin component puzzle',()=>{
  it('rejects a combination for another lesson character and reveals only the current answer',()=>{
    let state=createPuzzleState(targets);
    expect(getPuzzleRound(state).question.target.pinyin).toBe('míng');
    expect(nextPuzzleQuestion(state)).toBe(state);
    state=checkPuzzle(choose(state,'女','子'));
    expect(state).toMatchObject({feedback:'retry',found:[],selected:['女','子']});
    state=removePuzzlePart(removePuzzlePart(state,0),0);
    state=checkPuzzle(choose(state,'月','日'));
    expect(state).toMatchObject({feedback:'matched',found:['明'],selected:[]});
    expect(selectPuzzlePart(state,'女')).toBe(state);
    expect(getPuzzleRound(nextPuzzleQuestion(state)).question.target.pinyin).toBe('hǎo');
  });
  it('requires repeated parts and accepts a shared component combination only for the active prompt',()=>{
    let state=createPuzzleState(targets.slice(2));
    expect(checkPuzzle(choose(state,'木')).found).toEqual([]);
    state=checkPuzzle(choose(state,'木','木'));
    expect(state.found).toEqual(['林']);
    state=checkPuzzle(choose(nextPuzzleQuestion(state),'木','口'));
    expect(state.found).toEqual(['林','呆']);
    state=checkPuzzle(choose(nextPuzzleQuestion(state),'口','木'));
    expect(state.found).toEqual(['林','呆','杏']);
  });
  it('omits a competing homophone but uses other lesson forms as distractors',()=>{
    const lesson=[target('她','tā','女','也'),target('他','tā','亻','也')];
    const source=[...lesson,{character:'人',pinyin:'rén',wholeId:'人',parts:[]}];
    const state=createPuzzleState(lesson,source);
    expect(getPuzzleRound(state).question.partIds).toHaveLength(3);
    expect(getPuzzleRound(state).question.partIds).toEqual(expect.arrayContaining(['也','女','人']));
    expect(selectPuzzlePart(state,'亻')).toBe(state);
    const next=nextPuzzleQuestion(checkPuzzle(choose(state,'女','也')));
    expect(getPuzzleRound(next).question.partIds).toEqual(expect.arrayContaining(['也','亻','人']));
    expect(selectPuzzlePart(next,'女')).toBe(next);
  });
  it('keeps later matches hidden and only completes the island after the final round', () => {
    let state = createPuzzleState(targets);
    expect(nextPuzzleRound(state)).toBe(state);
    for (const parts of [['日','月'], ['女','子'], ['木','木'], ['口','木']]) {
      state = nextPuzzleQuestion(checkPuzzle(choose(state,...parts)));
    }
    expect(getPuzzleRound(state).complete).toBe(true);
    expect(isJourneyStageComplete('puzzle',{puzzleState:state})).toBe(false);
    state = nextPuzzleRound(state);
    expect(state).toMatchObject({roundIndex:1,found:['明','好','林','呆'],feedback:'ready'});
    state = checkPuzzle(choose(state,'木','口'));
    expect(state.found.at(-1)).toBe('杏');
    expect(nextPuzzleRound(state)).toBe(state);
    expect(isJourneyStageComplete('puzzle',{puzzleState:state})).toBe(true);
  });
  it('ignores unknown parts and excessive selection without mutation',()=>{const s=createPuzzleState(targets);expect(selectPuzzlePart(s,'fake')).toBe(s);const filled=choose(s,'木','木','木','木');expect(selectPuzzlePart(filled,'木')).toBe(filled);expect(s.selected).toEqual([]);});
});
describe('canonical stroke placement',()=>{
  it('requires next stroke name and exact location, including repeated names',()=>{const s=createStrokeState(chars);expect(placeStroke(s,{name:'竖',point:[400,700]},geometry).placed).toBe(0);expect(placeStroke(s,{name:'横',point:[400,450]},geometry).placed).toBe(0);const next=placeStroke(s,{name:'横',point:[450,700]},geometry);expect(next.placed).toBe(1);expect(s.placed).toBe(0);expect(placeStroke(next,{name:'横',point:[450,700]},geometry).placed).toBe(1);});
  it('rejects malformed coordinates and missing geometry',()=>{const s=createStrokeState(chars);for(const point of [[NaN,700],[0,Infinity],null])expect(placeStroke(s,{name:'横',point},geometry).placed).toBe(0);expect(placeStroke(s,{name:'横',point:[300,700]},null).placed).toBe(0);});
  it('opens the final review only after every character is completed',()=>{let s=createStrokeState([chars[0]]);for(const y of [700,450,180])s=placeStroke(s,{name:'横',point:[400,y]},geometry);expect(s.review).toBe(true);});
  it('undoes, records completion only once and retains other character progress',()=>{let s=createStrokeState(chars);for(const y of [700,450,180])s=placeStroke(s,{name:'横',point:[400,y]},geometry);expect(s.completed).toEqual(['三']);expect(placeStroke(s,{name:'横',point:[400,180]},geometry)).toBe(s);s=undoStroke(s);expect(s.completed).toEqual([]);expect(s.placed).toBe(2);s=nextStrokeCharacter(s,1);expect(s.index).toBe(1);expect(s.placed).toBe(0);s=nextStrokeCharacter(s,-1);expect(s.placed).toBe(2);});
});
