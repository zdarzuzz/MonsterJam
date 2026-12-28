import React,{useEffect,useRef,useState,useMemo} from 'react';
import {createRoot} from 'react-dom/client';
import {TYPES,createMonster,typeOf,typeIdOf,voiceLabel,stepFeel,DEFAULT_BPM} from './monsters.js';
import {COLS,ROWS,CAPACITY,COOLDOWN,DEFAULT_MASTER,validate,countTypes,instanceName,canPlace,audibleMix,departurePath,DEPARTURE_MS} from './ensemble.js';
import {audio} from './audio.js';
import {assetUrl} from './assets.js';
import './style.css';

const KEY='monster-jam-v1';
const safeParse=s=>{try{return JSON.parse(s)}catch{return null}};
function loadInitial(){try{if(location.hash.startsWith('#jam=')){const decoded=decodeURIComponent(escape(atob(location.hash.slice(5))));const x=validate(safeParse(decoded));if(x)return x}const x=validate(safeParse(localStorage.getItem(KEY)));if(x)return x}catch{}return {monsters:[],bpm:DEFAULT_BPM,master:DEFAULT_MASTER,fatigue:true}}
function download(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)}
const iconChars={play:'▶',stop:'■',record:'●',mix:'☷',save:'↓',share:'↗',help:'?',close:'×',reset:'↺',clear:'✕',volume:'♪',moon:'☾',import:'↑',settings:'⚙'};
function Icon({name}){const shapes={play:<path d="M7 4l13 8L7 20z" fill="currentColor"/>,stop:<rect x="6" y="6" width="12" height="12" rx="1" fill="currentColor"/>,record:<circle cx="12" cy="12" r="6.5" fill="currentColor"/>,mix:<><path d="M5 3v18M12 3v18M19 3v18"/><rect x="2.5" y="7" width="5" height="4" rx="1" fill="currentColor"/><rect x="9.5" y="14" width="5" height="4" rx="1" fill="currentColor"/><rect x="16.5" y="5" width="5" height="4" rx="1" fill="currentColor"/></>,save:<><path d="M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4"/></>,share:<><path d="M12 15V3m-5 5 5-5 5 5M5 13v8h14v-8"/></>,close:<path d="m6 6 12 12M18 6 6 18"/>,moon:<path d="M20 15.4A9 9 0 0 1 8.6 4 9 9 0 1 0 20 15.4Z" fill="currentColor"/>,reset:<><path d="M5 7a8 8 0 1 1-1 9M5 3v5h5"/></>,trash:<><path d="M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 3v7m4-7v7"/></>,clear:<><path d="M15.5 3 9 10m3.3-2.8 4.5 4.2-5.8 7.1c-1.6 1.8-4.9 1.9-7.5.3 2-1.5 3-3.1 3.2-5.3l4.6-5.2m-5.4 7.1 5 4M19 3v5m-2.5-2.5h5"/></>,settings:<><circle cx="12" cy="12" r="3"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/></>,help:<><circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.8 2.1c-1.3.8-1.3 1.5-1.3 2.4m0 3h.01"/></>};return shapes[name]?<svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{shapes[name]}</svg>:<span aria-hidden="true">{iconChars[name]||'•'}</span>}
// Eggs and sleep illustrations are individual transparent cutouts; no atlas frames can leak into them.
function Sprite({type,frame='idle',active=false,className='',effects={},beat=.56}){
 const egg=frame==='egg',sleeping=frame==='sleep',newArt=!egg&&!sleeping;
 const x={egg:0,idle:0,play:0,play2:20}[frame]??0;
 const url=assetUrl(egg?'art/eggs/'+type.id+'.webp':sleeping?'art/sleep/'+type.id+'.webp':'art/performance-'+type.sheet+'.webp');
 return <span aria-hidden="true" className={'sprite '+(egg?'egg-frame ':sleeping?'sleep-frame ':'performance-atlas ')+className+(active&&newArt?' sprite-playing':'')} style={{backgroundImage:'url('+JSON.stringify(url)+')','--sprite-y':egg||sleeping?'0%':type.row*50+'%','--sprite-x':x+'%','--anim-time':Math.min(.85,Math.max(.48,beat))+'s','--distort':effects.distortion||0,'--resonance':effects.resonance||0,'--reverb':effects.reverb||0,'--delay':effects.delay||0}}/>;
}
// A visual-only snapshot is left behind for the bubble burst. The musical voice is gone immediately.
const POP_MS=560;
function BubblePop({monster,frame}){
 const t=typeOf(monster.id);
 return <span className="monster-pop" aria-hidden="true" style={{left:(monster.x+.5)*100/COLS+'%',top:(monster.y+.5)*100/ROWS+'%','--pop-color':t.color}}>
  <span className="pop-body"><Sprite type={t} frame={frame}/></span>
  <span className="pop-ring"/>
  {Array.from({length:8},(_,i)=><i key={i} className="pop-droplet" style={{'--pop-angle':(i*45+18)+'deg','--pop-distance':(42+(i%3)*9)+'%', '--pop-size':(5+i%3*2)+'px'}}/>)}
 </span>;
}
function SleepLetters(){
 return <span className="sleep-letters" aria-hidden="true"><i>Z</i><i>Z</i><i>Z</i></span>;
}
function Range({label,value,min=0,max=1,step=.01,onChange,format=v=>Math.round(v*100)+'%',small=false}){return <label className={'range-control '+(small?'small':'')}><span>{label}</span><input aria-label={label} type="range" min={min} max={max} step={step} value={value} onChange={e=>onChange(+e.target.value)} style={{'--progress':100*(value-min)/(max-min)+'%'}}/><output>{format(value)}</output></label>}
function WaveIcon({wave}){return <svg viewBox="0 0 42 21" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={{sine:'M1 10Q6 -4 11 10T21 10T31 10T41 10',triangle:'M1 10L11 2L21 18L31 2L41 10',sawtooth:'M1 18L14 2V18L27 2V18L40 2V18',square:'M1 17V3H11V17H21V3H31V17H41'}[wave]}/></svg>}
function Btn({children,icon,primary=false,className='',...rest}){return <button className={'btn '+(primary?'primary ':'')+className} {...rest}>{icon&&<Icon name={icon}/>}<span>{children}</span></button>}
function Energy({monster}){return <div className="energy"><span><Icon name="moon"/> {monster.sleep>0?'Спит · '+Math.ceil(monster.sleep)+' сек.':'Энергия'}</span><strong>{Math.round(monster.energy)}%</strong><div className="energy-track"><i style={{width:monster.energy+'%',background:monster.energy<25?'#d85c48':'#df94ab'}}/></div></div>}
function Panel({monster,displayName,update,onClose,onRemove,step,playing,onPreview,resetPattern,clearing}){
 const t=typeOf(monster.id);
 return <aside className="inspector paper" data-tour="panel" inert={clearing?true:undefined}>
  <div className="monster-head"><div className="portrait" style={{background:t.color+'66'}}><Sprite type={t} frame={monster.sleep>0?'sleep':'idle'}/></div><div className="monster-heading"><div className="type-label">{t.role}</div><h2>{displayName}</h2><Energy monster={monster}/></div><button className="round close" aria-label="Закрыть настройки" title="Закрыть" onClick={onClose}><Icon name="close"/></button></div>
  <section className="panel-section sequencer" data-tour="sequence">
   <div className="section-title"><h3>{t.sample?'Ритм и тембр':'Секвенсор'}</h3><div className="octave-control"><button aria-label="Октава ниже" onClick={()=>update({oct:Math.max(1,monster.oct-1)})}>−</button><span>{t.sample?'Регистр '+monster.oct:'C'+monster.oct}</span><button aria-label="Октава выше" onClick={()=>update({oct:Math.min(6,monster.oct+1)})}>+</button></div></div>
   <div className="sequence-grid">
    <i/>{Array.from({length:8},(_,s)=><div key={s} className={'step-label '+(playing&&step===s?'now':'')}>{s+1}</div>)}
    {Array.from({length:8},(_,r)=>7-r).map(n=><React.Fragment key={n}><button className="note-label" title={'Прослушать '+voiceLabel(t,monster.oct,n)} onClick={()=>onPreview(monster,n)}>{t.sample?n+1:voiceLabel(t,monster.oct,n)}</button>{Array.from({length:8},(_,s)=>{const index=s*8+n,on=monster.pattern.includes(index);return <button key={s} className={'note-cell '+(on?'on ':'')+(playing&&step===s?'playhead':'')} style={{'--note-color':t.color}} aria-label={voiceLabel(t,monster.oct,n)+', шаг '+(s+1)} aria-pressed={on} onClick={()=>{update({pattern:on?monster.pattern.filter(p=>p!==index):[...monster.pattern,index]});if(!on)onPreview(monster,n)}}/>})}</React.Fragment>)}
   </div>
   <div className="sequence-actions"><button onClick={()=>update({pattern:[]})}>Очистить</button><button onClick={resetPattern}>Базовая партия <Icon name="reset"/></button></div>
  </section>
  <section className="panel-section">{t.sample?<><div className="section-title"><h3>Живой звук</h3><span className="quiet">Сэмпл</span></div><div className="sample-note">8 вариантов тембра · меняй ритм и регистр</div></>:<><div className="section-title"><h3>Форма волны</h3><span className="quiet">Акустический осциллятор</span></div><div className="wave-options">{['sine','triangle','sawtooth','square'].map(w=><button key={w} aria-label={w} title={{sine:'Синус',triangle:'Треугольник',sawtooth:'Пила',square:'Квадрат'}[w]} onClick={()=>update({wave:w})} className={monster.wave===w?'selected':''}><WaveIcon wave={w}/></button>)}</div></>}</section>
  <section className="panel-section" data-tour="effects"><div className="section-title"><h3>Способности</h3><span className="quiet">Эффекты</span></div>
   <Range label="Реверберация" value={monster.reverb} onChange={v=>update({reverb:v})}/>
   <Range label="Эхо" value={monster.delay} onChange={v=>update({delay:v})}/>
   <Range label="Резонанс" value={monster.resonance} onChange={v=>update({resonance:v})}/>
   <Range label="Искажение" value={monster.distortion} onChange={v=>update({distortion:v})}/>
  </section>
  <section className="panel-section"><div className="section-title"><h3>ADSR</h3><span className="quiet">Огибающая</span></div>
   <div className="adsr-grid">{[['A','attack',1],['D','decay',1],['S','sustain',1],['R','release',1.5]].map(([label,key,max])=><label key={key} className="knob-container" title={{attack:'Атака',decay:'Спад',sustain:'Удержание',release:'Затухание'}[key]}><span className="knob" style={{'--angle':(-135+270*monster[key]/max)+'deg'}}><i/></span><input type="range" aria-label={key} min={key==='attack'?0:.01} max={max} step=".01" value={monster[key]} onChange={e=>update({[key]:+e.target.value})}/><b>{label}</b><small>{key==='sustain'?Math.round(monster[key]*100)+'%':monster[key].toFixed(2)+' с'}</small></label>)}</div>
  </section>
  <section className="panel-section"><Range label="Громкость" value={monster.volume} onChange={v=>update({volume:v})}/><Range label="Панорама" value={monster.pan} min={-1} max={1} onChange={v=>update({pan:v})} format={v=>Math.abs(v)<.03?'C':(v<0?'L':'R')+Math.round(Math.abs(v)*100)}/><button className="remove" onClick={onRemove}>Вернуть в яйцо</button></section>
 </aside>
}
const TOUR=[
 {target:'logo',title:'Добро пожаловать в Monster Jam!',text:'Это музыкальная поляна. Здесь каждый монстрик — отдельный голос синтезатора. Логотип возвращает к полю.'},
 {target:'eggs',title:'Выбери яйцо',text:'В библиотеке девять видов. Перетащи яйцо на поляну. Через пять секунд появится новое яйцо того же вида — можно создать целый хор.'},
 {target:'field',title:'Засели поляну',text:'Нажми на свободную клетку, чтобы вылупить выбранного монстрика. Можно перемещать взрослых существ по клеткам.'},
 {target:'sequence',title:'Напиши партию',text:'У мелодических монстриков — восемь нот, у голосовых и шумовых — восемь вариантов тембра. Все играют по восьми шагам в общем ритме.'},
 {target:'effects',title:'Измени характер звука',text:'Эффекты меняют голос и внешний облик монстрика. ADSR управляет тем, как звук возникает и затухает.'},
 {target:'transport',title:'Пусть поляна зазвучит',text:'Запусти музыку, настрой BPM, запиши аудио или сохрани настройки. Монстрики иногда засыпают, а затем снова вступают в такт.'},
 {target:'mixer',title:'Собери ансамбль',text:'В микшере можно настроить громкость, панораму, отключить голос или оставить его соло. Там же общие эффекты.'}
];
function Tutorial({step,next,skip,selected}){
 const [rect,setRect]=useState(null);
 useEffect(()=>{const measure=()=>{let el=document.querySelector('[data-tour="'+TOUR[step].target+'"]');if(!el)el=document.querySelector('[data-tour="field"]');if(el){const b=el.getBoundingClientRect();setRect({left:Math.max(4,b.left-5),top:Math.max(4,b.top-5),width:Math.min(innerWidth-b.left+1,b.width+10),height:Math.min(innerHeight-b.top+1,b.height+10)})}};measure();const ro=new ResizeObserver(measure);ro.observe(document.body);window.addEventListener('resize',measure);window.addEventListener('scroll',measure,true);let t=setTimeout(measure,180);return()=>{ro.disconnect();clearTimeout(t);window.removeEventListener('resize',measure);window.removeEventListener('scroll',measure,true)}},[step,selected]);
 if(!rect)return null;const wide=innerWidth>700,w=Math.min(345,innerWidth-24),top=rect.top+rect.height+18<innerHeight-245?rect.top+rect.height+12:Math.max(12,rect.top-218),left=Math.max(12,Math.min(innerWidth-w-12,rect.left+(rect.width-w)/2));
 return <div className="tour-layer"><div className="spotlight" style={rect}/><div className="tour-tooltip paper" style={{top,left,width:w}}><div className="tour-progress"><span>Знакомство с поляной</span><b>{step+1}/{TOUR.length}</b></div><h3>{TOUR[step].title}</h3><p>{TOUR[step].text}</p><div className="tour-actions"><button className="text-button" onClick={skip}>Пропустить</button><Btn primary onClick={next}>{step===TOUR.length-1?'Готово':'Далее'}</Btn></div></div></div>
}
function Modal({children,onClose,className='',label}){useEffect(()=>{const key=e=>{if(e.key==='Escape')onClose()};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)},[onClose]);return <div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)onClose()}}><section className={'modal paper '+className} role="dialog" aria-modal="true" aria-label={label}><button className="round modal-close" aria-label="Закрыть" onClick={onClose}><Icon name="close"/></button>{children}</section></div>}
function App(){
 const initial=useMemo(loadInitial,[]);
 const [monsters,setMonsters]=useState(initial.monsters),[bpm,setBpm]=useState(initial.bpm),[master,setMaster]=useState(initial.master),[fatigue,setFatigue]=useState(initial.fatigue),[uiSound,setUiSound]=useState(true);
 const [armed,setArmed]=useState(null),[selected,setSelected]=useState(null),[playing,setPlaying]=useState(false),[step,setStep]=useState(-1),[active,setActive]=useState([]),[recording,setRecording]=useState(false),[modal,setModal]=useState(null),[hatch,setHatch]=useState(null),[toast,setToast]=useState(''),[loading,setLoading]=useState(true),[progress,setProgress]=useState(0),[tutorial,setTutorial]=useState(null);
 const [cooldowns,setCooldowns]=useState({}),[clock,setClock]=useState(Date.now());
 const [clearing,setClearing]=useState(false),[undoMeadow,setUndoMeadow]=useState(null),[popping,setPopping]=useState([]);
 const clearingRef=useRef(false),clearTimer=useRef(null),arrangementEpoch=useRef(0),popTimers=useRef(new Set());
 const cooldownRef=useRef({}),animUntil=useRef(new Map());
 const monsRef=useRef(monsters),bpmRef=useRef(bpm),fatigueRef=useRef(fatigue),playingRef=useRef(playing),stepRef=useRef(-1),fileRef=useRef(),dragRef=useRef(null),toastTimer=useRef(null),hatchFromTour=useRef(false);
 const chosen=monsters.find(m=>m.id===selected), panelMonster=chosen||popping.at(-1)?.monster, counts=countTypes(monsters), full=monsters.length>=CAPACITY;
 function notify(msg){setToast(msg);clearTimeout(toastTimer.current);toastTimer.current=setTimeout(()=>setToast(''),3600)}
 useEffect(()=>()=>{clearTimeout(clearTimer.current);clearTimeout(toastTimer.current);popTimers.current.forEach(clearTimeout)},[]);
 useEffect(()=>{let alive=true;const urls=['/art/meadow.webp',...TYPES.map(t=>'/art/eggs/'+t.id+'.webp'),...Array.from({length:3},(_,i)=>'/art/performance-'+i+'.webp'),...TYPES.map(t=>'/art/sleep/'+t.id+'.webp')].map(assetUrl);let done=0;const start=performance.now();Promise.all(urls.map(url=>new Promise(resolve=>{let img=new Image();img.onload=img.onerror=()=>{if(alive)setProgress(Math.round(++done/urls.length*100));resolve()};img.src=url}))).then(()=>{setTimeout(()=>{if(alive){setLoading(false);try{if(!localStorage.getItem('monster-jam-tour'))setTutorial(0)}catch{setTutorial(0)}}},Math.max(0,1400-(performance.now()-start)))});return()=>{alive=false}},[]);
 useEffect(()=>{monsRef.current=monsters;const mix=audibleMix(monsters);monsters.forEach(m=>audio.update(m,mix.active.has(m.id),mix.level(m)));},[monsters]);
 useEffect(()=>{if(!Object.keys(cooldowns).length)return;const timer=setInterval(()=>{const now=Date.now();setClock(now);const next=Object.fromEntries(Object.entries(cooldownRef.current).filter(([,end])=>end>now));if(Object.keys(next).length!==Object.keys(cooldownRef.current).length){cooldownRef.current=next;setCooldowns(next)}},200);return()=>clearInterval(timer)},[cooldowns]);
 const getRemaining=id=>Math.max(0,Math.ceil(((cooldowns[id]||0)-clock)/1000));
 function startCooldown(id){const now=Date.now();const next={...cooldownRef.current,[id]:now+COOLDOWN};cooldownRef.current=next;setCooldowns(next);setClock(now)}
 function resetCooldowns(){cooldownRef.current={};setCooldowns({})}
 function eggReady(id){return (cooldownRef.current[id]||0)<=Date.now()}

 useEffect(()=>{bpmRef.current=bpm;audio.setTempo(bpm)},[bpm]);useEffect(()=>{fatigueRef.current=fatigue},[fatigue]);useEffect(()=>{playingRef.current=playing},[playing]);useEffect(()=>{audio.updateMaster(master)},[master]);
 useEffect(()=>{audio.ui=uiSound},[uiSound]);
 useEffect(()=>{try{localStorage.setItem(KEY,JSON.stringify(snapshot()))}catch{}},[monsters.map(m=>JSON.stringify({...m,energy:0,sleep:0})).join(),bpm,master,fatigue]);
 function snapshot(){return {version:3,monsters:monsters.map(m=>({...m,energy:100,sleep:0})),bpm,master,fatigue}}
 useEffect(()=>{
  if(!playing){setStep(-1);setActive([]);stepRef.current=-1;animUntil.current.clear();return}
  let cancelled=false,timer,nextAt=performance.now(),last=nextAt;
  audio.setTempo(bpmRef.current);
  const tick=()=>{
   if(cancelled||clearingRef.current)return;const now=performance.now(),elapsed=Math.max(0,(now-last)/1000);last=now;
   const s=(stepRef.current+1)%8;stepRef.current=s;setStep(s);
   const previous=monsRef.current,previousMix=audibleMix(previous);
   const next=previous.map(m=>{const t=typeOf(m);if(!fatigueRef.current)return m.sleep?{...m,energy:100,sleep:0}:m;
    if(m.sleep>0){const rem=Math.max(0,m.sleep-elapsed);return {...m,sleep:rem,energy:rem?100*(1-rem/t.rest):100}}
    if(!previousMix.active.has(m.id))return m;
    let hash=0;for(const c of m.id)hash=(hash*31+c.charCodeAt(0))|0;
    const stamina=t.energy*(.96+(Math.abs(hash)%13)/100);
    const energy=Math.max(0,m.energy-elapsed*100/stamina);return {...m,energy,sleep:energy<=0?t.rest:0}
   });
   monsRef.current=next;setMonsters(next);
   const mix=audibleMix(next),duration=60/bpmRef.current/2;
   // One shared onset per step. Accent the beat while allowing offbeat parts to breathe.
   const onset=audio.ctx.currentTime+.025;
   next.forEach(m=>{
    const audible=mix.active.has(m.id);audio.update(m,audible,mix.level(m));
    if(!audible){animUntil.current.delete(m.id);return}
    const notes=m.pattern.filter(n=>Math.floor(n/8)===s);
    if(notes.length){
     const feel=stepFeel(typeOf(m),s);
     const velocity=feel.accent/Math.sqrt(notes.length);
     const noteLength=duration*feel.length;
     const noteOnset=onset+duration*feel.offset;
     notes.forEach(n=>audio.play(m,n%8,noteOnset,noteLength,velocity));
     // Let a full six-frame gesture complete, instead of turning the atlas on/off each step.
     animUntil.current.set(m.id,now+Math.max(60/bpmRef.current*1000, (noteLength+m.release)*1000));
    }
   });
   setActive(next.filter(m=>mix.active.has(m.id)&&(animUntil.current.get(m.id)||0)>now).map(m=>m.id));
   nextAt+=duration*1000;if(nextAt<performance.now()-100)nextAt=performance.now()+duration*1000;timer=setTimeout(tick,Math.max(8,nextAt-performance.now()));
  };tick();return()=>{cancelled=true;clearTimeout(timer);monsRef.current.forEach(m=>audio.silence(m.id))};
 },[playing]);
 const update=(id,change)=>!clearingRef.current&&setMonsters(old=>old.map(m=>m.id===id?{...m,...change}:m));
 const updateChosen=change=>chosen&&update(chosen.id,change);
 async function preview(m,n){if(clearingRef.current)return;try{await audio.ready();if(clearingRef.current||!monsRef.current.some(v=>v.id===m.id))return;audio.update(m,true);const onset=audio.ctx.currentTime+.025;audio.play(m,n,onset,.22)}catch(e){notify(e.message)}}
 async function play(){if(playing||clearingRef.current)return;const epoch=arrangementEpoch.current;try{await audio.ready();if(clearingRef.current||epoch!==arrangementEpoch.current)return;monsRef.current.forEach(m=>audio.bufferFor(m));setPlaying(true)}catch(e){notify(e.message)}}
 async function stop(){setPlaying(false);if(recording)await finishRecord()}
 async function startRecord(){if(clearingRef.current)return;if(recording)return finishRecord();const epoch=arrangementEpoch.current;try{await audio.ready();if(clearingRef.current||epoch!==arrangementEpoch.current)return;await audio.recordStart();if(clearingRef.current||epoch!==arrangementEpoch.current){await audio.recordStop();return}setRecording(true);setPlaying(true);notify('Запись началась')}catch(e){notify(e.message)}}
 async function finishRecord(){try{let blob=await audio.recordStop();setRecording(false);const ext=blob.type.includes('mp4')?'m4a':blob.type.includes('ogg')?'ogg':'webm';download(blob,'Monster-Jam.'+ext);notify('Аудиозапись сохранена')}catch(e){setRecording(false);notify('Не удалось сохранить запись')}}
 function chooseEgg(id){
  if(clearingRef.current)return;
  if(monsRef.current.length>=CAPACITY){notify('На поляне больше нет свободного места');return}
  if(!eggReady(id)){notify('Новое яйцо появится через '+Math.ceil((cooldownRef.current[id]-Date.now())/1000)+' сек.');return}
  setArmed(a=>a===id?null:id);if(tutorial===1)setTutorial(2)
 }
 function place(id,x,y,move=false){
  if(clearingRef.current)return;
  const type=typeOf(id);if(!type)return;
  const current=monsRef.current, existing=move?current.find(m=>m.id===id):null;
  if(move&&!existing)return;
  if(!move&&current.length>=CAPACITY){notify('На поляне больше нет свободного места');return}
  const error=canPlace(current,x,y,existing?.id);if(error){notify(error);return}
  if(existing){update(id,{x,y});setSelected(id);setArmed(null);return}
  if(!eggReady(type.id)){notify('Яйцо ещё растёт. Подожди немного.');return}
  const monster=createMonster(type,x,y),next=[...current,monster];setUndoMeadow(null);monsRef.current=next;setMonsters(next);startCooldown(type.id);
  setArmed(null);setSelected(monster.id);setHatch(type);setModal('hatch');hatchFromTour.current=tutorial===2;
  audio.ready().then(()=>{if(clearingRef.current||!monsRef.current.some(v=>v.id===monster.id))return;const mix=audibleMix(monsRef.current);audio.update(monster,true,mix.level(monster));if(!playingRef.current)audio.play(monster,type.sample?3:0,audio.ctx.currentTime+.014,.42,.74)}).catch(()=>{})
 }
 function onCell(x,y){if(clearingRef.current)return;if(armed){place(armed,x,y);return}if(tutorial===2){let t=TYPES.find(t=>eggReady(t.id));if(t)place(t.id,x,y);return}if(chosen){update(chosen.id,{x,y});notify(instanceName(chosen,monsters)+' перемещён')}}
 function onDrag(e,id,kind){
  if(clearingRef.current){e.preventDefault();return}
  if(kind==='egg'&&(full||!eggReady(id))){e.preventDefault();notify(full?'На поляне больше нет свободного места':'Яйцо ещё растёт');return}
  dragRef.current={id,kind};e.dataTransfer.effectAllowed=kind==='egg'?'copy':'move';e.dataTransfer.setData('text/plain',id);e.dataTransfer.setData('application/x-monster-kind',kind);if(kind==='egg')setArmed(id)
 }
 function onDrop(e,x,y){e.preventDefault();let id=e.dataTransfer.getData('text/plain')||dragRef.current?.id,kind=e.dataTransfer.getData('application/x-monster-kind')||dragRef.current?.kind;if(id)place(id,x,y,kind==='move');dragRef.current=null}
 function remove(id){
  const removed=monsRef.current.find(m=>m.id===id);if(clearingRef.current||!removed)return;
  const next=monsRef.current.filter(m=>m.id!==id);monsRef.current=next;
  audio.dispose(id);animUntil.current.delete(id);setActive(old=>old.filter(value=>value!==id));
  setMonsters(next);setSelected(old=>old===id?null:old);setArmed(null);
  if(!window.matchMedia('(prefers-reduced-motion: reduce)').matches){
   const frame=removed.sleep>0?'sleep':active.includes(id)?'play':'idle';
   setPopping(old=>[...old,{monster:removed,frame}]);
   const timer=setTimeout(()=>{popTimers.current.delete(timer);setPopping(old=>old.filter(p=>p.monster.id!==id))},POP_MS);popTimers.current.add(timer);
  }
  notify('Монстрик вернулся в ясли')
 }
 function clearMeadow(){
  const previous=monsRef.current;
  if(clearingRef.current||!previous.length)return;
  // Stop the performance first; allow an active recording to finish normally.
  clearingRef.current=true;arrangementEpoch.current++;setClearing(true);playingRef.current=false;stop();
  setUndoMeadow(previous);setArmed(null);setModal(null);setHatch(null);setTutorial(null);
  dragRef.current=null;animUntil.current.clear();setActive([]);previous.forEach(m=>audio.dispose(m.id));
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  clearTimer.current=setTimeout(()=>{
   monsRef.current=[];setMonsters([]);setSelected(null);resetCooldowns();
   // A shared melody in the URL must not reappear after refreshing an emptied board.
   if(location.hash.startsWith('#jam='))history.replaceState(null,'',location.pathname+location.search);
   clearingRef.current=false;setClearing(false);
   notify('Поляна свободна! Собери новую мелодию');
  },reduced?30:DEPARTURE_MS);
 }
 function undoClear(){
  if(clearingRef.current||monsRef.current.length||!undoMeadow)return;
  monsRef.current=undoMeadow;setMonsters(undoMeadow);setUndoMeadow(null);setArmed(null);setSelected(null);
  notify('Ансамбль вернулся на поляну');
 }
 function closeModal(){if(modal==='hatch'&&hatchFromTour.current){setTutorial(3);hatchFromTour.current=false}setModal(null)}
 function endTour(){setTutorial(null);try{localStorage.setItem('monster-jam-tour','1')}catch{}}
 function nextTour(){if(tutorial===TOUR.length-1){endTour();return}if(tutorial===1&&!armed){const t=TYPES.find(t=>eggReady(t.id));if(t)setArmed(t.id)}if(tutorial===2){if(!monsters.length){notify("Сначала поставь яйцо на свободную клетку");return}if(!chosen)setSelected(monsters[0].id)}setTutorial(n=>n+1)}
 function save(){download(new Blob([JSON.stringify(snapshot(),null,2)],{type:'application/json'}),'Monster-Jam.json');notify('Настройки композиции сохранены')}
 async function share(){const hash=btoa(unescape(encodeURIComponent(JSON.stringify(snapshot()))));const url=location.origin+location.pathname+'#jam='+hash;try{await navigator.clipboard.writeText(url);notify('Ссылка на композицию скопирована')}catch{setModal('share');setShareUrl(url)}}
 const [shareUrl,setShareUrl]=useState('');
 async function importProject(e){let f=e.target.files?.[0];if(!f||clearingRef.current){e.target.value='';return;}try{const data=validate(safeParse(await f.text()));if(!data)throw Error();if(clearingRef.current){e.target.value='';return}arrangementEpoch.current++;setUndoMeadow(null);setPlaying(false);monsters.forEach(m=>audio.dispose(m.id));resetCooldowns();monsRef.current=data.monsters;setMonsters(data.monsters);setBpm(data.bpm);setMaster(data.master);setFatigue(data.fatigue);setSelected(null);setArmed(null);notify('Композиция загружена')}catch{notify('Этот файл не похож на композицию Monster Jam')}e.target.value=''}
 function setAllEnergy(){setMonsters(old=>old.map(m=>({...m,energy:100,sleep:0})))}
 const onUiClick=e=>{if(e.target.closest('button, input[type="checkbox"], input[type="range"], select'))audio.tap()};
 return <div className="app" onClickCapture={onUiClick}>
  <header className="top-bar paper">
   <button className="brand" data-tour="logo" disabled={clearing} onClick={()=>{setSelected(null);setArmed(null)}} title="Вернуться к поляне"><span className="brand-mark"><i/><i/><i/><i/><i/></span><span className="wordmark">monster<span>jam</span><i>.</i></span></button>
   <div className="egg-library" data-tour="eggs"><div className="egg-title"><strong>Ясли</strong><small>{monsters.length}/{CAPACITY} на поляне</small></div><div className="eggs">{TYPES.map(t=>{const remaining=getRemaining(t.id);return <button key={t.id} title={t.name+' · '+t.role+(remaining?' · готовится '+remaining+' сек.':'')} className={'egg '+(armed===t.id?'armed ':'')+(remaining?'recharging':'')} style={{'--egg-color':t.color,'--egg-fill':remaining?Math.max(0,1-((cooldowns[t.id]-clock)/COOLDOWN))*100+'%':'100%'}} draggable={!remaining&&!full&&!clearing} disabled={clearing} onDragStart={e=>onDrag(e,t.id,'egg')} onDragEnd={()=>{dragRef.current=null}} onClick={()=>chooseEgg(t.id)} aria-pressed={armed===t.id} aria-label={t.name+(remaining?' · яйцо через '+remaining+' сек.':' · яйцо готово')}><Sprite type={t} frame="egg"/><span>{t.name}</span>{counts[t.id]>0&&<b className="egg-count">{counts[t.id]}</b>}{remaining>0&&<b className="egg-timer">{remaining} с</b>}<i className="egg-recharge-track"/></button>})}</div></div>
   <div className="header-actions"><button className="round" title="Инструкция" aria-label="Инструкция" disabled={clearing} onClick={()=>setTutorial(0)}><Icon name="help"/></button><button className="round" title="Настройки" aria-label="Настройки" disabled={clearing} onClick={()=>setModal('settings')}><Icon name="settings"/></button></div>
  </header>
  <main className={'workspace '+(panelMonster?'with-inspector ':'')+(clearing?'is-clearing':'')}>
   <section className="meadow" data-tour="field" aria-label="Музыкальная поляна">
    <div className="field-banner"><span className="field-status"><i className={playing?'live':''}/>{clearing?'Монстрики разбегаются…':playing?'Поляна играет':'Музыкальная поляна'}</span><span className={'field-count '+(full?'field-full':'')}>{monsters.length} / {CAPACITY}</span><span className="field-key" title="Базовые партии: До мажор → Ля минор 7">{playing?(step<4?'C':'Am7'):'C · Am7'}</span>{full&&!clearing&&<span className="full-banner">Нет свободных клеток</span>}<button className="clear-meadow" title="Очистить поляну и начать новую мелодию" disabled={!monsters.length||clearing} onClick={clearMeadow}><Icon name="clear"/><span>Очистить поляну</span></button></div>
    <div className="grid-field" style={{'--cols':COLS,'--rows':ROWS,'--crowd-width':(monsters.length>36?7.2:monsters.length>20?9.6:monsters.length>12?12:15)+'%'}}>{Array.from({length:COLS*ROWS},(_,i)=>{let x=i%COLS,y=Math.floor(i/COLS),occupied=monsters.some(m=>m.x===x&&m.y===y);return <button className={'field-cell '+((x+y)%2?'alt ':'')+(armed&&!occupied?'available ':'')+(occupied?'occupied':'')} key={i} style={{gridColumn:x+1,gridRow:y+1}} aria-label={'Клетка '+(x+1)+', '+(y+1)} disabled={clearing} onDragOver={e=>{e.preventDefault();e.dataTransfer.dropEffect=dragRef.current?.kind==='move'?'move':'copy';e.currentTarget.classList.add('drop-hover')}} onDragLeave={e=>e.currentTarget.classList.remove('drop-hover')} onDrop={e=>{e.currentTarget.classList.remove('drop-hover');onDrop(e,x,y)}} onClick={()=>occupied?(armed&&notify('Клетка уже занята')):onCell(x,y)} />})}
    {monsters.map((m,index)=>{let t=typeOf(m.id),isSelected=selected===m.id,isPlaying=playing&&active.includes(m.id)&&m.sleep<=0,name=instanceName(m,monsters),path=clearing?departurePath(m,index):null;return <React.Fragment key={m.id}><button className={'monster '+(isSelected?'chosen ':'')+(isPlaying?'sounding ':'')+(m.sleep>0?'asleep':'')+(playing&&!m.sleep?' alive':'')+(clearing?' departing '+(path.flying?'flying':'running'):'')} style={{left:(m.x+.5)*100/COLS+'%',top:(m.y+.5)*100/ROWS+'%','--monster-color':t.color,'--res':m.resonance,'--dist':m.distortion,'--wet':m.reverb,'--echo':m.delay,zIndex:m.y+2,...(path?{'--escape-x':path.x+'vw','--escape-y':path.y+'vh','--escape-dir':path.direction,'--escape-duration':path.duration+'ms','--escape-delay':path.delay+'ms'}:{})}} draggable={!clearing} disabled={clearing} onDragStart={e=>onDrag(e,m.id,'move')} onDragEnd={()=>{dragRef.current=null}} onDragOver={e=>e.preventDefault()} onDrop={e=>onDrop(e,m.x,m.y)} onClick={()=>{if(armed){notify('Клетка уже занята');return}setSelected(m.id);setArmed(null)}} aria-label={name+' '+(m.sleep?'спит':'настройки')}><span className="ground-ring"/><span className="monster-fx"><Sprite type={t} frame={clearing?'play':m.sleep>0?'sleep':isPlaying?'play':'idle'} active={isPlaying||clearing} effects={m} beat={60/bpm}/></span>{m.sleep>0&&!clearing&&<SleepLetters/>}<span className="mini-energy"><i style={{width:m.energy+'%'}}/></span><span className="monster-name">{name}</span></button>{isSelected&&!clearing&&!armed&&<span className="monster-action-anchor" style={{left:(m.x+.5)*100/COLS+'%',top:(m.y+.5)*100/ROWS+'%'}}><button type="button" className="monster-remove" aria-label={'Удалить '+name} title={'Удалить '+name} onPointerDown={e=>e.stopPropagation()} onClick={e=>{e.stopPropagation();remove(m.id)}}><Icon name="trash"/><span>Удалить</span></button></span>}</React.Fragment>})}
    {popping.map(p=><BubblePop key={'pop-'+p.monster.id} {...p}/>)}
    </div>
    {!monsters.length&&!popping.length&&<div className="field-instruction"><span className="little-flower">✳</span><strong>{armed?'Выбери свободную клетку':undoMeadow?'Поляна свободна!':'Посели свой первый звук'}</strong><span>{armed?typeOf(armed).name+' ждёт на яйце':'Перетащи яйцо из яслей или нажми на него'}</span>{undoMeadow&&!armed&&<button className="undo-meadow" onClick={undoClear}><Icon name="reset"/>Вернуть ансамбль</button>}</div>}
    {armed&&monsters.length>0&&<div className="placement-hint"><b>{typeOf(armed).name}</b> · выбери клетку <button onClick={()=>setArmed(null)} aria-label="Отменить размещение">×</button></div>}
    {chosen&&!armed&&!clearing&&<div className="board-hint">Перетащи {typeOf(chosen.id).name.toLowerCase()} на другую клетку</div>}
   </section>
   {panelMonster&&<Panel key={panelMonster.id} monster={panelMonster} clearing={clearing||!chosen} displayName={chosen?instanceName(chosen,monsters):typeOf(panelMonster.id).name} update={updateChosen} onClose={()=>setSelected(null)} onRemove={()=>remove(panelMonster.id)} step={step} playing={playing} onPreview={preview} resetPattern={()=>updateChosen({pattern:typeOf(panelMonster.id).base.map(([s,n])=>s*8+n)})}/>}
  </main>
  <footer className="transport" data-tour="transport">
   <div className="transport-group"><Btn icon="play" primary onClick={play} disabled={clearing} className={playing?'playing':''} aria-label="Воспроизвести">{playing?'Играет':'Play'}</Btn><Btn icon="stop" disabled={clearing} onClick={stop}>Stop</Btn><Btn icon="record" onClick={startRecord} disabled={clearing} className={'record '+(recording?'recording':'')}>{recording?'Завершить':'Запись'}</Btn></div>
   <div className="tempo"><label htmlFor="bpm">BPM</label><button aria-label="Уменьшить темп" onClick={()=>setBpm(v=>Math.max(50,v-5))}>−</button><input id="bpm" type="number" min="50" max="180" value={bpm} onChange={e=>setBpm(Math.min(180,Math.max(50,+e.target.value||100)))}/><button aria-label="Увеличить темп" onClick={()=>setBpm(v=>Math.min(180,v+5))}>+</button></div>
   <div className="transport-group files"><div data-tour="mixer"><Btn icon="mix" disabled={clearing} onClick={()=>setModal('mixer')}>Микшер</Btn></div><Btn icon="save" disabled={clearing} onClick={save}>Сохранить</Btn><Btn icon="share" disabled={clearing} onClick={share}>Поделиться</Btn><button className="import-btn" title="Загрузить настройки" aria-label="Загрузить настройки" disabled={clearing} onClick={()=>fileRef.current.click()}><Icon name="import"/></button><input ref={fileRef} type="file" accept=".json,application/json" hidden onChange={importProject}/></div>
  </footer>
  {loading&&<div className="loader paper"><div className="loader-logo">monster<span>jam</span><b>.</b></div><div className="loader-monsters">{[TYPES[0],TYPES[4],TYPES[8]].map((t,i)=><div className="loader-dance" key={t.id} style={{animationDelay:i*.13+'s'}}><Sprite type={t} frame="play" active/></div>)}</div><p>Монстрики настраивают инструменты…</p><div className="load-track"><i style={{width:progress+'%'}}/></div><span>{progress}%</span></div>}
  {tutorial!==null&&!loading&&modal===null&&<Tutorial step={tutorial} next={nextTour} skip={endTour} selected={selected}/>}
  {modal==='hatch'&&hatch&&<Modal onClose={closeModal} className="hatch-modal" label={'Знакомься: '+hatch.name}><div className="hatch-illustration" style={{'--hatch-color':hatch.color}}><span className="hatch-star star1">✧</span><span className="hatch-star star2">✦</span><Sprite type={hatch} frame="play" active/><span className="hatch-star star3">✧</span></div><div className="type-label">Новый монстрик · {hatch.role}</div><h2>{hatch.name}!</h2><p>{hatch.desc}</p><div className="hatch-hint">{hatch.hint}</div><Btn primary onClick={closeModal}>На поляну</Btn></Modal>}
  {modal==='mixer'&&<Modal onClose={closeModal} className="mixer-modal" label="Микшер"><div className="modal-heading"><h2>Микшер</h2><p>Управляй всем ансамблем.</p></div><div className="mixer-master"><Range label="Общая громкость" value={master.volume} onChange={v=>setMaster(m=>({...m,volume:v}))}/><Range label="Общая реверберация" value={master.reverb} onChange={v=>setMaster(m=>({...m,reverb:v}))}/><Range label="Общее эхо" value={master.delay} onChange={v=>setMaster(m=>({...m,delay:v}))}/></div>{!monsters.length?<div className="empty-mixer">Поляна пока пуста. Добавь монстрика, чтобы управлять его голосом.</div>:<div className="mixer-list"><div className="mixer-row mixer-labels"><span>Голос</span><span>Громкость</span><span>Панорама</span><span>Mute / Solo</span></div>{monsters.map(m=>{const t=typeOf(m.id);return <div className="mixer-row" key={m.id}><div className="mix-name"><span className="mix-avatar" style={{background:t.color+'66'}}><Sprite type={t} frame={m.sleep?'sleep':'idle'}/></span><b>{instanceName(m,monsters)}</b></div><Range label="" value={m.volume} onChange={v=>update(m.id,{volume:v})} small/><Range label="" value={m.pan} min={-1} max={1} format={v=>Math.abs(v)<.03?'C':(v<0?'L':'R')+Math.round(Math.abs(v)*100)} onChange={v=>update(m.id,{pan:v})} small/><div className="mix-toggles"><button title="Отключить голос" aria-pressed={m.mute} className={m.mute?'is-muted':''} onClick={()=>update(m.id,{mute:!m.mute})}>M</button><button title="Соло" aria-pressed={m.solo} className={m.solo?'is-solo':''} onClick={()=>update(m.id,{solo:!m.solo})}>S</button></div></div>})}</div>}</Modal>}
  {modal==='settings'&&<Modal onClose={closeModal} className="settings-modal" label="Настройки"><h2>Настройки поляны</h2><label className="switch-row"><span><b>Звуки интерфейса</b><small>Тихий щелчок каждого элемента</small></span><input type="checkbox" checked={uiSound} onChange={e=>setUiSound(e.target.checked)}/></label><label className="switch-row"><span><b>Монстрики устают</b><small>Паузы на сон между партиями</small></span><input type="checkbox" checked={fatigue} onChange={e=>{setFatigue(e.target.checked);if(!e.target.checked)setAllEnergy()}}/></label><Btn icon="reset" onClick={()=>{setAllEnergy();notify('Все отдохнули')}}>Восстановить энергию</Btn><Btn icon="help" onClick={()=>{closeModal();setTutorial(0)}}>Пройти обучение снова</Btn><Btn icon="clear" className="settings-clear" disabled={!monsters.length||clearing} onClick={clearMeadow}>Очистить поляну</Btn></Modal>}
  {modal==='share'&&<Modal onClose={closeModal} label="Поделиться" className="settings-modal"><h2>Поделиться композицией</h2><p>Скопируй ссылку — она содержит настройки твоей поляны.</p><textarea value={shareUrl} readOnly onFocus={e=>e.target.select()}/></Modal>}
  {toast&&<div className="toast" role="status">{toast}</div>}
 </div>
}
createRoot(document.getElementById('root')).render(<App/>);
