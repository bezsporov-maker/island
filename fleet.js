/* Четыре паруса. Отрицательная координата обозначает один из двух кораблей игрока. */
(function(root){
'use strict';
const goal=19, width=13, height=9, cells=[], kinds={
  sand:'Пляж', palm:'Пальмы', cliff:'Дозорная скала', box:'Провизия', chest:'Сундук',
  tower:'Маяк прилива', gate:'Морские врата', fort:'Укрытие', net:'Рыбацкие сети',
  wind:'Попутный ветер',wave:'Девятый вал',eddy:'Водоворот',snare:'Капкан'
};
const names=['Ника','Бруно','Кай','Мира','Лев','Тая'];
const roles=['Штурман','Плотник','Разведчик','Ныряльщица','Курьер','Смотрительница'];
const skills=[
  'При высадке и каждом шаге открывает клетки сверху, снизу и по бокам.',
  'Обезвреживает сети и капканы, как только на них наступает.',
  'Без монеты прыгает через одну открытую клетку по прямой. Прыжком нельзя атаковать.',
  'Удерживается на месте в водовороте и при ударе волны. Обезвреживает их для всех.',
  'С монетой проходит сразу две клетки по прямой. Обе должны быть открыты и свободны от соперника.',
  'Может за один ход перейти с дозорной скалы на открытый маяк или с маяка на открытую скалу, даже с монетой.'
];
const hulls=['Волна','Риф','Шторм','Искра'];
const id=(x,y)=>x>=0&&x<width&&y>=0&&y<height?y*width+x:undefined;
for(let y=0;y<height;y++)for(let x=0;x<width;x++)cells.push({x,y,name:'АБВГДЕЖЗИКЛМН'[x]+(y+1)});
const tower=id(6,4),dist=(i,j)=>Math.max(Math.abs(cells[i].x-cells[j].x),Math.abs(cells[i].y-cells[j].y));
const around=cells.map((c,i)=>cells.flatMap((_,j)=>i!==j&&dist(i,j)===1?[j]:[]));
const rays=cells.map(({x,y})=>[[0,1],[0,-1],[1,0],[-1,0]].map(([u,v])=>[id(x+u,y+v),id(x+2*u,y+2*v)]).filter(d=>d[0]!==undefined));
const sideOf=p=>Math.floor(p/6),home=p=>-1-Math.floor((p%6)/3),hull=(side,i)=>side*2-i-1;
const crews=[[0,1,2,3,4,5],[6,7,8,9,10,11]],pirates=side=>crews[side];
const front=(s,b,row=s.ship[b])=>id(Math.floor(b/2)*12,row);
const shore=(s,b,i)=>cells[i].x===Math.floor(b/2)*12&&Math.abs(cells[i].y-s.ship[b])<=1;
function shuffle(list,rng){
  for(let i=list.length-1;i>0;i--){
    const j=Math.floor(rng()*(i+1));
    [list[i],list[j]]=[list[j],list[i]];
  }
  return list;
}
function start(level=1,rng=Math.random,fog=false){
  const map=cells.map(()=>null);
  function put(i,kind,gold=0,open=false){map[i]={kind,gold,open}}
  for(let b=0;b<4;b++){
    const cell=(x,y)=>id(b>=2?12-x:x,b%2?8-y:y);
    const pool=[];
    put(cell(0,0),'palm',0,true);
    put(cell(3,2),'chest',2,true);
    put(cell(5,0),'cliff',0,true);
    for(let x=0;x<6;x++)for(let y=0;y<4;y++)if(!map[cell(x,y)])pool.push({x,y});
    shuffle(pool,rng);
    function take(test=()=>true){
      const k=pool.findIndex(c=>test(c.x,c.y));
      if(k<0)throw Error('Нет подходящей клетки');
      const {x,y}=pool.splice(k,1)[0];return cell(x,y);
    }
    put(take((x,y)=>x===0&&y!==2),'chest',1);
    put(take(x=>x===1),'chest',1);
    put(take(x=>x===2||x===3),'chest',1);
    put(take(x=>x>3),'chest',3);
    put(take(x=>x===1||x===2),'gate');
    for(const kind of ['net','snare','wave','eddy','fort','wind','wind','box','box','cliff','palm','palm']){
      put(take((x,y)=>!['net','snare','wave','eddy','fort'].includes(kind)||x!==0||y!==2),kind);
    }
    pool.forEach(({x,y})=>put(cell(x,y),'sand'));
  }
  put(tower,'tower',3,true);
  put(id(6,1),'chest',1);put(id(6,7),'chest',1);
  put(id(0,4),'cliff',0,true);put(id(12,4),'cliff',0,true);
  const channel=shuffle(['palm','palm','box','box','fort','net','snare','wave','eddy','wind','wind','sand','sand','palm','sand','sand'],rng);
  map.forEach((v,i)=>{if(!v)put(i,channel.pop())});
  if(fog){
    // Игра вслепую. Добыча распределяется поровну между четырьмя секторами.
    // Маяк стоит в центре. Остальные ориентиры меняют место.
    const mixArea=indices=>{
      const deck=shuffle(indices.map(i=>map[i]),rng);
      const positions=shuffle(indices.slice(),rng);
      const assign=(test,accept)=>{
        for(let k=deck.length-1;k>=0;k--)if(test(deck[k])){
          const n=positions.findIndex(accept);
          if(n<0)continue;
          map[positions.splice(n,1)[0]]=deck.splice(k,1)[0];
        }
      };
      assign(t=>t.gold>=2,i=>cells[i].x>=2&&cells[i].x<=10);
      assign(t=>traps.includes(t.kind)||t.kind==='fort',i=>![id(0,2),id(0,6),id(12,2),id(12,6)].includes(i));
      assign(()=>true,()=>true);
    };
    for(let b=0;b<4;b++)mixArea(cells.flatMap(({x,y},i)=>((b<2?x<6:x>6)&&(b%2?y>4:y<4))?[i]:[]));
    mixArea(cells.flatMap(({x,y},i)=>(x===6||y===4)&&i!==tower?[i]:[]));
    for(const t of map)t.open=false;
  }
  for(const [i,t] of map.entries())if(t.kind==='wind'){
    t.exit=shuffle(rays[i].map(r=>r[1]).filter(j=>j!==undefined),rng)[0];
  }
  return {version:5,fog,map,ship:[2,6,2,6],crew:Array.from({length:12},(_,p)=>({at:home(p),net:false})),
    score:[0,0],tally:[0,0,0,0],level,turn:0,round:1,winner:null,bonus:false,log:[],sel:0};
}
const foes=(s,side,i)=>i<0?[]:pirates(1-side).filter(p=>s.crew[p].at===i);
const safe=(p,k)=>p%6===1&&(k==='net'||k==='snare')||p%6===3&&(k==='wave'||k==='eddy');
const traps=['net','snare','wave','eddy'];
function special(s,p,i){
  const t=s.map[i],out=[];
  if(t.kind==='wind')out.push(t.exit);
  if(t.kind==='gate'||t.kind==='tower')s.map.forEach((u,j)=>{
    if(u.open&&(u.kind==='gate'||u.kind==='tower')&&j!==i)out.push(j);
  });
  if(p%6===5){
    if(t.kind==='cliff'&&s.map[tower].open)out.push(tower);
    if(i===tower)s.map.forEach((u,j)=>{if(u.open&&u.kind==='cliff')out.push(j)});
  }
  return out;
}
function land(s,p,i,coin,enemy){
  const possible=j=>(!enemy[j]||(!coin&&s.map[j].kind!=='fort'))&&(!coin||s.map[j].open);
  const out=around[i].filter(possible);
  for(const j of special(s,p,i))if(!out.includes(j)&&possible(j))out.push(j);
  if((p%6===2&&!coin)||(p%6===4&&coin)){
    for(const [middle,j] of rays[i])if(j!==undefined&&s.map[middle].open&&!enemy[middle]&&!enemy[j]&&possible(j)&&!out.includes(j))out.push(j);
  }
  return out;
}
function occupations(s,side){
  const enemy=new Uint8Array(cells.length);
  for(const q of pirates(1-side))if(s.crew[q].at>=0)enemy[s.crew[q].at]++;
  return enemy;
}
function options(s,p,enemy=occupations(s,s.turn)){
  const side=s.turn;
  if(s.winner!==null||!Number.isInteger(p)||!s.crew[p]||sideOf(p)!==side)return [];
  const {at,net}=s.crew[p];
  if(net)return [{kind:'free',p,to:at}];
  if(at<0){
    const to=front(s,hull(side,at));
    return enemy[to]&&s.map[to].kind==='fort'?[]:[{kind:'walk',p,to,coin:false}];
  }
  const arr=[];
  for(const coin of s.map[at].gold?[false,true]:[false]){
    for(const to of land(s,p,at,coin,enemy))arr.push({kind:'walk',p,to,coin});
    for(const to of [-1,-2])if(shore(s,hull(side,to),at))arr.push({kind:'walk',p,to,coin});
  }
  return arr;
}
function sails(s){
  if(s.winner!==null)return [];
  const result=[];
  for(const slot of [-1,-2]){
    if(!pirates(s.turn).some(p=>s.crew[p].at===slot))continue;
    const b=hull(s.turn,slot);
    for(const to of [s.ship[b]-1,s.ship[b]+1]){
      if(to>=(b%2?5:0)&&to<=(b%2?8:3))result.push({kind:'sail',b,to});
    }
  }
  return result;
}
const same=(a,b)=>a.kind===b.kind&&a.to===b.to&&a.p===b.p&&a.b===b.b&&a.coin===b.coin;
function play(s,a){
  if(!a||!(a.kind==='sail'?sails(s):options(s,a.p)).some(m=>same(a,m)))return null;
  const {kind,p,to,coin,b}=a,side=s.turn;
  const e={side,round:s.round,kind,to,p,coin,b,from:kind==='sail'?s.ship[b]:s.crew[p].at,
    reveal:[],hit:[],saved:[],deposit:0,bonus:false,trap:false};
  const reveal=i=>{if(!s.map[i].open){s.map[i].open=true;e.reveal.push(i)}};
  if(kind==='sail')s.ship[b]=to;
  else if(kind==='free')s.crew[p].net=false;
  else{
    const t=s.map[to];
    if(coin)s.map[e.from].gold--;
    s.crew[p].at=to;
    if(to<0){
      if(coin){s.score[side]++;s.tally[hull(side,to)]++;e.deposit=1}
    }else{
      if(coin)t.gold++;
      e.hit=foes(s,side,to);
      for(const q of e.hit)s.crew[q]={at:home(q),net:false};
      e.saved=pirates(side).filter(q=>s.crew[q].net&&s.crew[q].at===to);
      for(const q of e.saved)s.crew[q].net=false;
      reveal(to);
      e.found=t.kind;
      if(t.kind==='cliff'||t.kind==='tower')around[to].forEach(reveal);
      if(t.kind==='box'){t.kind='sand';e.bonus=true}
      if(traps.includes(t.kind)){
        e.trap=t.kind;t.kind='sand';e.immune=safe(p,e.trap);
        if(!e.immune){
          if(e.trap==='net')s.crew[p].net=true;
          if(e.trap==='snare')s.crew[p].at=e.from;
          if(e.trap==='wave')s.crew[p].at=home(p);
          if(e.trap==='eddy'){
            if(foes(s,side,tower).length)s.crew[p].at=home(p);
            else{s.crew[p].at=tower;reveal(tower);around[tower].forEach(reveal)}
          }
        }
      }
      if(p%6===0&&s.crew[p].at===to)for(const [j] of rays[to])reveal(j);
      e.end=s.crew[p].at;
    }
    if(side===0)s.sel=p;
  }
  s.log.push(e);if(s.log.length>180)s.log.shift();
  if(s.score[side]>=goal)s.winner=side;
  s.bonus=e.bonus;
  if(s.winner===null&&!e.bonus){s.turn=1-side;if(!s.turn)s.round++}
  return e;
}
function visible(s){
  return {...s,map:s.map.map(t=>t.open?t:{kind:'fog',open:false,gold:0})};
}

function choose(state,rng=Math.random,level=state.level){
  // Даже на сложном уровне неизвестные клетки подменены одинаковым туманом.
  const s=visible(state),side=s.turn,team=pirates(side),others=pirates(1-side),map=s.map;
  const enemy=occupations(s,side),friends=occupations(s,1-side);
  const own=team.map(p=>options(s,p,enemy)),moves=own.flat(),boats=sails(s);
  const unload=moves.find(a=>a.coin&&a.to<0);
  if(unload)return unload;
  const randomMove=()=>{const all=moves.concat(boats);return all[Math.floor(rng()*all.length)]};
  if(rng()<[.23,.035,0][level])return randomMove();
  const danger=new Set();
  for(const p of others){
    const c=s.crew[p];
    if(c.net)continue;
    if(c.at<0)danger.add(front(s,hull(1-side,c.at)));
    else for(const i of land(s,p,c.at,false,friends))danger.add(i);
  }
  const b0=side*2,b1=b0+1,history=s.log.slice(-12).filter(e=>e.side===side);
  const scores=new Map();
  function offer(a,value){
    if(!a)return;
    if(a.kind==='walk'&&a.to>=0){
      const t=map[a.to];
      if(!a.coin&&t.kind==='box')value+=10;
      if(traps.includes(t.kind))value+=safe(a.p,t.kind)?5:t.kind==='net'?-11:-22;
      if(enemy[a.to])value+=level*3;
      if(danger.has(a.to)&&t.kind!=='fort'&&!enemy[a.to])value-=level*(a.coin?9:4);
    }
    value-=history.filter(e=>e.p===a.p&&e.kind===a.kind&&e.b===a.b&&e.to===a.to&&e.coin===a.coin).length*9;
    scores.set(a,Math.max(value,scores.get(a)??-Infinity));
  }
  const reverseCache=new Map(),routeCache=new Map(),stepCache=new Map();
  function homeCost(p,boat=null){
    const k=[1,3,4,5].includes(p%6)?p%6:0,tag=k+'-'+(boat?boat.b+'-'+boat.to:'');
    if(routeCache.has(tag))return routeCache.get(tag);
    if(!reverseCache.has(k)){
      const graph=map.map(()=>[]);
      for(let i=0;i<map.length;i++)if(map[i].open){
        for(const j of land(s,p,i,true,enemy))graph[j].push(i);
      }
      reverseCache.set(k,graph);
    }
    const graph=reverseCache.get(k),q=[],cost=new Uint8Array(cells.length).fill(200);
    for(const b of [b0,b1]){
      const row=boat?.b===b?boat.to:s.ship[b];
      for(let y=row-1;y<=row+1;y++){
        const j=id(side*12,y);
        if(map[j]?.open){cost[j]=1;q.push(j)}
      }
    }
    for(const j of q){
      if(enemy[j]||['snare','wave','eddy'].includes(map[j].kind)&&!safe(p,map[j].kind))continue;
      for(const i of graph[j])if(cost[i]>cost[j]+1){cost[i]=cost[j]+1;q.push(i)}
    }
    routeCache.set(tag,cost);
    return cost;
  }
  for(const a of boats){
    const i=front(s,a.b,a.to);
    if(map[i].gold&&!friends[i]&&!(enemy[i]&&map[i].kind==='fort'))offer(a,90+map[i].gold);
  }
  for(const p of team){
    const {at,net}=s.crew[p],list=own[p%6];
    if(net){offer(list[0],map[at].gold?98:57);continue}
    const back=homeCost(p);
    if(at>=0&&map[at].gold){
      for(const b of boats){
        const h=homeCost(p,b)[at];
        if(h+1<back[at])offer(b,121-h*6);
      }
    }
    const q=[],cost=new Uint8Array(cells.length).fill(200),step=[];
    if(at>=0)cost[at]=0;
    for(const a of list){
      if(a.to<0)continue;
      if(a.coin){
        if(back[a.to]<200)offer(a,122-6*back[a.to]-(back[a.to]>=back[at]?32:0));
        continue;
      }
      cost[a.to]=1;step[a.to]=a;q.push(a.to);
    }
    const role=p%6,key=role===2||role===5?role:0;
    if(!stepCache.has(key))stepCache.set(key,[]);
    const adj=stepCache.get(key);
    for(const i of q){
      const t=map[i],d=cost[i],a=step[i];
      if(t.gold){
        const estimate=back[i]<200?back[i]:Math.min(dist(i,front(s,b0)),dist(i,front(s,b1)))+4;
        offer(a,101-6*d-4*estimate+Math.min(t.gold,3)*2+(enemy[i]?6:0));
      }
      if(enemy[i]&&d===1)offer(a,(t.gold?116:68)+enemy[i]*4+level*5);
      if(!t.open){
        const broken=around[i].some(j=>map[j].gold&&back[j]===200);
        offer(a,54-5*d-1.6*Math.abs(cells[i].x-side*12)+(broken?22:0)+(role===0?6:0));
        continue;
      }
      if(t.kind==='cliff'&&around[i].some(j=>!map[j].open))offer(a,58-6*d);
      if(t.kind==='box')offer(a,54-6*d);
      if(d===1&&team.some(k=>s.crew[k].net&&s.crew[k].at===i))offer(a,73);
      if(['snare','wave','eddy'].includes(t.kind)&&!safe(p,t.kind)){
        if(d===1)offer(a,20);
        continue;
      }
      adj[i]??=land(s,p,i,false,enemy);
      for(const j of adj[i])if(cost[j]>d+1){
        cost[j]=d+1;step[j]=a;q.push(j);
      }
    }
  }
  let chosen=null,score=-Infinity;
  for(const [a,value] of scores){
    const v=value+rng()*[22,8,1.7][level];
    if(v>score){chosen=a;score=v}
  }
  return chosen||randomMove();
}
// Воспроизводим ровно записанные действия на отдельной копии. Выбора ИИ здесь нет.
function replayFrames(record){
  if(!record?.before||record.before.turn!==1||!Array.isArray(record.actions)||!record.actions.length||record.actions.length>16)return [];
  const copy=v=>JSON.parse(JSON.stringify(v));
  const game=copy(record.before),frames=[{game:copy(game),event:null}];
  for(const a of record.actions){
    if(game.turn!==1||game.winner!==null)return [];
    const event=play(game,a);
    if(!event)return [];
    frames.push({game:copy(game),event});
  }
  return frames;
}
const api={start,play,replayFrames,options,sails,choose,id,cells,around,kinds,sideOf,pirates,front,goal,visible,
  width,height,home,hull,hulls,names,roles,skills,tower,traps,safe};
if(typeof module!=='undefined')module.exports=api;
else root.Fleet=api;
})(typeof window==='undefined'?globalThis:window);
