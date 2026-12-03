import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {YCT_LEVELS} from '../src/yct-questions.js';
import {gradeYct,shuffleYctChoices} from '../src/yct-core.js';

describe('YCT classroom test',()=>{
  it('has listening and reading for each level, with writing at level four',()=>{
    const seenClips=new Set();
    for(const [level,{questions}] of Object.entries(YCT_LEVELS)){
      const {sections}=gradeYct(questions,[]);
      expect(sections.listening.total).toBe(5);
      expect(sections.reading.total).toBe(5);
      expect(sections.writing?.total??0).toBe(level==='4'?2:0);
      for(const question of questions.filter(item=>item.clip)){
        expect(seenClips.has(question.clip)).toBe(false);
        seenClips.add(question.clip);
        expect(question.transcript).toBeTruthy();
        const wav=readFileSync(new URL(`../public/audio/yct/${question.clip}.wav`,import.meta.url));
        expect(wav.toString('ascii',0,4)).toBe('RIFF');
        expect(wav.toString('ascii',8,12)).toBe('WAVE');
        const data=wav.indexOf('data',12,'ascii');
        expect(data).toBeGreaterThanOrEqual(12);
        const samples=wav.readUInt32LE(data+4)/2;
        expect(samples).toBeGreaterThan(4000);
        expect(data+8+samples*2).toBeLessThanOrEqual(wav.length);
        let squared=0;
        for(let pos=data+8;pos<data+8+samples*2;pos+=2)squared+=(wav.readInt16LE(pos)/32768)**2;
        expect(Math.sqrt(squared/samples)).toBeGreaterThan(0.004);
      }
    }
    expect(seenClips.size).toBe(20);
  });

  it('scores option identities and complete writing answers, and keeps blank or partial work for review',()=>{
    expect(shuffleYctChoices(3,()=>0)).toEqual([1,2,0]);
    const questions=YCT_LEVELS[4].questions;
    const responses=Array(questions.length);
    responses[0]=questions[0].answer;
    responses[10]=[2,3,0];
    responses[11]='  鐘  ';
    const result=gradeYct(questions,responses);
    expect(result.correct).toBe(2);
    expect(result.sections).toEqual({
      listening:{correct:1,total:5},reading:{correct:0,total:5},writing:{correct:1,total:2},
    });
    expect(result.results[10]).toMatchObject({right:false,selected:'请把门',expected:['请把门关上']});
    responses[10]=[2,3,0,1];
    expect(gradeYct(questions,responses).sections.writing.correct).toBe(2);
  });
});
