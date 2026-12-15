'use strict';
const G=window.Tide, $=id=>document.getElementById(id);
const art=(name,cls='')=>`<img class="${cls}" src="art/${name}.webp" alt="">`;
const use=(name,cls='')=>`<svg class="${cls}" aria-hidden="true"><use href="#${name}"/></svg>`;
const badge=n=>`<span class="gild">${art('coin')}${n}</span>`;
const key='tide.save.v3', levels=['Лёгкий','Обычный','Сложный'];
let s,sound=true,ctx=null,thinking=null,modalMode='',hint=null,finishedTimer=null,flavor='',messageTimer=null;
try{
  sound=localStorage.getItem('tide.audio')!=='off';
  s=JSON.parse(localStorage.getItem(key));
  if(s?.version!==3||s.map.length!==37||s.crew.length!==4||!Array.isArray(s.log)
    ||!s.map.every(t=>Object.hasOwn(G.label,t.kind)&&Number.isInteger(t.gold))
    ||!s.crew.every(p=>Number.isInteger(p.bag)&&G.cells[p.at])
    ||!s.score.every(Number.isInteger)||!Number.isInteger(s.round)
    ||!s.log.every(e=>Number.isInteger(e.round)&&[0,1].includes(e.side)&&G.cells[e.from]&&G.cells[e.to]&&e.notes.every(n=>typeof n==='string'&&!/[<>&]/.test(n))))s=null;
}catch{s=null}
if(!s)s=G.start();
function save(){try{localStorage.setItem(key,JSON.stringify(s));localStorage.setItem('tide.audio',sound?'on':'off')}catch{}}
function prepareSound(){
  if(!sound)return;
  try{ctx??=new (window.AudioContext||window.webkitAudioContext)();if(ctx.state==='suspended')ctx.resume()}catch{}
}
document.addEventListener('pointerdown',prepareSound,{passive:true});
document.addEventListener('keydown',prepareSound);
function play(notes){
  if(!sound||!ctx)return;
  notes.forEach((f,i)=>{
    const at=ctx.currentTime+i*.09,o=ctx.createOscillator(),v=ctx.createGain();
    o.type='sine';o.frequency.setValueAtTime(f,at);o.frequency.exponentialRampToValueAtTime(f*.97,at+.15);
    v.gain.setValueAtTime(.0001,at);v.gain.exponentialRampToValueAtTime(.067,at+.008);v.gain.exponentialRampToValueAtTime(.0001,at+.27);
    o.connect(v);v.connect(ctx.destination);o.start(at);o.stop(at+.29);
  });
}
function soundState(){
  $('soundBtn').innerHTML=use(sound?'sound':'mute');
  $('soundBtn').title=sound?'Выключить звук':'Включить звук';
  $('soundBtn').setAttribute('aria-label',$('soundBtn').title);
}
$('soundBtn').onclick=()=>{sound=!sound;prepareSound();soundState();save();if(sound)play([494,659])};
const path='M46 3 Q50 .7 54 3 L94.8 26.6 Q98.4 28.7 98.4 33 L98.4 82.4 Q98.4 86.7 94.8 88.8 L54 112.4 Q50 114.7 46 112.4 L5.2 88.8 Q1.6 86.7 1.6 82.4 L1.6 33 Q1.6 28.7 5.2 26.6 Z';
const grad=(id,c)=>`<linearGradient id="${id}" x2=".28" y2="1">${c.map((v,i)=>`<stop offset="${i/(c.length-1)}" stop-color="${v}"/>`).join('')}</linearGradient>`;
document.querySelector('.defs defs').insertAdjacentHTML('beforeend',`
<path id="tile" d="${path}"/>
${grad('sand',['#fff5b1','#f5cd7a','#df944e'])}
${grad('grass',['#cff17e','#9fcd51','#669842'])}
${grad('shale',['#e8e7ae','#b8ba89','#8d905b'])}
${grad('fog',['#28617b','#173e5a','#102e48'])}
${grad('magic',['#ababc9','#887990','#54506f'])}
${grad('base',['#7f582c','#5a381e','#b77736'])}
${grad('bottom',['#142532','#0d2032','#0c1a28'])}
${grad('metal',['#fff4be','#e79e33','#fff7a2','#bd661d'])}
<pattern id="dots" width="38" height="42" patternUnits="userSpaceOnUse" patternTransform="rotate(32)">
 <path d="M5 10l2-.5m3 13 3-1m16 2h3M24 7h1M13 18h1m8 16h1M7 39h2" stroke="#573310" stroke-width="1.8" opacity=".19"/>
 <path d="M4 8h2m5 13h2m16 1h2M23 5h1M10 15h1m9 17h1M7 37h2" stroke="white" opacity=".38" stroke-width="1.9"/>
</pattern>
<pattern id="lines" width="58" height="23" patternUnits="userSpaceOnUse" patternTransform="rotate(-25)">
 <path d="M-1 7q14-7 29 0t31 0M-1 14q14-7 29 0t31 0M-1 21q14-7 29 0t31 0" fill="none" stroke="#bce9d5" opacity=".064" stroke-width="1.1"/>
</pattern>
${['#00a4f3','#ff3a27'].map((c,i)=>`
<radialGradient id="top${i}" cx=".28" cy=".21" r=".8">
 <stop stop-color="${i?'#ffbf74':'#b0ffff'}"/><stop offset=".35" stop-color="${c}"/><stop offset=".8" stop-color="${i?'#c41815':'#0050af'}"/><stop offset="1" stop-color="${i?'#77121b':'#052355'}"/>
</radialGradient>
<linearGradient id="pawn${i}">
 <stop stop-color="${i?'#a00d0b':'#073a95'}"/><stop offset=".24" stop-color="${i?'#ff9b59':'#5ee7ff'}"/>
 <stop offset=".45" stop-color="${c}"/><stop offset=".82" stop-color="${i?'#a4090b':'#0045ab'}"/><stop offset="1" stop-color="${i?'#690915':'#071e48'}"/>
</linearGradient>`).join('')}`);
function pawn(i){
 return `<svg viewBox="0 0 64 84" stroke="#3b2318" stroke-width="2">
 <path fill="url(#pawn${i})" d="M3 66h58v6c0 12-58 12-58 0Z"/>
 <ellipse cx="32" cy="66" rx="29" ry="11" fill="url(#metal)"/>
 <path d="M23 31C24 51 9 54 9 64C9 73 55 73 55 64C55 54 40 51 41 31Z" fill="url(#pawn${i})"/>
 <rect x="18" y="33" width="28" height="7" rx="3.5" fill="url(#metal)" stroke-width="1.4"/>
 <circle cx="32" cy="20" r="18" fill="url(#top${i})"/>
 <ellipse cx="25" cy="11" rx="5.6" ry="3" fill="white" opacity=".5" stroke="none" transform="rotate(-34 25 11)"/>
 </svg>`;
}
const xy=(i,offset=0)=>`--x:${50+(G.cells[i].x+offset)*100/7}%;--y:${50+G.cells[i].r*75/5.5}%`;
const hexes=G.cells.map((c,i)=>{
  const el=document.createElement('div');el.style.cssText=xy(i);
  el.innerHTML='<div class="face"></div><button class="clicker"></button>';
  el.lastChild.onclick=()=>clickCell(i);
  $('board').append(el);return el;
});
const chips=s.crew.map((a,p)=>{
  const chip=document.createElement('div');
  chip.setAttribute('aria-hidden','true');chip.innerHTML=pawn(p>>1)+'<div></div>';
  $('chips').append(chip);return chip;
});
function tile(i,kind,t,occupied){
  const closed=kind==='fog';
  const base=({palm:'grass',cliff:'shale',light:'grass',gate:'magic',fog:'fog'})[kind]||'sand';
  const prop=!['sand','dock','fog'].includes(kind)?art(kind,'prop '+kind+(occupied?' small':'')):'';
  return `<svg viewBox="0 0 100 115.47" class="shape" stroke="none" stroke-width="0">
  <use href="#tile" transform="translate(0 5)" fill="url(#${closed?'bottom':'base'})" stroke="${closed?'#091b2b':'#372a1d'}" stroke-width="2"/>
  <use href="#tile" class="rim" fill="url(#${base})"/>
  <use href="#tile" fill="url(#${closed?'lines':'dots'})"/>
  <use href="#tile" class="light"/>
  <use href="#tile" transform="translate(1.7 1.96) scale(.966)" fill="none" stroke="${closed?'#639598':'#fff4bd'}" stroke-width="1.65" opacity=".72"/>
  ${closed?`<use href="#tile" transform="translate(5 5.77) scale(.9)" fill="none" stroke="#8cbab2" stroke-width=".8" opacity=".47"/><path fill="#92bbad" opacity=".68" d="M50 10l3 4-3 4-3-4zM50 97l3 4-3 4-3-4z"/>`:''}
  <use href="#tile" transform="translate(1 1.15) scale(.98)" class="keyline"/>
  </svg>${closed?'<span class="question">?</span>':prop}
  ${kind==='dock'?use('anchor',i===G.docks[0]?'anchor':'anchor red'):''}
  ${t.open&&t.gold?badge(t.gold):''}`;
}
function cellName(i){
  const t=s.map[i],crew=s.crew.flatMap((m,p)=>m.at===i?[(m.side?'Красный':'Синий')+' пират '+(p%2+1)+(m.bag?', '+G.count(m.bag):'')]:[]);
  let name=t.open?(t.kind==='dock'?(i===G.docks[0]?'Синий причал':'Красный причал'):G.label[t.kind])+(t.gold?', '+G.count(t.gold):''):'Туман';
  return [G.cells[i].name,...crew,name].join(' · ');
}
function paint(e=null){
  const active=!s.turn&&s.winner===null;
  const allowed=active?G.moves(s,s.sel):[];
  $('score0').textContent=s.score[0];$('score1').textContent=s.score[1];
  $('round').textContent='Ход '+s.round;
  $('hintBtn').disabled=!active;
  $('home').disabled=!active;
  $('hintBtn').querySelector('span').textContent=s.winner===null?'Подсказка':'Итоги';
  if(s.winner!==null)$('hintBtn').disabled=false;
  hexes.forEach((el,i)=>{
    const t=s.map[i],kind=t.open?t.kind:'fog',crew=s.crew.filter(m=>m.at===i),mine=crew.some(m=>!m.side);
    const can=allowed.includes(i),chosen=active&&i===s.crew[s.sel].at;
    const clickable=can||mine&&active;
    const next=kind+':'+(t.open?t.gold:0)+':'+crew.length;
    if(el.dataset.state!==next){
      el.firstChild.innerHTML=tile(i,kind,t,crew.length>0);
      el.dataset.state=next;
    }
    el.className=['hex',can?'can':'',chosen?'chosen':'',active&&mine?'mine':'',crew.length?'occupied':'',
        e?.reveal.includes(i)?'reveal':'',hint?.to===i?'suggest':''].join(' ');
    const btn=el.lastChild;
    const name=cellName(i)+(chosen?' · Выбран':can?' · Сделать ход':active&&mine?' · Выбрать пирата':'');
    btn.title=name;btn.setAttribute('aria-label',name);btn.tabIndex=clickable?0:-1;
    btn.setAttribute('aria-disabled',String(!clickable));
  });
  chips.forEach((el,p)=>{
    const a=s.crew[p],stacked=s.crew.some((b,k)=>k!==p&&a.at===b.at);
    el.style.cssText=xy(a.at,stacked?(p%2?.185:-.185):0);
    el.className=['chip',a.side?'red':'',active&&p===s.sel?'active':'',stacked?'stack':'',e&&(e.p===p||e.bump===p)?'walk':''].join(' ');
    el.lastChild.innerHTML=a.bag?badge(a.bag):'';
  });
  guide();
}
function guide(){
  const m=s.crew[s.sel],t=s.map[m.at];
  let title=s.extra?'Ещё один ход':'Ваш ход',desc='Выберите подсвеченную клетку';
  if(m.bag)desc=G.count(m.bag)+' у пирата. Идите к синему якорю.';
  else if(t.kind==='gate')desc='Можно перейти на второй портал';
  else if(s.log.length&&s.round<4)desc='Найдите сундук и вернитесь к якорю';
  if(hint)desc='Подсказка · '+G.cells[hint.to].name+'. '+hint.why;
  if(s.turn){title='Ход компьютера';desc='Соперник выбирает маршрут'}
  if(s.winner!==null){title=['Вы победили!','Победил компьютер','Ничья'][s.winner];desc='Игра завершена за '+s.round+' '+(s.round%10===1&&s.round!==11?'раунд':s.round%10>=2&&s.round%10<=4&&Math.floor(s.round/10)!==1?'раунда':'раундов')}
  $('state').textContent=title;$('guide').textContent=flavor||desc;
  document.querySelector('.notice').classList.toggle('thinking',!!s.turn&&s.winner===null);
}
function tell(msg,ms=2200){
  clearTimeout(messageTimer);flavor=msg;guide();
  if(msg)messageTimer=setTimeout(()=>{flavor='';guide()},ms);
}
function select(p){
  if(s.turn||s.winner!==null)return;
  s.sel=p;hint=null;play([382]);tell('');save();paint();
}
function clickCell(i){
  if(s.winner!==null)return show('end');
  if(s.turn)return;
  const at=s.crew.findIndex((a,p)=>!a.side&&a.at===i&&p!==s.sel);
  if(G.moves(s,s.sel).includes(i))return go(s.sel,i);
  if(at>=0)return select(at);
  if(s.crew[s.sel].at===i)return tell('Пират выбран. Нажмите на соседнюю клетку.');
  if(i===G.docks[1])return tell('Это причал соперника');
  if(s.crew.some(m=>m.side&&m.at===i)&&s.crew[s.sel].bag)return tell('Для перехвата нужны свободные руки');
  tell('Сюда далеко. Выберите соседнюю клетку.');
}
function effect(i,msg){
  const el=document.createElement('div');el.style.cssText=xy(i);el.className='effect';
  const inner=document.createElement('span');inner.textContent=msg;el.append(inner);$('effects').append(el);setTimeout(()=>el.remove(),1600);
}
function go(p,i){
  const e=G.move(s,p,i);if(!e)return;
  hint=null;tell('');save();paint(e);
  if(e.deposit){play([523,659,784,1047]);effect(i,'+'+e.deposit+' на борт')}
  else if(e.taken){play([784,988,1318]);effect(i,'+'+e.taken+' к добыче')}
  else if(e.bump>=0){play([294,185]);effect(i,'Перехват!')}
  else if(e.bonus){play([440,660]);effect(i,'Ещё ход!')}
  else if(e.reveal.length>1){play([493,659,880]);effect(i,'Маяк!')}
  else if(G.dist(e.from,e.to)>1){play([370,554,740]);effect(i,'Портал!')}
  else play([e.side?198:256]);
  if(e.bump>=0)effect(G.docks[1-e.side],'На причал');
  if(s.winner!==null){
    finishedTimer=setTimeout(()=>{if(!$('modal').open)show('end');play(s.winner===0?[523,659,784,1046,1318]:[392,349,294])},900);
  }else if(s.turn)schedule();
  else if(e.deposit)tell('Соперник доставил '+e.deposit+' '+(e.deposit===1?'монету':'монеты')+' на корабль');
  else if(e.bump>=0)tell('Соперник отправил вашего пирата на причал');
  else if(e.taken)tell('Соперник забрал '+e.taken+' '+(e.taken===1?'монету':'монеты'));
  else if(e.bonus)tell('Нашлась провизия. Ходите снова!');
}
function schedule(){
  clearTimeout(thinking);
  if(!s.turn||s.winner!==null||$('modal').open||document.hidden)return;
  thinking=setTimeout(()=>{
    if(!s.turn||s.winner!==null||$('modal').open||document.hidden)return;
    const action=G.choose(s);go(action.p,action.to);
  },990);
}
document.addEventListener('visibilitychange',schedule);
$('home').onclick=()=>{
  const home=G.docks[0];
  const p=[s.sel,1-s.sel].find(p=>G.moves(s,p).includes(home)&&s.crew[p].bag);
  if(p!==undefined)go(p,home);
  else tell('Чтобы сдать золото, встаньте на синий якорь.');
};
$('hintBtn').onclick=()=>{
  if(s.winner!==null)return show('end');
  if(s.turn)return;
  const h=G.choose({...s,level:2},()=>.5);
  const a=s.crew[h.p],t=s.map[h.to];
  h.why=h.to===G.docks[0]?'Сдайте золото.':s.crew.some(m=>m.side&&m.at===h.to)?'Перехватите пирата.':t.open&&t.gold?'Заберите золото.':t.open&&t.kind==='box'?'Возьмите провизию.':a.bag?'Ближе к причалу.':!t.open?'Разведайте клетку.':'Путь к сокровищам.';
  hint=h;s.sel=h.p;tell('');play([659]);paint();
};
document.addEventListener('keydown',e=>{
  if($('modal').open||e.altKey||e.ctrlKey||e.metaKey)return;
  if(e.key==='1'||e.key==='2')select(+e.key-1);
});
function show(mode){
  clearTimeout(thinking);clearTimeout(finishedTimer);
  modalMode=mode;
  let title='',content='';
  if(mode==='rules'){
    title='Как играть';content=$('rulesText').innerHTML;
  }else if(mode==='history'){
    title='Журнал ходов';
    content='<p class="note">Сложность · '+levels[s.level]+'</p>';
    content+=s.log.length?s.log.slice().reverse().map(e=>
      `<div class="entry">${art('cap'+e.side)}<div><small>Ход ${e.round} · ${e.side?'Компьютер':'Вы'} · ${G.cells[e.from].name} → ${G.cells[e.to].name}</small>${e.notes.join('. ')}</div></div>`
    ).join(''):'<p>Здесь появятся маршруты обеих команд и найденные сокровища.</p>';
    content+='<button class="btn wide" data-close>К игре</button>';
  }else if(mode==='new'){
    title='Новая игра';
    content='<p>Выберите сложность соперника</p><div class="difficulties">'+levels.map((level,i)=>`<label class="option"><input type="radio" name="level" value="${i}" ${i===s.level?'checked':''}><div><b>${level}</b><span>${['Чаще рискует и ошибается','Ищет золото и перехватывает добычу','Осторожнее выбирает путь к причалу'][i]}</span></div></label>`).join('')+'</div>';
    if(s.log.length&&s.winner===null)content+='<p class="note">После старта текущая партия будет заменена новой.</p>';
    content+='<button class="btn warm wide" id="startBtn">Начать игру</button>';
  }else{
    title=['Вы победили!','Победил компьютер','Ничья'][s.winner];
    content=`<div class="result">${art('cap0')}${s.score[0]} : ${s.score[1]}${art('cap1')}</div>`;
    content+='<p>'+(s.score.some(n=>n>=5)?(s.winner?'Соперник первым доставил пять монет на корабль.':'Вы первыми доставили пять монет на корабль!'):'Позади 40 раундов. '+(s.score[0]===s.score[1]?'Золото у пиратов · '+G.cargo(s,0)+' против '+G.cargo(s,1)+'.':'Считаем золото на кораблях.'))+'</p>';
    content+='<button class="btn warm wide" id="again">Сыграть ещё</button><button class="btn wide" data-close>Посмотреть поле</button>';
  }
  $('modalHeading').textContent=title;$('content').innerHTML=content;
  if(!$('modal').open)$('modal').showModal();
  $('modal').scrollTop=0;
  if($('startBtn'))$('startBtn').onclick=()=>{
    s=G.start(+document.querySelector('input[name=level]:checked').value);
    $('effects').replaceChildren();hint=null;tell('');save();paint();play([392,523,659]);$('modal').close();
  };
  if($('again'))$('again').onclick=()=>show('new');
}
$('modal').addEventListener('close',()=>{modalMode='';schedule()});
$('modal').onclick=e=>{if(e.target===$('modal')||e.target.closest('[data-close]'))$('modal').close()};
$('closeBtn').onclick=()=>$('modal').close();
$('newBtn').onclick=()=>show('new');
$('rulesBtn').onclick=()=>show('rules');
$('historyBtn').onclick=()=>show('history');
soundState();paint();save();schedule();
