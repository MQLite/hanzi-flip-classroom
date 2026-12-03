import * as THREE from 'three';
import {mazePoint,sampleMazeWalk,mazeCameraFrame} from './maze-motion.js';
import {mazeEncounters} from './maze-core.js';
import {createMazeAudio} from './maze-sound.js';
import {syncEnglishInstructions,withEnglishInstruction} from './english-instructions.js';

const el=(tag,cls)=>{const node=document.createElement(tag);node.className=cls;return node;};
const ENCOUNTER_DURATION=1650;
const encounterFaces={bomb:'startled',hedgehog:'wary',butterfly:'delighted'};

export function createMazeScene(host,board,{onBusyChange=()=>{},instructionHost,soundEnabled=true}={}){
  const sound=createMazeAudio();sound.setEnabled(soundEnabled);
  const world=el('div','maze-world'),caption=el('p','maze-motion-status'),toggle=el('button','maze-scene-mode');
  const entrance=el('span','maze-landmark maze-landmark--start'),exit=el('span','maze-landmark maze-landmark--goal');
  const effectBadge=el('div','maze-effect-badge'),effectIcon=el('span','maze-effect-icon'),effectMessage=el('strong','maze-effect-message');
  const flatPawn=el('span','maze-marker');flatPawn.setAttribute('aria-hidden','true');
  effectBadge.append(effectIcon,effectMessage);
  entrance.textContent='起点';exit.textContent='出口';effectBadge.hidden=true;
  withEnglishInstruction(entrance,'Start');withEnglishInstruction(exit,'Exit');
  for(const badge of [entrance,exit,effectBadge])badge.setAttribute('aria-hidden','true');
  caption.id='maze-motion-status';caption.setAttribute('role','status');caption.tabIndex=-1;toggle.id='maze-scene-mode';toggle.type='button';host.prepend(world);host.append(entrance,exit,effectBadge,toggle,caption);
  const media=matchMedia('(prefers-reduced-motion: reduce)'),scene=new THREE.Scene(),camera=new THREE.OrthographicCamera(-6,6,6,-6,.1,80),layout=new THREE.Group(),player=new THREE.Group(),gate=new THREE.Group(),confetti=new THREE.Group();scene.add(layout,player,gate,confetti);
  const geometry={box:new THREE.BoxGeometry(1,1,1),sphere:new THREE.SphereGeometry(1,14,10),cylinder:new THREE.CylinderGeometry(.5,.5,1,12),star:new THREE.OctahedronGeometry(.12),smile:new THREE.TorusGeometry(.052,.009,6,12,Math.PI),ring:new THREE.RingGeometry(.27,.35,32)};
  const materials=new Map(),paperMaterials=[];
  function material(color){if(!materials.has(color))materials.set(color,new THREE.MeshStandardMaterial({color,roughness:.73,metalness:.02}));return materials.get(color);}
  function mesh(kind,color,size,position,parent=scene){const node=new THREE.Mesh(geometry[kind],material(color));node.scale.set(...size);node.position.set(...position);node.castShadow=true;node.receiveShadow=true;parent.add(node);return node;}
  mesh('box','#a5bd91',[9.65,.23,9.65],[0,-.17,0]);
  const sun=new THREE.DirectionalLight('#fff1d0',2.6);sun.position.set(-5,12,8);sun.castShadow=true;sun.shadow.mapSize.set(512,512);Object.assign(sun.shadow.camera,{left:-8,right:8,top:9,bottom:-8,near:1,far:35});sun.shadow.normalBias=.025;sun.shadow.bias=-.0003;
  scene.add(new THREE.HemisphereLight('#fff7e4','#a3baa0',2.2),sun);
  // The explorer uses shared primitives so rounds never create another avatar or renderer.
  player.scale.setScalar(1.35);
  const ringMaterial=new THREE.MeshBasicMaterial({color:'#176078',toneMapped:false});
  const ring=new THREE.Mesh(geometry.ring,ringMaterial);
  ring.rotation.x=-Math.PI/2;ring.position.y=-.027;player.add(ring);
  mesh('cylinder','#397fa4',[.31,.37,.29],[0,.48,0],player);mesh('box','#d4b46a',[.20,.23,.10],[0,.49,-.17],player);
  const head=new THREE.Group();head.position.y=.78;head.rotation.order='YXZ';player.add(head);
  mesh('sphere','#efbf98',[.22,.21,.19],[0,0,0],head);
  mesh('sphere','#dfaa42',[.225,.09,.205],[0,.14,0],head);
  mesh('box','#efbd55',[.34,.025,.095],[0,.131,.171],head);
  for(const side of [-1,1]){
    mesh('sphere','#e9ad89',[.048,.053,.044],[side*.206,-.003,.005],head);
    mesh('sphere','#e69b83',[.039,.023,.013],[side*.131,-.032,.151],head);
  }
  const eyes=[],brows=[];
  for(const side of [-1,1]){
    const eye=new THREE.Group();eye.position.set(side*.08,.045,.172);head.add(eye);
    mesh('sphere','#fff5de',[.051,.057,.022],[0,0,0],eye);
    mesh('sphere','#263337',[.029,.039,.019],[0,.006,.017],eye);
    mesh('sphere','#ffffff',[.011,.011,.007],[-.008,.02,.033],eye);eyes.push(eye);
    brows.push(mesh('sphere','#624642',[.046,.011,.014],[side*.081,.109,.165],head));
  }
  mesh('sphere','#dc936e',[.029,.025,.032],[0,-.008,.189],head);
  const smile=mesh('smile','#673f42',[1.12,.85,1],[0,-.056,.182],head);smile.rotation.z=Math.PI;
  const gasp=mesh('sphere','#6c3d42',[.044,.05,.012],[0,-.073,.181],head);
  const tenseMouth=mesh('sphere','#6c3d42',[.048,.015,.012],[0,-.073,.181],head);

  function setExpression(expression){
    host.dataset.expression=expression;
    head.rotation.y=-player.rotation.y+.13;
    head.rotation.x=-.48;
    eyes.forEach(eye=>{eye.scale.y=expression==='startled'?1.2:expression==='wary'?.8:1;});
    const browTilt=expression==='wary'?.27:expression==='startled'?-.20:0;
    brows.forEach((brow,index)=>{brow.rotation.z=browTilt*(index?1:-1);});
    smile.visible=expression==='smiling'||expression==='delighted';
    smile.scale.set(expression==='delighted'?1.3:1.12,expression==='delighted'?1.15:.85,1);
    gasp.visible=expression==='startled';tenseMouth.visible=expression==='wary';
    flatPawn.textContent={smiling:'🙂',startled:'😮',wary:'😬',delighted:'😄'}[expression];
  }
  const legs=[],arms=[];
  for(const sign of [-1,1]){const leg=new THREE.Group();leg.position.set(sign*.085,.29,0);player.add(leg);mesh('cylinder','#587b88',[.10,.25,.10],[0,-.13,0],leg);mesh('box','#8d7355',[.12,.075,.19],[0,-.27,.045],leg);legs.push(leg);
    const arm=new THREE.Group();arm.position.set(sign*.21,.62,0);player.add(arm);mesh('cylinder','#397fa4',[.08,.22,.08],[0,-.12,0],arm);mesh('sphere','#edc498',[.055,.055,.055],[0,-.25,0],arm);arms.push(arm);}
  mesh('box','#af8d67',[.035,.8,.035],[-4.62,.4,-3]);mesh('box','#d88972',[.30,.19,.025],[-4.48,.71,-3]);
  for(const x of [-.42,.42])mesh('box','#dcb65c',[.10,1.2,.14],[x,.6,.23],gate);mesh('box','#e9c66e',[.95,.13,.16],[0,1.22,.23],gate);mesh('star','#ecd078',[1,1,1],[0,1.54,.23],gate);
  const gateGlow=material('#e9c66e');gateGlow.emissive.set('#d5a83e');gateGlow.emissiveIntensity=.12;
  const paperColors=['#e4be64','#9fb9c7','#be9db5','#8fb599','#d89a76'];for(const color of paperColors)paperMaterials.push(new THREE.MeshBasicMaterial({color,transparent:true,opacity:0,depthWrite:false}));
  for(let i=0;i<60;i++){const paper=new THREE.Mesh(geometry.box,paperMaterials[i%5]);paper.scale.set(.09,.035,.14);confetti.add(paper);}confetti.visible=false;
  let renderer,state,tiles=new Map(),motion=null,frame=0,active=false,simple=false,available=true,disposed=false,settledCell=9;
  function rest(){legs.forEach(n=>n.rotation.set(0,0,0));arms.forEach(n=>n.rotation.set(0,0,0));player.rotation.z=0;}
  function setInstruction(node,chinese,english){
    if(node.firstChild?.nodeValue===chinese&&node.dataset.englishInstruction===english)return;
    node.textContent=chinese;
    withEnglishInstruction(node,english);
  }
  function status(){
    const flat=simple||!available;
    host.dataset.renderMode=flat?'flat':'3d';host.dataset.motion=motion?.kind??'idle';host.dataset.avatarCell=String(settledCell);host.setAttribute('aria-busy',String(Boolean(motion)));
    const reveal=motion?.kind==='walk'&&motion.revealed;
    host.toggleAttribute('data-encounter-pending',Boolean(motion?.kind==='walk'&&motion.encounter&&!reveal));
    effectBadge.hidden=!reveal||!motion?.pausing;
    if(reveal)setInstruction(caption,state.feedback,mazeEncounters[motion.encounter.kind].english);
    else if(motion?.kind==='walk')setInstruction(caption,'读对啦，小人正在前进…','Correct! The explorer is moving.');
    else if(state?.phase==='complete')setInstruction(caption,'找到出口啦！','You found the exit!');
    else setInstruction(caption,'先读字，老师确认后小人再前进','Read first. Your teacher confirms the move.');
    setInstruction(toggle,flat?'立体显示':'平面显示',flat?'3D view':'Flat view');
    toggle.setAttribute('aria-label',flat?'切换立体迷宫':'切换平面迷宫');toggle.disabled=!available;
    if(instructionHost?.classList.contains('show-english-instructions'))syncEnglishInstructions(instructionHost);
  }
  function project(){
    const width=world.clientWidth,height=world.clientHeight;
    const flat=simple||!available;
    const occupied=motion?.kind==='walk'&&!flat?[motion.path[motion.segment],motion.path[motion.segment+1]]:[settledCell];
    const frame=host.getBoundingClientRect();
    let pawnTile;
    for(const button of board.querySelectorAll('[data-maze-cell]')){
      const index=Number(button.dataset.mazeCell);
      button.classList.toggle('has-pawn',occupied.includes(index));
      const here=index===settledCell;
      button.classList.toggle('is-current',here);
      if(here)button.setAttribute('aria-current','location');else button.removeAttribute('aria-current');
      if(flat){
        for(const key of ['position','left','top','width','height','transform'])button.style.removeProperty(key);
        button.querySelector('strong').style.removeProperty('font-size');
        if(here){
          pawnTile=button;
          if(flatPawn.parentNode!==button)button.append(flatPawn);
        }
        continue;
      }
      if(!width||!height)continue;const point=new THREE.Vector3(...mazePoint(index)).project(camera),horizontal=new THREE.Vector3(mazePoint(index)[0]+.94,.14,mazePoint(index)[2]).project(camera),vertical=new THREE.Vector3(mazePoint(index)[0],.14,mazePoint(index)[2]+.94).project(camera);
      const w=Math.abs(horizontal.x-point.x)*width/2,h=Math.abs(vertical.y-point.y)*height/2;
      Object.assign(button.style,{position:'absolute',left:`${(point.x+1)*width/2}px`,top:`${(1-point.y)*height/2}px`,width:`${w}px`,height:`${h}px`,transform:'translate(-50%,-50%)'});
      const label=button.querySelector('strong'),length=Math.max(1,Array.from(label.textContent).length);
      const size=length===4?Math.min((w-4)/2,(h-3)/2.2):Math.min((w-4)/length,h-3);
      label.style.fontSize=`${Math.max(12,Math.min(64,size))}px`;
    }
    if(flat){
      const cells=board.querySelectorAll('.maze-cell');
      for(const [badge,index]of [[entrance,0],[exit,80]]){
        if(!cells[index])continue;
        const tile=cells[index].getBoundingClientRect();
        badge.style.left=`${tile.left+tile.width/2-frame.left-host.clientLeft}px`;
        badge.style.top=`${tile.top+tile.height/2-frame.top-host.clientTop}px`;
      }
    }else if(width&&height){
      flatPawn.remove();
      placeBadge(entrance,[-4,1.12,-4.16]);placeBadge(exit,[4,.62,4.32]);
    }
    if(!effectBadge.hidden){
      const [x,,z]=mazePoint(settledCell);
      const center=new THREE.Vector3(x,.7,z).project(camera);
      const pawnY=flat&&pawnTile?pawnTile.getBoundingClientRect().top-frame.top+pawnTile.offsetHeight/2:(1-center.y)*height/2;
      const viewWidth=flat?host.clientWidth:width,viewHeight=flat?board.clientHeight:height;
      if(viewWidth>=effectBadge.offsetWidth*2+100){
        const horizontalMargin=effectBadge.offsetWidth/2+Math.min(60,viewWidth*.07);
        effectBadge.style.left=`${center.x>0?horizontalMargin:viewWidth-horizontalMargin}px`;
        effectBadge.style.top=`${viewHeight*.46}px`;
      }else if(viewWidth&&viewHeight){
        const verticalMargin=Math.min(viewHeight/2,effectBadge.offsetHeight/2+12);
        effectBadge.style.left=`${viewWidth/2}px`;
        effectBadge.style.top=`${pawnY<viewHeight/2?viewHeight-verticalMargin:verticalMargin}px`;
      }
    }
    function placeBadge(badge,point){
      const projected=new THREE.Vector3(...point).project(camera);
      const margin=badge.offsetWidth/2+4;
      badge.style.left=`${Math.min(width-margin,Math.max(margin,(projected.x+1)*width/2))}px`;
      badge.style.top=`${(1-projected.y)*height/2}px`;
    }
  }
  function draw(){if(disposed||!active||document.hidden||simple||!available||!renderer)return;try{renderer.render(scene,camera);}catch{fallback();}}
  function finish(){
    cancelAnimationFrame(frame);frame=0;const busy=Boolean(motion);motion=null;sound.stop();confetti.visible=false;gateGlow.emissiveIntensity=.12;rest();if(state){settledCell=state.position;player.position.set(...mazePoint(state.position));if(state.phase==='complete')player.rotation.y=0;}
    setExpression(state?.phase==='complete'?'delighted':'smiling');status();project();if(busy)onBusyChange(false);draw();
  }
  function fallback(){available=false;simple=true;finish();}
  function lost(event){event.preventDefault();fallback();}
  function restored(){available=true;status();}
  try{renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.03;renderer.domElement.setAttribute('aria-hidden','true');renderer.domElement.addEventListener('webglcontextlost',lost);renderer.domElement.addEventListener('webglcontextrestored',restored);world.append(renderer.domElement);}catch{available=false;simple=true;}
  function resize(){if(disposed)return;const width=world.clientWidth,height=world.clientHeight;if(renderer&&width&&height){renderer.setSize(width,height,false);const fit=mazeCameraFrame(width/height);for(const key of ['left','right','top','bottom'])camera[key]=fit[key];camera.position.set(...fit.position);camera.lookAt(...fit.target);camera.updateProjectionMatrix();}project();draw();}
  function allowed(){return active&&!document.hidden&&!simple&&available&&!media.matches;}
  function celebrate(now){motion={kind:'celebrate',start:now,duration:1800};player.rotation.y=0;setExpression('delighted');status();project();onBusyChange(true);}
  function revealEncounter(now){
    const {kind}=motion.encounter,effect=mazeEncounters[kind];
    motion.revealed=true;motion.pausing=true;motion.start=now;motion.duration=ENCOUNTER_DURATION;
    effectBadge.dataset.kind=kind;
    effectIcon.textContent=effect.icon;
    setInstruction(effectMessage,`${effect.name}！${effect.text}`,effect.english);
    setExpression(encounterFaces[kind]);
    status();project();draw();sound.play(kind);
  }
  function tick(now){
    frame=0;if(!motion||disposed||!active||document.hidden||(!motion.static&&!allowed())){finish();return;}const t=Math.max(0,Math.min(1,(now-motion.start)/motion.duration));
    if(motion.kind==='walk'){
      if(motion.pausing){
        if(t>=1){
          if(motion.static){finish();return;}
          motion.pausing=false;motion.start=now;motion.duration=330;status();project();
        }
        frame=requestAnimationFrame(tick);return;
      }
      const from=motion.path[motion.segment],to=motion.path[motion.segment+1];
      const pose=sampleMazeWalk(from,to,t);player.position.set(...pose.position);player.rotation.y=pose.heading;
      head.rotation.y=-pose.heading+.13;
      legs.forEach((leg,i)=>leg.rotation.x=pose.swing*(i?1:-1));arms.forEach((arm,i)=>arm.rotation.x=pose.swing*(i?-1:1));
      draw();if(!motion||disposed)return;
      if(t>=1){
        settledCell=to;rest();motion.segment++;
        if(motion.segment===motion.path.length-1){
          if(motion.win){celebrate(now);frame=requestAnimationFrame(tick);}else finish();
          return;
        }
        if(motion.segment===1&&motion.encounter){
          revealEncounter(now);if(!motion||disposed)return;
        }else{motion.start=now;status();project();}
      }
      frame=requestAnimationFrame(tick);return;
    }
    const goal=mazePoint(state.goal);player.position.set(goal[0],goal[1]+Math.abs(Math.sin(t*3*Math.PI))*.42*(1-t*.5),goal[2]);player.rotation.z=Math.sin(t*6*Math.PI)*.06;arms.forEach((arm,i)=>arm.rotation.z=(i?1:-1)*(2.4+Math.sin(t*10*Math.PI)*.18));confetti.visible=true;gateGlow.emissiveIntensity=.12+Math.sin(t*Math.PI)*.8;
    paperMaterials.forEach(m=>m.opacity=Math.sin(t*Math.PI)*.9);confetti.children.forEach((paper,i)=>{const angle=i*2.399963,r=.12+.66*Math.sin(t*Math.PI)*(.55+(i%4)*.13);paper.position.set(goal[0]+Math.cos(angle)*r,goal[1]+.4+2.2*Math.sin(t*Math.PI)*(.5+(i%7)/14),goal[2]+Math.sin(angle)*r);paper.rotation.set(t*9+i,t*7+i*.5,t*10+i*.3);});
    draw();if(t>=1)finish();else frame=requestAnimationFrame(tick);
  }
  const observer=new ResizeObserver(resize);observer.observe(world);observer.observe(board);
  function visibility(){if(document.hidden)finish();else resize();}
  function preference(){if(media.matches)finish();}
  document.addEventListener('visibilitychange',visibility);media.addEventListener('change',preference);
  const api={update(next){
    const previous=state,fresh=previous?.grid!==next.grid;state=next;
    if(fresh){finish();layout.clear();tiles=new Map();next.grid.forEach((open,index)=>{const [x,,z]=mazePoint(index);if(open){const tile=mesh('box','#fff3d7',[.965,.09,.965],[x,.035,z],layout);tile.castShadow=false;tiles.set(index,tile);}else{mesh('box','#608568',[.98,.58,.98],[x,.29,z],layout);mesh('box','#829b72',[.94,.045,.94],[x,.60,z],layout);}});gate.position.set(...mazePoint(next.goal));settledCell=next.position;player.position.set(...mazePoint(next.position));player.rotation.y=Math.PI/2;setExpression('smiling');}
    for(const [index,tile]of tiles)tile.material=material(index===next.pendingIndex?'#ecd18a':index===next.position?'#b8d4af':index===next.start?'#b6ddd7':index===next.goal?'#f7d67c':next.visited.includes(index)?'#dae6bc':'#fff3d7');
    if(!fresh&&previous.steps!==next.steps&&next.move){
      finish();
      const {encounter,path}=next.move;
      const animated=allowed();
      if(animated||(encounter&&active&&!document.hidden)){
        if(encounter)sound.prepare();
        const start=performance.now();
        settledCell=animated?previous.position:encounter.cell;
        player.position.set(...mazePoint(settledCell));
        motion={kind:'walk',path:[previous.position,...path],segment:animated?0:1,encounter,win:next.phase==='complete',static:!animated,start,duration:620};
        if(!animated)revealEncounter(start);
        status();onBusyChange(Boolean(motion));
        if(motion)frame=requestAnimationFrame(tick);
      }
    }
    status();resize();
  },get isAnimating(){return Boolean(motion);},setSoundEnabled:sound.setEnabled,setActive(value){active=Boolean(value);if(!active)finish();else resize();},setSimple(value){simple=Boolean(value)||!available;finish();resize();},dispose(){disposed=true;active=false;finish();sound.dispose();observer.disconnect();document.removeEventListener('visibilitychange',visibility);media.removeEventListener('change',preference);renderer?.domElement.removeEventListener('webglcontextlost',lost);renderer?.domElement.removeEventListener('webglcontextrestored',restored);Object.values(geometry).forEach(g=>g.dispose());materials.forEach(m=>m.dispose());paperMaterials.forEach(m=>m.dispose());ringMaterial.dispose();sun.shadow.dispose();renderer?.dispose();world.remove();entrance.remove();exit.remove();effectBadge.remove();toggle.remove();caption.remove();}};
  toggle.onclick=()=>api.setSimple(!simple);status();return api;
}
