const signature=ids=>[...ids].sort().join('|');
const PUZZLE_ROUND_SIZE = 4;
const PUZZLE_PALETTE_SIZE = 8;
const partIds=record=>record.parts.map(part=>part.id);

function puzzlePalettes(targets,sources,random) {
  const forms=sources.map(record=>({
    character:record.character,
    reading:record.pinyin?.normalize('NFC').trim().toLowerCase(),
    ids:partIds(record),
  }));
  const otherParts=new Set(forms.flatMap(form=>form.ids));
  const wholeForms=sources.map(source=>source.wholeId).filter(Boolean);
  return targets.map(target=>{
    const required=partIds(target);
    const options=new Set(required);
    const reading=target.pinyin?.normalize('NFC').trim().toLowerCase();
    // Leave at least one unavailable part in any other character with the same reading.
    const rivals=forms.filter(form=>reading&&form.reading===reading&&form.character!==target.character&&
      form.ids.length>1&&signature(form.ids)!==signature(required)&&form.ids.some(id=>!options.has(id)));
    for (const [limit,candidates] of [[PUZZLE_PALETTE_SIZE,otherParts],[5,wholeForms]]) {
      for (const candidate of candidates) {
        if (options.size>=limit) break;
        if (!rivals.some(form=>form.ids.every(id=>id===candidate||options.has(id)))) options.add(candidate);
      }
    }
    const palette=[...options];
    for (let index=palette.length-1;index>0;index--) {
      const swap=Math.floor(random()*(index+1));
      [palette[index],palette[swap]]=[palette[swap],palette[index]];
    }
    return palette;
  });
}

export function createPuzzleState(targets=[],sources=targets,random=Math.random){
  return {targets,palettes:puzzlePalettes(targets,sources,random),roundIndex:0,selected:[],found:[],feedback:'ready'};
}

export function getPuzzleRound(state) {
  const start = state.roundIndex * PUZZLE_ROUND_SIZE;
  const targets = state.targets.slice(start, start + PUZZLE_ROUND_SIZE);
  const found = state.found.slice(start, start + PUZZLE_ROUND_SIZE);
  const questionIndex = found.length - (state.feedback === 'matched' ? 1 : 0);
  const target = targets[questionIndex];
  return {
    targets,
    found,
    question: target && {target, partIds:state.palettes[start + questionIndex]},
    complete: targets.length > 0 && found.length === targets.length,
    total: Math.ceil(state.targets.length / PUZZLE_ROUND_SIZE),
  };
}

export function nextPuzzleQuestion(state) {
  if (state.feedback !== 'matched' || getPuzzleRound(state).complete) return state;
  return {...state,feedback:'ready'};
}

export function nextPuzzleRound(state) {
  const round = getPuzzleRound(state);
  if (!round.complete || state.roundIndex + 1 >= round.total) return state;
  return {...state,roundIndex:state.roundIndex + 1,feedback:'ready'};
}

export function selectPuzzlePart(state,id){
  if(state.feedback==='matched'||state.selected.length>=4||!getPuzzleRound(state).question?.partIds.includes(id))return state;
  return {...state,selected:[...state.selected,id],feedback:'ready'};
}
export function removePuzzlePart(state,index){
  if(!Number.isInteger(index)||index<0||index>=state.selected.length)return state;
  return {...state,selected:state.selected.filter((_,i)=>i!==index),feedback:'ready'};
}
export function checkPuzzle(state){
  const question=getPuzzleRound(state).question;
  if(!question||!state.selected.length||state.feedback==='matched')return state;
  const {target}=question;
  if(signature(state.selected)!==signature(partIds(target)))return {...state,feedback:'retry'};
  return {...state,selected:[],found:[...state.found,target.character],feedback:'matched'};
}

export function createStrokeState(characters=[]){
  return {characters,index:0,placed:0,progress:characters.map(()=>0),completed:[],feedback:'ready',review:false};
}
export function pointDistance(point,median){
  if(!Array.isArray(point)||point.length!==2||!point.every(Number.isFinite)||!Array.isArray(median)||median.length<2)return Infinity;
  let distance=Infinity;
  for(let i=1;i<median.length;i++){
    const [ax,ay]=median[i-1],[bx,by]=median[i];
    const dx=bx-ax,dy=by-ay,length=dx*dx+dy*dy;
    const t=length?Math.max(0,Math.min(1,((point[0]-ax)*dx+(point[1]-ay)*dy)/length)):0;
    distance=Math.min(distance,Math.hypot(point[0]-ax-t*dx,point[1]-ay-t*dy));
  }
  return distance;
}
export function placeStroke(state,{name,point}={},geometry){
  const current=state.characters[state.index];
  if(!current||state.placed>=current.names.length||state.review)return state;
  const expected=current.names[state.placed],aliases=current.aliases?.[state.placed]??[];
  if(name!==expected&&!aliases.includes(name))return {...state,feedback:'wrong-name'};
  const distance=pointDistance(point,geometry?.medians?.[state.placed]);
  // Pick the intended stroke, including closely spaced strokes of the same name.
  const other=geometry?.medians?.some((median,i)=>i!==state.placed&&pointDistance(point,median)+12<distance);
  if(distance>70||other)return {...state,feedback:'wrong-position'};
  const placed=state.placed+1,progress=[...state.progress];progress[state.index]=placed;
  const completed=placed===current.names.length?[...new Set([...state.completed,current.character])]:state.completed;
  return {...state,placed,progress,completed,review:completed.length===state.characters.length,feedback:placed===current.names.length?'complete':'placed'};
}
export function undoStroke(state){
  if(!state.placed)return state;
  const progress=[...state.progress];progress[state.index]=state.placed-1;
  return {...state,placed:state.placed-1,progress,completed:state.completed.filter(c=>c!==state.characters[state.index].character),feedback:'ready',review:false};
}
export function nextStrokeCharacter(state,delta=1){
  const index=Math.max(0,Math.min(state.characters.length-1,state.index+delta));
  if(index===state.index)return state;
  return {...state,index,placed:state.progress[index],feedback:'ready',review:false};
}
