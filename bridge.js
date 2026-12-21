'use strict';
const G=window.Fleet, $=id=>document.getElementById(id);
const art=(name,cls='')=>`<img class="${cls}" src="art/${name}.webp" alt="">`;
const use=(name,cls='')=>`<svg class="${cls}" aria-hidden="true"><use href="#${name}"/></svg>`;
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
const portrait=p=>'<i aria-hidden="true" class="avatar hero'+(p%6)+(p>5?' rival':'')+'"></i>';
const name=p=>G.names[p%6];
const vessel=b=>'«'+G.hulls[b]+'»';
const landOrShip=(i,side=0)=>i<0?vessel(G.hull(side,i)):G.cells[i].name;
const vertical=matchMedia('(max-aspect-ratio: 1/1)');
const directions=d=>vertical.matches?(d>0?'вправо':'влево'):(d>0?'вниз':'вверх');
const key='tide.fleet.v5', levels=['Лёгкий','Обычный','Сложный'];
let s,sound=true,ctx=null,thinking,undo=null,hint=null,carry=false,effectTimer,messageTimer;
const modal=$('modal'), place=i=>landOrShip(i);
const valid=v=>v?.version===5&&[0,1].includes(v.turn)&&[0,1,2].includes(v.level)&&G.pirates(0).includes(v.sel)
  &&v.map.length===G.cells.length&&v.map.every(t=>Object.hasOwn(G.kinds,t.kind)&&Number.isInteger(t.gold)&&t.gold>=0
    &&(t.kind!=='wind'||Number.isInteger(t.exit)&&G.cells[t.exit]))
  &&v.tally.length===4&&v.tally.every(Number.isInteger)&&v.ship.length===4&&v.ship.every((y,b)=>Number.isInteger(y)&&y>=(b%2?5:0)&&y<=(b%2?8:3))
  &&v.score.length===2&&v.score.every(Number.isInteger)&&Number.isInteger(v.round)
  &&v.crew.length===12&&v.crew.every(p=>Number.isInteger(p.at)&&([-1,-2].includes(p.at)||v.map[p.at].open))
  &&Array.isArray(v.log)&&v.log.every(e=>[0,1].includes(e.side)&&Number.isInteger(e.round)&&Array.isArray(e.hit)&&Array.isArray(e.saved)
    &&Array.isArray(e.reveal)&&['walk','free','sail'].includes(e.kind)&&Number.isInteger(e.from)&&Number.isInteger(e.to)
    &&(e.kind==='sail'||Number.isInteger(e.p)&&([-1,-2].includes(e.from)||G.cells[e.from])&&([-1,-2].includes(e.to)||G.cells[e.to])));
try{
  sound=localStorage.getItem('tide.audio')!=='off';
  const data=JSON.parse(localStorage.getItem(key));
  if(valid(data?.game))s=data.game;
  if(s&&valid(data?.previous))undo=data.previous;
}catch{}
s??=G.start();
function save(){
  try{
    localStorage.setItem(key,JSON.stringify({game:s,previous:undo}));
    localStorage.setItem('tide.audio',sound?'on':'off');
  }catch{}
}
soundState();
$('soundBtn').onclick=()=>{sound=!sound;prepareSound();soundState();save();if(sound)play([494,659])};
const descriptions={
  snare:'Вернёт на исходную клетку',wave:'Смоет на корабль',eddy:'Унесёт к маяку или на корабль',sand:'Обычная клетка',palm:'Обычная клетка',tower:'Открывает соседние клетки и ведёт к вратам',
  gate:'Переход к маяку или другим вратам',net:'Для освобождения нужен ход или помощь товарища',
  fort:'Здесь нельзя атаковать',wind:'Можно прыгнуть на две клетки по стрелке',
  chest:'Отнесите золото на корабль',cliff:'Открывает соседние клетки',box:'Даёт дополнительный ход'
};
const picked=()=>s.crew[s.sel],getGold=()=>s.map[picked().at]?.gold||0;
const available=()=>s.turn===0&&s.winner===null;
const shipCrew=b=>G.pirates(Math.floor(b/2)).filter(p=>s.crew[p].at===-1-b%2);
const mineAt=i=>G.pirates(0).filter(p=>s.crew[p].at===i);
const availableMoves=()=>G.options(s,s.sel).filter(a=>a.kind==='walk'&&a.coin===carry);
function autoCarry(){carry=!!getGold()&&!picked().net&&G.options(s,s.sel).some(a=>a.coin)}
autoCarry();
const coin=n=>`<span class="coins">${art('coin')}${n}</span>`;
const tiles=G.cells.map(({x,y},i)=>{
  const el=document.createElement('button');
  el.style.setProperty('--x',x+1);el.style.setProperty('--y',y+1);el.style.setProperty('--inverted',13-x);
  el.style.setProperty('--tilt',((i*37)%7-3)*.32+'deg');
  el.onclick=e=>tap(i,!!e.target.closest('.pieces'));
  $('board').append(el);
  return el;
});
const imageFor=(t,i)=>{
  if(t.kind==='sand'||t.kind==='chest'&&!t.gold)return '';
  if(t.kind==='fort'||G.traps.includes(t.kind))return use(t.kind,'stamp');
  if(t.kind==='wind'){
    const a=G.cells[i],b=G.cells[t.exit];
    return `<span class="gust" style="transform:rotate(${Math.atan2(b.y-a.y,b.x-a.x)-(vertical.matches?Math.PI/2:0)}rad)">${use('wind','stamp')}</span>`;
  }
  return art(t.kind==='tower'?'light':t.kind,'scene');
};
function showTile(i,list,e){
  const t=s.map[i],el=tiles[i];
  const own=mineAt(i),others=G.pirates(1).filter(p=>s.crew[p].at===i);
  const crew=own.concat(others),here=own.includes(s.sel),can=list.some(a=>a.to===i);
  const top=here?s.sel:crew[0];
  const kind=t.open?t.kind:'back',last=e?.kind==='walk'&&e.to===i;
  const help=t.open?(kind==='chest'&&!t.gold?'Пустой сундук':G.kinds[kind])+(t.gold?' · Монет на клетке '+t.gold:'')+'. '+(kind==='chest'&&!t.gold?descriptions.sand:descriptions[kind]):'Закрытая клетка';
  const label=place(i)+'. '+help+(own.length?' · Ваш пират '+own.map(name).join(', '):'')+(others.length?' · Соперник '+others.map(name).join(', '):'');
  el.title=label;
  el.setAttribute('aria-label',label+(can?' · Можно ходить':''));
  el.tabIndex=can||own.length?0:-1;
  el.className=['tile',kind,can?'can':'',can&&others.length?'attack':'',here?'chosen':'',own.length?'mine':'',
    hint?.kind==='walk'&&hint.to===i?'hinted':'',e?.reveal.includes(i)?'opened':'',last&&e.side?'last':'',
    t.open&&t.gold?'hasCoin':''].join(' ');
  const trap=crew.some(p=>s.crew[p].net);
  let html='<span class="face">'+(t.open?imageFor(t,i):'<span class="rose"></span>')+'</span>';
  if(crew.length){
    html+=`<span class="pieces${last?' hop':''}">${portrait(top)}${crew.length>1?'<b>×'+crew.length+'</b>':''}${trap?use('net','caught'):''}</span>`;
  }
  if(t.open&&t.gold)html+=coin(t.gold);
  if(can)html+='<span class="aim"></span>';
  if(el.cached!==html){el.innerHTML=html;el.cached=html}
}
function makeShips(){
  for(let b=0;b<4;b++){
    const side=Math.floor(b/2),el=document.createElement('div');
    el.className='harbor h'+b+(side?' enemy':' ally');
    el.id='harbor'+b;
    const tag=side?'div':'button';
    const arrow=d=>'<button class="helm btn round" data-move="'+d+'">'+use('arrow')+'</button>';
    el.innerHTML='<'+tag+' id="ship'+b+'" class="ship">'+art('ship'+side,'boatArt')+'<span class="deck"></span></'+tag+'>'+
      '<div class="rail">'+(side?'':arrow(-1))+'<i class="pier"></i>'+(side?'':arrow(1))+'</div>';
    $('water').append(el);
    if(!side)$('ship'+b).onclick=()=>tapShip(b);
    el.querySelectorAll('.helm').forEach(btn=>btn.onclick=()=>{
      if(!available())return;
      move(G.sails(s).find(a=>a.b===b&&a.to===s.ship[b]+Number(btn.dataset.move)));
    });
  }
}
makeShips();
function tapShip(b){
  if(!available())return;
  const a=availableMoves().find(m=>m.to===-1-b);
  if(a)return move(a);
  const crew=shipCrew(b);
  if(crew.length)return select(crew[(crew.indexOf(s.sel)+1)%crew.length]);
  message('Корабль пуст','Верните пирата на борт, чтобы плыть');
}
function displayShips(list){
  const legal=available()?G.sails(s):[];
  for(let b=0;b<4;b++){
    const side=Math.floor(b/2),crew=shipCrew(b),y=s.ship[b],ship=$('ship'+b),el=$('harbor'+b);
    const can=!side&&list.some(a=>a.to===-1-b),chosen=!side&&picked().at===-1-b;
    el.style.setProperty('--row',y+.5);el.classList.toggle('end-high',y===0);el.classList.toggle('end-low',y===8);
    el.classList.toggle('can',can);el.classList.toggle('selected',chosen);
    el.classList.toggle('hinted',!side&&hint?.kind==='walk'&&hint.to===-1-b);
    ship.querySelector('.deck').innerHTML='<b>'+G.hulls[b]+'</b><span>'+use('team')+crew.length+'</span>';
    ship.title=vessel(b)+' · На борту '+crew.length+' · Монет '+s.tally[b]+(crew.length?' · '+crew.map(name).join(', '):'');
    ship.setAttribute('aria-label',ship.title+(can?carry?' · Сдать монету':' · Вернуться':!side&&crew.length?' · Выбрать пирата':''));
    el.querySelectorAll('.helm').forEach(btn=>{
      const d=Number(btn.dataset.move),to=y+d;
      btn.disabled=!legal.some(a=>a.b===b&&a.to===to);
      btn.title='Переместить '+vessel(b)+' '+directions(d);
      btn.setAttribute('aria-label',btn.title);
      btn.classList.toggle('hinted',hint?.kind==='sail'&&hint.b===b&&hint.to===to);
    });
  }
  for(const side of [0,1]){
    $('score'+side).textContent=s.score[side];
    $('team'+side).classList.toggle('current',s.turn===side);
  }
}
function displayCrew(){
  for(const p of G.pirates(0)){
    const c=s.crew[p],btn=$('crew').children[p]||document.createElement('button');
    btn.title=name(p)+' · '+G.roles[p]+' · '+place(c.at)+(c.net?' · В сетях':'')+'. '+G.skills[p];
    btn.setAttribute('aria-label',btn.title);btn.setAttribute('aria-pressed',s.sel===p);
    btn.disabled=!available();
    btn.innerHTML=portrait(p)+'<span>'+name(p)+'</span>'+(c.net?use('net','small'):s.map[c.at]?.gold?art('coin','small'):'');
    btn.onclick=()=>select(p);
    if(!btn.parentElement)$('crew').append(btn);
  }
  const offer=available()&&getGold()&&!picked().net;
  $('cargo').hidden=!offer;$('rescue').hidden=!available()||!picked().net;
  if(offer){
    $('cargo').innerHTML=art('coin')+(carry?'Оставить монету':'Взять монету');
    $('cargo').disabled=!carry&&!G.options(s,s.sel).some(a=>a.coin);
  }
  $('rescue').classList.toggle('hinted',hint?.kind==='free');
}
function notice(title,text){
  $('state').textContent=title;
  $('guide').textContent=text;
}
function status(){
  clearTimeout(messageTimer);
  const c=picked(),t=s.map[c.at];
  if(s.winner!==null)return notice(s.winner?'Компьютер победил':'Вы победили!', 'Итоговый счёт '+s.score.join(' : '));
  if(s.turn)return notice('Ход компьютера',s.bonus?'У соперника ещё один ход':'Красные выбирают ход…');
  const title=hint?'Подсказка':s.bonus?'Ещё ход':c.net?'В сетях':carry?'Несёте монету':'Ваш ход';
  const actions=availableMoves(),canReturn=actions.find(a=>a.to<0);
  let text='Выберите клетку с синей точкой';
  if(hint){
    text=hint.kind==='sail'?'Передвиньте '+vessel(hint.b)+' '+directions(hint.to-s.ship[hint.b]):
      hint.kind==='free'?'Освободите пирата из сетей':
      hint.to<0?'Нажмите на корабль '+place(hint.to):(hint.coin?'Отнесите монету на ':'Перейдите на ')+place(hint.to);
  }else if(c.net)text='Снимите сети или приведите товарища';
  else if(c.at<0)text=actions.length?'Нажмите на клетку с синей точкой':'Берег занят. Передвиньте корабль';
  else if(carry)text=canReturn?'Сдайте золото на корабль '+place(canReturn.to):'Идите к любому своему кораблю';
  else if(getGold())text='Идите без монеты или возьмите её';
  else if(t.kind==='gate'||t.kind==='tower')text='Врата и маяк связаны переходами';
  else if(t.kind==='wind')text=descriptions.wind;
  else if(t.kind==='fort')text='Здесь вас не атакуют';
  else if(t.kind==='cliff'&&s.sel===5)text='Тая может перейти к маяку';
  notice(title+(hint?.kind==='sail'?'':' · '+name(s.sel)),text);
}
function display(e=null){
  const list=availableMoves();
  for(let i=0;i<tiles.length;i++)showTile(i,list,e);
  displayShips(list);displayCrew();
  $('undoBtn').disabled=!undo;$('hintBtn').disabled=!available();
  $('round').textContent='Ход '+s.round;
  $('round').title='Четыре паруса · '+levels[s.level]+' уровень';
  document.querySelector('.notice').classList.toggle('enemy',s.turn===1);
  status();save();
}
function message(title,text){
  clearTimeout(messageTimer);notice(title,text);messageTimer=setTimeout(status,3300);
}
function select(p){
  if(!available())return;
  hint=null;s.sel=p;autoCarry();display();play([330]);
}
function tap(i,token){
  if(!available())return;
  const here=mineAt(i),t=s.map[i],p=picked();
  if(here.length&&(token||p.at===i||!availableMoves().some(a=>a.to===i))){
    if(p.at===i&&here.length===1&&p.net)return status();
    if(p.at===i&&here.length===1)return message(name(s.sel)+' · '+place(i),t.kind==='chest'&&!t.gold?'В сундуке больше нет монет':descriptions[t.kind]);
    return select(here[(here.indexOf(s.sel)+1)%here.length]);
  }
  const a=availableMoves().find(m=>m.to===i);
  if(a)return move(a);
  if(carry&&G.options(s,s.sel).some(m=>m.to===i))return message('Сначала оставьте монету',t.open?'Для этого шага нужны свободные руки':'В туман можно идти с пустыми руками');
  if(p.net)return status();
  if(G.traps.includes(t.kind)&&t.open)return message(G.kinds[t.kind],descriptions[t.kind]);
  if(!t.open)return message('Клетка '+place(i)+' закрыта','Подойдите ближе, чтобы открыть её');
  message(G.kinds[t.kind]+' · '+place(i),descriptions[t.kind]);
}
$('rescue').onclick=()=>move(G.options(s,s.sel).find(m=>m.kind==='free'));
$('cargo').onclick=()=>{hint=null;carry=!carry;display();play([620,820])};
$('hintBtn').onclick=()=>{
  if(!available())return;
  hint=G.choose(s,Math.random,2);
  if(hint.p!==undefined){s.sel=hint.p;carry=!!hint.coin}
  display();
};

function detail(e){
  if(e.kind==='sail')return vessel(e.b)+' у клетки '+place(G.front(s,e.b,e.to));
  if(e.kind==='free')return name(e.p)+' · Сети сняты';
  const lines=[name(e.p)+' · '+landOrShip(e.from,e.side)+' → '+landOrShip(e.to,e.side)];
  if(e.deposit)lines.push('Монета на борту');
  else if(e.coin)lines.push('Перенос монеты');
  if(e.trap)lines.push(G.kinds[e.trap]+(e.immune?' · Ловушка обезврежена':e.end!==e.to?' → '+landOrShip(e.end,e.side):''));
  else if(e.reveal.includes(e.to))lines.push(G.kinds[e.found]||'Открытие');
  if(e.bonus)lines.push('Дополнительный ход');
  if(e.hit.length)lines.push('Перехват');
  if(e.saved.length)lines.push('Спасение товарища');
  if(e.reveal.length>1)lines.push('Открыто клеток '+e.reveal.length);
  return lines.join(' · ');
}
function effect(e){
  const bubble=$('bubble');
  const label=e.deposit?'+1 на борт':e.hit.length?'Перехват!':e.bonus?'Ещё ход!':e.saved.length?'На свободе!':
    e.kind==='free'?'Сети сняты':e.kind==='sail'?'Поднять паруса!':e.trap?e.immune?'Ловушка снята!':({wave:'Волна! Обратно на борт',snare:'Капкан! Шаг назад',eddy:e.end<0?'Водоворот! На борт':'Водоворот! К маяку',net:'В сетях!'})[e.trap]:
    e.reveal.includes(e.to)&&e.found!=='sand'&&e.found!=='palm'?G.kinds[e.found]:null;
  clearTimeout(effectTimer);
  bubble.hidden=true;
  if(label){
    const target=e.kind==='sail'||e.to<0?$('ship'+(e.kind==='sail'?e.b:G.hull(e.side,e.to))):tiles[e.to];
    const rect=target.getBoundingClientRect(),area=document.querySelector('.sea').getBoundingClientRect();
    bubble.textContent=label;bubble.hidden=false;
    const min=bubble.offsetWidth/2+6;
    bubble.style.left=Math.max(min,Math.min(area.width-min,rect.left+rect.width/2-area.left))+'px';
    bubble.style.top=Math.max(0,rect.top-area.top-29)+'px';
    effectTimer=setTimeout(()=>bubble.hidden=true,1100);
  }
  play(e.deposit?[523,659,784,1046]:e.bonus?[493,740,988]:e.hit.length?[200,140]:e.coin?[785,988]:
    e.kind==='sail'?[192,257]:e.side?[220]:[310,392]);
}
function schedule(){
  clearTimeout(thinking);
  if(modal.open)return;
  if(s.winner!==null){
    thinking=setTimeout(result,600);
  }else if(s.turn===1){
    thinking=setTimeout(()=>{if(!modal.open&&s.turn===1)move(G.choose(s))},s.bonus?980:s.log.at(-1)?.trap?1300:610)
  }
}
function move(a){
  if(!a||s.winner!==null||modal.open)return;
  const previous=s.turn?null:JSON.parse(JSON.stringify(s));
  const e=G.play(s,a);
  if(!e)return;
  if(previous)undo=previous;
  hint=null;
  autoCarry();display(e);effect(e);schedule();
}
function reset(game){
  clearTimeout(thinking);clearTimeout(effectTimer);
  $('bubble').hidden=true;s=game;undo=null;hint=null;
  autoCarry();display();play([330,493]);schedule();
}
$('undoBtn').onclick=()=>{if(undo)reset(undo)};
function openDialog(title,html){
  clearTimeout(thinking);
  $('modalHeading').textContent=title;
  $('content').innerHTML=html;
  if(!modal.open)modal.showModal();
  modal.scrollTop=0;
}
$('closeBtn').onclick=()=>modal.close();
modal.addEventListener('click',e=>{if(e.target===modal||e.target.closest('[data-close]'))modal.close()});
modal.addEventListener('close',()=>{if(s.winner===null)schedule()});
$('teamBtn').onclick=()=>{
  const text=G.pirates(0).map(p=>'<div class="rule">'+portrait(p)+'<div><h3>'+name(p)+' · '+G.roles[p]+'</h3>'+G.skills[p]+'<p class="note">'+place(s.crew[p].at)+(s.crew[p].net?' · В сетях':'')+'</p></div></div>').join('');
  openDialog('Ваша команда','<p>Для выбора нажмите портрет внизу или клавишу от 1 до 6. У соперника те же герои в красных рамках.</p>'+text+'<button class="btn wide warm" data-close>К игре</button>');
};
vertical.addEventListener('change',()=>display());
$('rulesBtn').onclick=()=>openDialog('Как играть',$('rulesText').innerHTML);
$('logBtn').onclick=()=>{
  const text=s.log.slice().reverse().map(e=>`<div class="entry">${art('cap'+e.side)}<div><small>Ход ${e.round} · ${e.side?'Компьютер':'Вы'}</small>${detail(e)}</div></div>`).join('');
  openDialog('Журнал ходов','<p class="note">Четыре паруса · '+levels[s.level]+' уровень</p>'+(text||'<p>Здесь появятся ваши ходы и ответы соперника.</p>')+'<button class="btn wide" data-close>К игре</button>');
};
function newGame(){
  const descriptions=['Чаще рискует и оставляет золото без присмотра.','Ищет короткую дорогу к кораблю и перехватывает добычу.','Учитывает угрозы и старается не подставлять пиратов.'];
  openDialog('Новая игра',`<p><b>Четыре паруса</b> · 117 клеток, 4 корабля, по 6 героев и 37 монет. Побеждает тот, кто первым доставит 19 монет на свои корабли.</p>
    <div class="difficulties">${levels.map((name,i)=>`<label class="option"><input type="radio" name="level" value="${i}" ${i===s.level?'checked':''}><div>${name}<span>${descriptions[i]}</span></div></label>`).join('')}</div>
    ${s.log.length&&s.winner===null?'<p class="note">Если начать заново, текущая партия не сохранится.</p>':''}
    <button id="restart" class="btn warm wide">Начать партию</button>
    <a class="other" href="./expedition.html">Большая экспедиция · 69 клеток</a>
    <a class="other" href="./quick.html">Короткая партия · 37 клеток</a>
    <p class="note">У каждого режима своё сохранение.</p>`);
  $('restart').onclick=()=>{
    const level=Number(modal.querySelector('input:checked').value);
    modal.close();reset(G.start(level));
  };
}
$('newBtn').onclick=newGame;
function result(){
  openDialog(s.winner?'Компьютер победил':'Победа!',`<div class="result">${art('cap0')}${s.score.join(' : ')}${art('cap1')}</div>
    <p>${s.winner?'Соперник первым доставил 19 монет. Попробуйте перехватывать его пиратов на подходе к маяку.':'19 монет в трюме! Ваша команда первой собрала больше половины золота острова.'}</p>
    <button id="replay" class="btn warm wide">Сыграть ещё раз</button><button class="btn wide" data-close>Посмотреть поле</button>`);
  $('replay').onclick=newGame;
  if(!s.winner)play([523,659,784,1047,784,1047]);
}
document.addEventListener('keydown',e=>{
  if(e.repeat||e.ctrlKey||e.altKey||e.metaKey||modal.open||!available())return;
  if(['1','2','3','4','5','6'].includes(e.key))select(Number(e.key)-1);
  if(['м','m'].includes(e.key.toLowerCase())&&!$('cargo').hidden)$('cargo').click();
});
display();schedule();


