'use strict';
const G=window.Voyage, $=id=>document.getElementById(id);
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
const grad=(id,c)=>`<linearGradient id="${id}" x2=".28" y2="1">${c.map((v,i)=>`<stop offset="${i/(c.length-1)}" stop-color="${v}"/>`).join('')}</linearGradient>`;
document.querySelector('.defs defs').insertAdjacentHTML('beforeend',`
${grad('metal',['#fff4be','#e79e33','#fff7a2','#bd661d'])}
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

const key='tide.expedition.v4', levels=['Лёгкий','Обычный','Сложный'];
let s,sound=true,ctx=null,thinking,undo=null,hint=null,carry=false,effectTimer,messageTimer;
const modal=$('modal'), place=i=>i<0?'корабль':G.cells[i].name;
const valid=v=>v?.version===4&&[0,1].includes(v.turn)&&[0,1,2].includes(v.level)&&[0,1,2].includes(v.sel)
  &&v.map.length===G.cells.length&&v.map.every(t=>Object.hasOwn(G.kinds,t.kind)&&Number.isInteger(t.gold)&&t.gold>=0
    &&(t.kind!=='wind'||Number.isInteger(t.exit)&&G.cells[t.exit]))
  &&v.ship.length===2&&v.ship.every(y=>Number.isInteger(y)&&y>=2&&y<=6)
  &&v.score.length===2&&v.score.every(Number.isInteger)&&Number.isInteger(v.round)
  &&v.crew.length===6&&v.crew.every(p=>Number.isInteger(p.at)&&(p.at===-1||v.map[p.at].open))
  &&Array.isArray(v.log)&&v.log.every(e=>[0,1].includes(e.side)&&Number.isInteger(e.round)&&Array.isArray(e.hit)&&Array.isArray(e.saved)
    &&Array.isArray(e.reveal)&&['walk','free','sail'].includes(e.kind)&&Number.isInteger(e.from)&&Number.isInteger(e.to)
    &&(e.kind==='sail'||Number.isInteger(e.p)&&(e.from===-1||G.cells[e.from])&&(e.to===-1||G.cells[e.to])));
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
  sand:'Обычная клетка',palm:'Обычная клетка',tower:'Открывает соседние клетки и ведёт к вратам',
  gate:'Переход к маяку или другим вратам',net:'Для освобождения нужен ход или помощь товарища',
  fort:'Здесь нельзя атаковать',wind:'Можно прыгнуть на две клетки по стрелке',
  chest:'Отнесите золото на корабль',cliff:'Открывает соседние клетки',box:'Даёт дополнительный ход'
};
const picked=()=>s.crew[s.sel],getGold=()=>s.map[picked().at]?.gold||0;
const available=()=>s.turn===0&&s.winner===null;
const shipCrew=side=>G.pirates(side).filter(p=>s.crew[p].at===-1);
const mineAt=i=>G.pirates(0).filter(p=>s.crew[p].at===i);
const availableMoves=()=>G.options(s,s.sel).filter(a=>a.kind==='walk'&&a.coin===carry);
function autoCarry(){carry=!!getGold()&&!picked().net&&G.options(s,s.sel).some(a=>a.coin)}
autoCarry();
const coin=n=>`<span class="coins">${art('coin')}${n}</span>`;
const center=n=>(n+.5)*100/9+'%';
const tiles=G.cells.map(({x,y},i)=>{
  const el=document.createElement('button');
  el.style.gridColumn=x+1;el.style.gridRow=y+1;
  el.style.setProperty('--tilt',((i*37)%7-3)*.32+'deg');
  el.onclick=e=>tap(i,!!e.target.closest('.pieces'));
  $('board').append(el);
  return el;
});
const imageFor=(t,i)=>{
  if(t.kind==='sand'||t.kind==='chest'&&!t.gold)return '';
  if(t.kind==='fort'||t.kind==='net')return use(t.kind,'stamp');
  if(t.kind==='wind'){
    const a=G.cells[i],b=G.cells[t.exit];
    return `<span class="gust" style="transform:rotate(${Math.atan2(b.y-a.y,b.x-a.x)}rad)">${use('wind','stamp')}</span>`;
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
  const label=place(i)+'. '+help+(own.length?' · Ваш пират '+own.map(q=>q+1).join(', '):'')+(others.length?' · Соперник':'');
  el.title=label;
  el.setAttribute('aria-label',label+(can?' · Можно ходить':''));
  el.tabIndex=can||own.length?0:-1;
  el.className=['tile',kind,can?'can':'',can&&others.length?'attack':'',here?'chosen':'',own.length?'mine':'',
    hint?.kind==='walk'&&hint.to===i?'hinted':'',e?.reveal.includes(i)?'opened':'',last&&e.side?'last':'',
    t.open&&t.gold?'hasCoin':''].join(' ');
  const trap=crew.some(p=>s.crew[p].net);
  let html='<span class="face">'+(t.open?imageFor(t,i):'<span class="rose"></span>')+'</span>';
  if(crew.length){
    html+=`<span class="pieces${last?' hop':''}">${pawn(G.sideOf(top))}${crew.length>1?'<b>×'+crew.length+'</b>':''}${trap?use('net','caught'):''}</span>`;
  }
  if(t.open&&t.gold)html+=coin(t.gold);
  if(can)html+='<span class="aim"></span>';
  if(el.cached!==html){el.innerHTML=html;el.cached=html}
}
function displayShips(list){
  for(const side of [0,1]){
    const men=shipCrew(side),y=s.ship[side],boat=$('ship'+side),fleet=$('fleet'+side);
    const route=$(side?'route1':'route');
    [route,fleet].forEach(el=>el.style.setProperty('--row',y-4));
    fleet.classList.toggle('outer',y===2||y===6);
    fleet.classList.toggle('upper',y===2);
    fleet.classList.toggle('lower',y===6);
    const can=!side&&list.some(a=>a.to===-1);
    boat.querySelector('.deck').innerHTML=men.map(()=>pawn(side)).join('')||use('anchor');
    boat.classList.toggle('can',can);
    boat.classList.toggle('chosen',!side&&picked().at<0);
    boat.classList.toggle('hinted',!side&&hint?.kind==='walk'&&hint.to<0);
    const label=(side?'Корабль соперника':'Ваш корабль')+'. На борту '+men.length+
      (can?carry?'. Сдать монету':'. Вернуться':!side&&men.length?'. Выбрать пирата':'');
    boat.title=label;boat.setAttribute('aria-label',label);
    $('score'+side).textContent=s.score[side];
    $('team'+side).classList.toggle('current',s.turn===side);
  }
  for(const [d,dy] of [['up',-1],['down',1]]){
    const target=s.ship[0]+dy;
    const legal=available()&&G.sails(s).some(m=>m.to===target);
    $(d).disabled=!legal;$(d).classList.toggle('hinted',hint?.kind==='sail'&&hint.to===target);
    $(d).onclick=()=>move(G.sails(s).find(a=>a.to===target));
  }
}
function displayCrew(){
  $('crew').replaceChildren();
  for(const p of G.pirates(0)){
    const c=s.crew[p],btn=document.createElement('button');
    btn.title='Пират '+(p+1)+' · '+place(c.at)+(c.net?' · В сетях':'');
    btn.setAttribute('aria-label',btn.title);btn.setAttribute('aria-pressed',s.sel===p);
    btn.disabled=!available();btn.innerHTML=pawn(0)+'<span>'+(p+1)+'</span>'+
      (c.net?use('net','small'):s.map[c.at]?.gold?art('coin','small'):'');
    btn.onclick=()=>select(p);
    $('crew').append(btn);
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
  const title=hint?'Подсказка':s.bonus?'Ещё один ход':c.net?'Пират в сетях':carry?'Несёте монету':'Ваш ход';
  let text='Выберите подсвеченную клетку';
  if(hint){
    text=hint.kind==='sail'?'Передвиньте корабль '+(hint.to>s.ship[0]?'вниз':'вверх'):
      hint.kind==='free'?'Освободите пирата из сетей':
      hint.to<0?'Нажмите на корабль':(hint.coin?'Отнесите монету на ':'Перейдите на ')+place(hint.to);
  }else if(c.net)text='Распутайте сети или приведите товарища';
  else if(c.at===-1)text=availableMoves().length?'Высадитесь на клетку с синей точкой':'Берег занят. Передвиньте корабль';
  else if(carry)text=availableMoves().some(a=>a.to<0)?'Нажмите на корабль, чтобы сдать золото':'Идите по открытым клеткам к кораблю';
  else if(getGold())text='Идите без монеты или возьмите её с собой';
  else if(t.kind==='gate'||t.kind==='tower')text=G.targets(s,0,c.at).some(j=>j>=0&&['tower','gate'].includes(s.map[j].kind)&&s.map[j].open)?'Можно перейти к маяку или вратам':'Откройте врата, чтобы сократить путь';
  else if(t.kind==='wind')text=descriptions.wind;
  else if(t.kind==='fort')text='Вы в укрытии. Здесь вас не атакуют';
  notice(title,text);
}
function display(e=null){
  const list=availableMoves();
  for(let i=0;i<tiles.length;i++)showTile(i,list,e);
  displayShips(list);displayCrew();
  $('undoBtn').disabled=!undo;$('hintBtn').disabled=!available();
  $('round').textContent='Ход '+s.round;
  $('round').title='Большая экспедиция · '+levels[s.level]+' уровень';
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
    if(p.at===i&&here.length===1)return message(G.kinds[t.kind]+' · '+place(i),descriptions[t.kind]);
    return select(here[(here.indexOf(s.sel)+1)%here.length]);
  }
  const a=availableMoves().find(m=>m.to===i);
  if(a)return move(a);
  if(carry&&G.options(s,s.sel).some(m=>m.to===i))return message('Сначала оставьте монету',t.open?'С золотом атаковать нельзя':'В туман можно идти с пустыми руками');
  if(p.net)return status();
  if(!t.open)return message('Клетка '+place(i)+' закрыта','Подойдите ближе, чтобы открыть её');
  message(G.kinds[t.kind]+' · '+place(i),descriptions[t.kind]);
}
$('ship0').onclick=()=>{
  if(!available())return;
  const a=availableMoves().find(m=>m.to<0);
  if(a)return move(a);
  const q=shipCrew(0);
  if(q.length)return select(q[(q.indexOf(s.sel)+1)%q.length]);
  message('Корабль пуст','Верните пирата на борт, чтобы плыть');
};
$('rescue').onclick=()=>move(G.options(s,s.sel).find(m=>m.kind==='free'));
$('cargo').onclick=()=>{hint=null;carry=!carry;display();play([620,820])};
$('hintBtn').onclick=()=>{
  if(!available())return;
  hint=G.choose(s,Math.random,2);
  if(hint.p!==undefined){s.sel=hint.p;carry=!!hint.coin}
  display();
};

function detail(e){
  if(e.kind==='sail')return 'Корабль у клетки '+place(G.id(8*e.side,e.to));
  if(e.kind==='free')return 'Пират '+(e.p%3+1)+' распутал сети';
  const lines=['Пират '+(e.p%3+1)+'. '+place(e.from)+' → '+place(e.to)];
  if(e.deposit)lines.push('Монета на борту');
  else if(e.coin)lines.push('Перенёс монету');
  if(e.reveal.includes(e.to))lines.push(G.kinds[e.found]||'Открытие');
  if(e.bonus)lines.push('Дополнительный ход');
  if(e.hit.length)lines.push('Отправил соперника на корабль');
  if(e.saved.length)lines.push('Спас товарища');
  if(e.reveal.length>1)lines.push('Открыто клеток '+e.reveal.length);
  return lines.join(' · ');
}
function effect(e){
  const bubble=$('bubble');
  const label=e.deposit?'+1 на борт':e.hit.length?'Перехват!':e.bonus?'Ещё ход!':e.saved.length?'На свободе!':
    e.kind==='free'?'Сети сняты':e.kind==='sail'?'Поднять паруса!':e.trap?'Сети!':
    e.reveal.includes(e.to)&&e.found!=='sand'&&e.found!=='palm'?G.kinds[e.found]:null;
  clearTimeout(effectTimer);
  bubble.hidden=true;
  if(label){
    const target=e.kind==='sail'||e.to<0?$('ship'+e.side):tiles[e.to];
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
    thinking=setTimeout(()=>{if(!modal.open&&s.turn===1)move(G.choose(s))},s.bonus?1050:760)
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
$('rulesBtn').onclick=()=>openDialog('Как играть',$('rulesText').innerHTML);
$('logBtn').onclick=()=>{
  const text=s.log.slice().reverse().map(e=>`<div class="entry">${art('cap'+e.side)}<div><small>Ход ${e.round} · ${e.side?'Компьютер':'Вы'}</small>${detail(e)}</div></div>`).join('');
  openDialog('Журнал ходов','<p class="note">Большая экспедиция · '+levels[s.level]+' уровень</p>'+(text||'<p>Здесь появятся ваши ходы и ответы соперника.</p>')+'<button class="btn wide" data-close>К игре</button>');
};
function newGame(){
  const descriptions=['Чаще рискует и оставляет золото без присмотра.','Ищет короткую дорогу к кораблю и перехватывает добычу.','Учитывает угрозы и старается не подставлять пиратов.'];
  openDialog('Новая игра',`<p><b>Большая экспедиция</b> · 69 клеток, по 3 пирата и 19 монет. Побеждает тот, кто первым доставит 10 монет на корабль.</p>
    <div class="difficulties">${levels.map((name,i)=>`<label class="option"><input type="radio" name="level" value="${i}" ${i===s.level?'checked':''}><div>${name}<span>${descriptions[i]}</span></div></label>`).join('')}</div>
    ${s.log.length&&s.winner===null?'<p class="note">Если начать заново, текущая экспедиция не сохранится.</p>':''}
    <button id="restart" class="btn warm wide">Начать экспедицию</button>
    <a class="other" href="./quick.html">Короткая партия до 5 монет</a>
    <p class="note">Короткая партия на 37 клетках с двумя пиратами сохраняется отдельно.</p>`);
  $('restart').onclick=()=>{
    const level=Number(modal.querySelector('input:checked').value);
    modal.close();reset(G.start(level));
  };
}
$('newBtn').onclick=newGame;
function result(){
  openDialog(s.winner?'Компьютер победил':'Победа!',`<div class="result">${art('cap0')}${s.score.join(' : ')}${art('cap1')}</div>
    <p>${s.winner?'Соперник первым доставил десять монет. Попробуйте перехватывать его пиратов на подходе к маяку.':'Десять монет в трюме! Ваша команда первой собрала больше половины золота острова.'}</p>
    <button id="replay" class="btn warm wide">Сыграть ещё раз</button><button class="btn wide" data-close>Посмотреть поле</button>`);
  $('replay').onclick=newGame;
  if(!s.winner)play([523,659,784,1047,784,1047]);
}
document.addEventListener('keydown',e=>{
  if(e.repeat||e.ctrlKey||e.altKey||e.metaKey||modal.open||!available())return;
  if(['1','2','3'].includes(e.key))select(Number(e.key)-1);
  if(['м','m'].includes(e.key.toLowerCase())&&!$('cargo').hidden)$('cargo').click();
});
display();schedule();
