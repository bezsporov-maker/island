/* Большая экспедиция. Правила общие для игрока и компьютера. */
(function(root){
'use strict';
const cells=[], ids=new Map(), goal=10, kinds={
  sand:'Пляж', palm:'Пальмы', cliff:'Дозорная скала', box:'Провизия', chest:'Сундук',
  tower:'Маяк прилива', gate:'Морские врата', fort:'Укрытие', net:'Сети', wind:'Попутный ветер'
};
const id=(x,y)=>ids.get(x+','+y);
for(let y=0;y<9;y++){
  const trim=Math.max(0,Math.abs(y-4)-2);
  for(let x=trim;x<9-trim;x++){
    ids.set(x+','+y,cells.length);
    cells.push({x,y,name:'АБВГДЕЖЗИ'[x]+(y+1)});
  }
}
const dist=(i,j)=>Math.max(Math.abs(cells[i].x-cells[j].x),Math.abs(cells[i].y-cells[j].y));
const around=cells.map((_,i)=>cells.flatMap((c,j)=>dist(i,j)===1?[j]:[]));
const sideOf=p=>Math.floor(p/3);
const pirates=side=>[side*3,side*3+1,side*3+2];
const front=(s,side,row=s.ship[side])=>id(side*8,row);
const shore=(s,side,i,row=s.ship[side])=>cells[i].x===side*8&&Math.abs(cells[i].y-row)<=1;
function shuffle(list,rng){
  for(let i=list.length-1;i>0;i--){
    const j=Math.floor(rng()*(i+1));
    [list[i],list[j]]=[list[j],list[i]];
  }
  return list;
}
function start(level=1,rng=Math.random){
  const map=cells.map(()=>null);
  function put(i,kind,gold=0,open=false){map[i]={kind,gold,open}}
  put(id(4,4),'tower',3,true);
  for(const side of [0,1]){
    const cell=(x,y)=>side?id(8-x,8-y):id(x,y);
    put(cell(2,0),'palm',0,true);
    put(cell(2,8),'cliff',0,true);
    put(cell(1,7),'palm',0,true);
    put(cell(3,2),'chest',2,true);
    const pool=shuffle(cells.flatMap(({x,y},i)=>!map[i]&&(side?x>4:x<4)?[i]:[]),rng);
    // В каждой половине по восемь монет. Крупные клады лежат в глубине острова.
    const take=test=>pool.splice(pool.findIndex(i=>test(Math.abs(cells[i].x-side*8),cells[i].y)),1)[0];
    put(take((x,y)=>x>=2&&Math.abs(y-4)>=2),'chest',3);
    put(take(x=>x===1),'chest',1);
    put(take(x=>x>=2),'chest',1);
    put(take((x,y)=>x===0&&y!==4),'chest',1);
    put(take(x=>x===1),'gate');
    for(const kind of ['net','net','wind','wind','fort','cliff','box','box','box','palm','palm','palm']){
      const avoidLanding=kind==='net'||kind==='wind'||kind==='fort';
      const i=take((x,y)=>!avoidLanding||x!==0||y!==4);
      put(i,kind);
    }
    pool.forEach(i=>put(i,'sand'));
  }
  const middle=shuffle(['palm','wind','box','net','cliff','fort','sand','palm'],rng);
  map.forEach((v,i)=>{if(!v)put(i,middle.pop())});
  for(const [i,t] of map.entries())if(t.kind==='wind'){
    const {x,y}=cells[i];
    t.exit=shuffle([[0,2],[0,-2],[2,0],[-2,0]].map(([dx,dy])=>id(x+dx,y+dy)).filter(j=>j!==undefined),rng)[0];
  }
  return {version:4,map,ship:[4,4],crew:Array.from({length:6},()=>({at:-1,net:false})),
    score:[0,0],level,turn:0,round:1,winner:null,bonus:false,log:[],sel:0};
}
function targets(s,side,i){
  if(i<0)return [front(s,side)];
  const t=s.map[i],out=around[i].slice();
  if(t.kind==='wind')out.push(t.exit);
  if(t.kind==='gate'||t.kind==='tower')s.map.forEach((u,j)=>{
    if(u.open&&(u.kind==='gate'||u.kind==='tower')&&!out.includes(j)&&j!==i)out.push(j);
  });
  if(shore(s,side,i))out.push(-1);
  return out;
}
const foes=(s,side,i)=>i<0?[]:pirates(1-side).filter(p=>s.crew[p].at===i);
function options(s,p){
  const side=s.turn;
  if(s.winner!==null||!s.crew[p]||sideOf(p)!==side)return [];
  const {at,net}=s.crew[p];
  if(net)return [{kind:'free',p,to:at}];
  const moves=[];
  for(const to of targets(s,side,at)){
    const t=s.map[to],enemy=foes(s,side,to).length;
    if(enemy&&t.kind==='fort')continue;
    moves.push({kind:'walk',p,to,coin:false});
    if(s.map[at]?.gold>0&&!enemy&&(to<0||t.open))moves.push({kind:'walk',p,to,coin:true});
  }
  return moves;
}
function sails(s){
  if(s.winner!==null||!pirates(s.turn).some(p=>s.crew[p].at<0))return [];
  return [-1,1].map(n=>n+s.ship[s.turn]).filter(y=>y>=2&&y<=6).map(to=>({kind:'sail',to}));
}
const same=(a,b)=>a.kind===b.kind&&a.to===b.to&&a.p===b.p&&a.coin===b.coin;
function play(s,a){
  if(!a||!(a.kind==='sail'?sails(s):options(s,a.p)).some(m=>same(a,m)))return null;
  const {kind,p,to,coin}=a,side=s.turn;
  const e={side,round:s.round,kind,to,p,coin,from:kind==='sail'?s.ship[side]:s.crew[p].at,
    reveal:[],hit:[],saved:[],deposit:0,bonus:false,trap:false};
  if(kind==='sail')s.ship[side]=to;
  else if(kind==='free')s.crew[p].net=false;
  else{
    const t=s.map[to];
    if(coin)s.map[e.from].gold--;
    s.crew[p].at=to;
    if(to<0){
      if(coin){s.score[side]++;e.deposit=1}
    }else{
      if(coin)t.gold++;
      e.hit=foes(s,side,to);
      for(const q of e.hit)s.crew[q]={at:-1,net:false};
      e.saved=pirates(side).filter(q=>s.crew[q].net&&s.crew[q].at===to);
      for(const q of e.saved)s.crew[q].net=false;
      const reveal=i=>{if(!s.map[i].open){s.map[i].open=true;e.reveal.push(i)}};
      reveal(to);
      e.found=t.kind;
      if(t.kind==='cliff'||t.kind==='tower')around[to].forEach(reveal);
      if(t.kind==='box'){t.kind='sand';e.bonus=true}
      if(t.kind==='net'){t.kind='sand';s.crew[p].net=true;e.trap=true}
    }
    if(side===0)s.sel=p;
  }
  s.log.push(e);
  if(s.log.length>120)s.log.shift();
  if(s.score[side]>=goal)s.winner=side;
  s.bonus=e.bonus;
  if(s.winner===null&&!e.bonus){s.turn=1-side;if(!s.turn)s.round++}
  return e;
}
// Планировщик видит только открытые клетки и фишки обеих команд.
function visible(s){
  return {...s,map:s.map.map(t=>t.open?t:{kind:'fog',open:false,gold:0})};
}

function choose(state,rng=Math.random,level=state.level){
  const s=visible(state),side=s.turn,team=pirates(side),others=pirates(1-side),map=s.map;
  const moves=team.flatMap(p=>options(s,p)),boats=sails(s);
  const win=moves.find(a=>a.coin&&a.to===-1);
  if(win)return win;
  const foesAt=map.map((_,i)=>foes(s,side,i).length);
  const pass=map.map((t,i)=>!foesAt[i]||t.kind!=='fort');
  const next=map.map((t,i)=>t.open?targets(s,side,i).filter(j=>j>=0&&pass[j]):[]);
  const danger=new Set(others.flatMap(p=>s.crew[p].net?[]:targets(s,1-side,s.crew[p].at)));
  const reverse=map.map(()=>[]);
  next.forEach((v,i)=>{for(const j of v)reverse[j].push(i)});
  function homeCost(row){
    const costs=map.map(()=>Infinity),q=[];
    map.forEach((t,i)=>{
      if(t.open&&shore(s,side,i,row)){costs[i]=1;q.push(i)}
    });
    for(const i of q){
      if(foesAt[i])continue;
      for(const j of reverse[i])if(costs[i]+1<costs[j]){
        costs[j]=costs[i]+1;q.push(j)
      }
    }
    return costs;
  }
  const boat=s.ship[side],home=homeCost(boat),landing=front(s,side);
  const sailPaths=boats.map(b=>homeCost(b.to));
  const candidates=[],last=s.log.slice(-12).filter(e=>e.side===side);
  if(team.some(p=>s.crew[p].at<0)){
    boats.forEach(b=>{
      const i=front(s,side,b.to);
      if(map[i].gold&&!team.some(q=>s.crew[q].at===i)&&pass[i])candidates.push({a:b,value:90+Math.min(map[i].gold,3)});
    });
  }
  // Ищем путь от каждого участника до добычи и до границы тумана.
  for(const p of team){
    const {at,net}=s.crew[p], own=moves.filter(a=>a.p===p);
    function offer(a,value){
      if(!a)return;
      if(last.slice(-2).some(e=>e.p===p&&e.from===a.to&&e.to===at&&!a.coin))value-=8;
      if(a.kind==='walk'&&a.to>=0){
        if(!a.coin&&map[a.to].kind==='box')value+=11;
        if(!a.coin&&map[a.to].kind==='net')value-=8;
        if(foesAt[a.to])value+=level*3;
        if(danger.has(a.to)&&map[a.to].kind!=='fort'&&!foesAt[a.to])value-=level*(a.coin?9:4);
      }
      candidates.push({a,value});
    }
    if(net){offer(own[0],map[at].gold?97:56);continue}
    const q=[],cost=map.map(()=>Infinity),step=[];
    if(at>=0)cost[at]=0;
    for(const a of own){
      if(a.to<0)continue;
      if(a.coin){
        if(home[a.to]<Infinity)offer(a,122-6*home[a.to]-(home[a.to]>=home[at]?32:0));
        continue;
      }
      cost[a.to]=1;step[a.to]=a;q.push(a.to);
    }
    for(const i of q){
      for(const j of next[i])if(cost[j]>cost[i]+1){
        cost[j]=cost[i]+1;step[j]=step[i];q.push(j)
      }
    }
    for(const i of q){
      const t=map[i],d=cost[i],a=step[i];
      const estimate=Number.isFinite(home[i])?home[i]:dist(i,landing)+4;
      if(t.gold){
        offer(a,101-6*d-4*estimate+Math.min(t.gold,3)*2+(foesAt[i]?5:0));
      }
      if(foesAt[i]&&d===1)offer(a,(t.gold?115:69)+foesAt[i]*5+level*5);
      if(!t.open){
        // Предпочитаем разведку там, где оборвана дорога от клада к берегу.
        const adj=around[i].some(j=>map[j].gold&&home[j]===Infinity);
        offer(a,52-5*d-1.6*dist(i,landing)+(adj?21:0));
      }
      if(t.kind==='cliff'&&around[i].some(j=>!map[j].open))offer(a,58-6*d);
      if(t.kind==='box')offer(a,54-6*d);
      if(d===1&&team.some(k=>s.crew[k].net&&s.crew[k].at===i))offer(a,73);
    }
    if(at>=0&&map[at].gold){
      boats.forEach((b,k)=>{
        const h=sailPaths[k][at];
        if(h+1<home[at]&&Number.isFinite(h))offer(b,121-h*6);
      });
    }
  }
  if(!candidates.length||rng()<(level===0?.23:level===1?.035:0)){
    const all=moves.concat(boats);
    return all[Math.floor(rng()*all.length)];
  }
  const jitter=[21,8,1.3][level];
  const best=new Map();
  for(const {a,value} of candidates)best.set(a,Math.max(value,best.get(a)??-Infinity));
  let chosen=null,score=-Infinity;
  for(const [a,value] of best){
    const v=value+rng()*jitter;
    if(v>score){chosen=a;score=v}
  }
  return chosen;
}
const api={start,play,options,sails,choose,id,cells,around,kinds,sideOf,pirates,front,goal,targets,visible};
if(typeof module!=='undefined')module.exports=api;
else root.Voyage=api;
})(typeof window==='undefined'?globalThis:window);
