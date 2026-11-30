import {describe,it,expect} from 'vitest';
import {createPoisonState,beginPoisonHiding,togglePoisonWord,sealPoison,beginPoisonReading,selectPoisonCard,cancelPoisonCard,revealPoisonCard,coverPoisonSecrets,nextPoisonRound,beginPoisonAntidote,finishPoisonAntidote} from '../src/poison-core.js';
import {getPoisonChallengePool,getPoisonPool} from '../src/poison-vocabulary.js';
import {readPoisonCard,skipPoisonAntidote} from '../src/poison-core.js';
import {PARADISE_COURSES,PARADISE_QUESTIONS,ZHONGWEN_QUESTIONS} from '../src/curriculum.js';
import {getSudokuCandidates} from '../src/sudoku-vocabulary.js';
const words=()=>['苹果','香蕉','西瓜','牛奶','面包','饺子'].map((word,i)=>({id:`w${i}`,word,pinyin:'test'}));
const fresh=(extra={})=>createPoisonState({words:words(),poisonCount:2,random:()=>.5,...extra});
function reading(state=fresh(),poisons=['w0','w1']){state=beginPoisonHiding(state);for(const id of poisons)state=togglePoisonWord(state,id);return beginPoisonReading(sealPoison(state));}
const reveal=(state,id)=>revealPoisonCard(selectPoisonCard(state,id));
describe('witch poison round rules',()=>{
  it('a read card has an immediate result; first poison ends now and antidote may be explicitly skipped',()=>{
    let state=reading(fresh({antidote:{id:'s',sentence:'你好！',source:'本课'}}));
    expect(readPoisonCard(state,'unknown')).toBe(state);state=readPoisonCard(state,'w3');expect(state.results).toEqual([{cardId:'w3',poison:false}]);expect(state.pendingId).toBeNull();expect(readPoisonCard(state,'w3')).toBe(state);
    state=readPoisonCard(state,'w0');expect(state.phase).toBe('complete');expect(state.results).toHaveLength(2);expect(state.antidoteStatus).toBe('available');expect(readPoisonCard(state,'w1')).toBe(state);
    state=skipPoisonAntidote(state);expect(state.antidoteStatus).toBe('skipped');expect(beginPoisonAntidote(state)).toBe(state);expect(nextPoisonRound(state).antidoteStatus).toBe('available');
    const none=skipPoisonAntidote(readPoisonCard(reading(),'w0'));expect(none.antidoteStatus).toBe('skipped');
  });
  it('allows optional sentence rescue only after poison, requires teacher confirmation and resets next round',()=>{
    const antidote={id:'s1',sentence:'我爱老师。',source:'本课课文'},initial=fresh({antidote});antidote.sentence='改';
    expect(initial.antidote.sentence).toBe('我爱老师。');expect(beginPoisonAntidote(initial)).toBe(initial);
    let state=reveal(reading(initial),'w0');expect(state.antidoteStatus).toBe('available');
    expect(finishPoisonAntidote(state)).toBe(state);state=beginPoisonAntidote(state);expect(state.antidoteStatus).toBe('reading');
    state=finishPoisonAntidote(state);expect(state.antidoteStatus).toBe('rescued');expect(state.phase).toBe('complete');
    expect(finishPoisonAntidote(state)).toBe(state);const next=nextPoisonRound(state);expect(next.antidoteStatus).toBe('available');expect(next.antidote.sentence).toBe('我爱老师。');
    const skipped=nextPoisonRound(reveal(reading(initial),'w0'));expect(skipped.phase).toBe('cover');
    const without=reveal(reading(),'w0');expect(beginPoisonAntidote(without)).toBe(without);expect(without.antidoteStatus).toBe('unavailable');
  });
  it('snapshots inputs, validates cards/count and starts behind a cover',()=>{
    const input=words(),state=fresh({words:input});input[0].word='改';
    expect(state.words.find(w=>w.id==='w0').word).toBe('苹果');expect(state.phase).toBe('cover');expect(Object.isFrozen(state.words)).toBe(true);
    for(const extra of [{poisonCount:0},{poisonCount:3},{words:words().slice(0,2)},{words:[]}])expect(()=>fresh(extra)).toThrow();
    expect(()=>fresh({words:[...words(),words()[0]]})).toThrow();
  });
  it('only permits secret selection during hide and requires the exact poison count',()=>{
    let state=fresh();expect(togglePoisonWord(state,'w0').poisonIds).toEqual([]);
    state=beginPoisonHiding(state);state=togglePoisonWord(state,'w0');expect(sealPoison(state).phase).toBe('hide');
    state=togglePoisonWord(state,'w1');state=togglePoisonWord(state,'w2');expect(state.poisonIds).toEqual(['w0','w1']);
    state=sealPoison(state);expect(state.phase).toBe('ready');expect(state.feedback.message).not.toContain('苹果');
    expect(togglePoisonWord(state,'w2').poisonIds).toEqual(['w0','w1']);expect(selectPoisonCard(state,'w3').pendingId).toBeNull();expect(beginPoisonReading(state).phase).toBe('read');
  });
  it('requires a separate teacher reveal and supports correcting/changing a selected word',()=>{
    let state=selectPoisonCard(reading(),'w3');expect(state.results).toHaveLength(0);expect(state.pendingId).toBe('w3');
    const canceled=cancelPoisonCard(state);expect(canceled.pendingId).toBeNull();expect(canceled.results).toHaveLength(0);
    state=revealPoisonCard(state);expect(state.results).toEqual([{cardId:'w3',poison:false}]);expect(state.phase).toBe('read');
    expect(revealPoisonCard(state).results).toHaveLength(1);expect(selectPoisonCard(state,'w3').pendingId).toBeNull();
  });
  it('ends on the first poison even when two were hidden, without elimination state',()=>{
    const state=reveal(reading(),'w0');expect(state.phase).toBe('complete');expect(state.results).toEqual([{cardId:'w0',poison:true}]);
    expect(state).not.toHaveProperty('outIds');expect(state).not.toHaveProperty('players');expect(reveal(state,'w1').results).toHaveLength(1);
  });
  it('clears prior choices/results for a new witch and retains the lesson words',()=>{
    const old=reveal(reading(),'w0'),state=nextPoisonRound(old);
    expect(state.round).toBe(2);expect(state.phase).toBe('cover');expect(state.poisonCount).toBe(2);expect(state.results).toEqual([]);expect(state.poisonIds).toEqual([]);expect(state.pendingId).toBeNull();
    expect(new Set(state.words.map(w=>w.id))).toEqual(new Set(old.words.map(w=>w.id)));
  });
  it('covers unfinished secrets on interruptions, retaining the private choice',()=>{
    const hidden=togglePoisonWord(beginPoisonHiding(fresh()),'w0'),covered=coverPoisonSecrets(hidden);
    expect(covered.phase).toBe('cover');expect(covered.poisonIds).toEqual(['w0']);expect(beginPoisonHiding(covered).phase).toBe('hide');
    const state=reading();expect(coverPoisonSecrets(state)).toBe(state);
  });
  it('rejects unknown cards, repeated reveals and premature phase changes',()=>{
    const state=reading();expect(selectPoisonCard(state,'missing').pendingId).toBeNull();expect(revealPoisonCard(state).results).toEqual([]);
    expect(nextPoisonRound(state)).toBe(state);expect(beginPoisonReading(fresh()).phase).toBe('cover');
  });
});
describe('poison lesson vocabulary',()=>{
  it('uses the intact textbook entries in every standard Hanyu Paradise lesson',()=>{
    const covered=new Set();
    for(const {stage,lesson,vocabulary} of PARADISE_COURSES){
      if(stage==='2A'&&[3,4,5].includes(lesson))continue;
      const selection={source:'paradise',stage,lesson};
      const pool=getPoisonChallengePool(selection,PARADISE_QUESTIONS);
      expect(pool.words.map(({word,pinyin})=>({word,pinyin})),`${stage} 第${lesson}课`).toEqual(
        vocabulary.map(({word,pinyin})=>({word,pinyin})));
      expect(()=>createPoisonState({words:pool.words})).not.toThrow();
      const reading=getSudokuCandidates(selection,PARADISE_QUESTIONS).words
        .filter(item=>item.source.section?.includes('读一读'));
      const allowed=new Set([...vocabulary,...reading].map(item=>item.word));
      expect(pool.readingWords.every(item=>allowed.has(item.word))).toBe(true);
      if(pool.readingWords.length)expect(()=>createPoisonState({words:pool.readingWords})).not.toThrow();
      covered.add(stage);
    }
    expect([...covered]).toEqual(['1A','1B','2A','2B','3A','3B']);
  });
  it('progresses from words to phrases to simple sentences in Paradise 2A lesson 5',()=>{
    const pool=getPoisonChallengePool({source:'paradise',stage:'2A',lesson:5,grade:2},PARADISE_QUESTIONS);
    expect(pool.words.map(({word})=>word)).toEqual(['去','学校','不','公园','超市','邮局','车站','商店','图书馆','不去']);
    expect(pool.words.find(({word})=>word==='不去')?.pinyin).toBe('bú qù');
    expect(pool.readingWords.map(({word})=>word)).toEqual([
      '去学校','去邮局','去公园','去超市','去图书馆','不去商店','不去学校','不去车站','不去公园','不去超市',
    ]);
    expect(pool.readingWords.find(({word})=>word==='去邮局')?.pinyin).toBe('qù yóu jú');
    expect(pool.readingWords.find(({word})=>word==='不去商店')?.pinyin).toBe('bú qù shāng diàn');
    expect(pool.reviewWords.map(({word})=>word)).toEqual([
      '我去学校。','我去邮局。','我去公园。','我去超市。','我去图书馆。',
      '我不去商店。','我不去学校。','我不去车站。','我不去公园。','我不去超市。',
    ]);
    expect(pool.reviewWords.find(({word})=>word==='我不去商店。')?.pinyin).toBe('Wǒ bú qù shāng diàn.');
    expect(()=>createPoisonState({words:pool.words})).not.toThrow();
    expect(()=>createPoisonState({words:pool.readingWords})).not.toThrow();
    expect(()=>createPoisonState({words:pool.reviewWords})).not.toThrow();
  });
  it('keeps the explicitly listed Read Aloud entries in Paradise 2A lesson 2',()=>{
    const selection={source:'paradise',stage:'2A',lesson:2,grade:1};
    const pool=getPoisonChallengePool(selection,PARADISE_QUESTIONS);
    expect(pool.readingWords.map(item=>item.word)).toEqual(['看','在','长','逛一逛']);
    expect(()=>createPoisonState({words:pool.readingWords})).not.toThrow();
  });
  it('supports small lessons and preserves lesson boundaries and bank data',()=>{
    const bank=[...PARADISE_QUESTIONS,...ZHONGWEN_QUESTIONS],before=JSON.stringify(bank),pool=getPoisonPool({source:'paradise',stage:'1A',lesson:1},bank);
    expect(pool.words.length).toBeGreaterThanOrEqual(2);expect(pool.label).toContain('第1课');expect(pool.words.some(w=>w.word==='澳大利亚')).toBe(false);expect(pool.note).not.toContain('不足9');expect(JSON.stringify(bank)).toBe(before);
    expect(getPoisonPool({source:'paradise',stage:'2A',lesson:1},bank).words.some(w=>w.word==='加拿大')).toBe(true);
  });
});
