/* Золото прилива. Правила и соперник работают отдельно от интерфейса. */
(function(root){
  'use strict';
  const cells=[], indices=new Map(), limit=40, target=5;
  for(let r=-3;r<=3;r++){
    for(let q=Math.max(-3,-3-r);q<=Math.min(3,3-r);q++){
      const n=cells.length;
      cells.push({q,r,x:q+r/2,y:r*Math.sqrt(3)/2, name:'АБВГДЕЖ'[r+3]+(q-Math.max(-3,-3-r)+1)});
      indices.set(q+','+r,n);
    }
  }
  const id=(q,r)=>indices.get(q+','+r);
  const docks=[id(-3,0),id(3,0)];
  const around=cells.map(({q,r})=>[[1,0],[1,-1],[0,-1],[-1,0],[-1,1],[0,1]]
    .map(([a,b])=>id(q+a,r+b)).filter(v=>v!==undefined));
  const dist=(i,j)=>Math.max(Math.abs(cells[i].q-cells[j].q),Math.abs(cells[i].r-cells[j].r),
    Math.abs(cells[i].r+cells[i].q-cells[j].r-cells[j].q));
  const label={dock:'Причал',palm:'Пальмы',cliff:'Скалы',sand:'Пляж',box:'Провизия',gate:'Портал',light:'Маяк',chest:'Сундук',fog:'Туман'};
  function mix(arr,rng){
    for(let i=arr.length-1;i>0;i--){let j=Math.floor(rng()*(i+1));[arr[i],arr[j]]=[arr[j],arr[i]]}
    return arr;
  }
  function start(level=1,rng=Math.random){
    const map=Array(37);
    function put(i,kind,gold=0,open=true){map[i]={kind,gold,open}}
    function pair(q,r,kind,gold=0){put(id(q,r),kind,gold);put(id(-q,-r),kind,gold)}
    pair(-3,0,'dock');
    pair(-2,0,'sand');
    pair(-3,1,'sand');
    pair(-2,-1,'palm');
    pair(0,-3,'cliff');
    pair(3,-2,'palm');
    pair(-1,-2,'light');
    pair(2,-3,'gate');
    pair(-1,1,'chest',2);
    put(id(0,0),'chest',3);
    const deck=mix(['chest','chest','chest','chest','chest','chest','chest','box','box','box','box','palm','palm','palm','cliff','cliff','light','light'],rng);
    const coins=mix([1,1,1,2,2,2,3],rng);
    for(let i=0;i<map.length;i++) if(!map[i]){
      const kind=deck.pop();put(i,kind,kind==='chest'?coins.pop():0,false);
    }
    const crew=[id(-2,0),id(-3,1),id(2,0),id(3,-1)].map((at,i)=>({at,side:i>>1,bag:0}));
    return {version:3,level,map,crew,round:1,turn:0,score:[0,0],winner:null,log:[],extra:false,sel:0};
  }
  function neighbors(board,i){
    if(board[i].kind!=='gate'||!board[i].open) return around[i];
    return around[i].concat(board.flatMap((t,j)=>t.open&&t.kind==='gate'&&j!==i?[j]:[]));
  }
  function moves(s,p){
    if(s.winner!==null||!s.crew[p]||s.crew[p].side!==s.turn) return [];
    const a=s.crew[p],side=a.side;
    return neighbors(s.map,a.at).filter(i=>{
      if(i===docks[side]) return true;
      if(i===docks[1-side]) return false;
      const b=s.crew.find(m=>m.at===i);
      return !b||(b.side!==side&&!a.bag);
    });
  }
  function compare(a,b){return a>b?0:b>a?1:2}
  const cargo=(s,side)=>s.crew.reduce((sum,m)=>sum+(m.side===side?m.bag:0),0);
  const count=n=>n===1?'1 монета':n<5?n+' монеты':n+' монет';
  function move(s,p,to){
    if(!moves(s,p).includes(to))return null;
    const a=s.crew[p],side=a.side,from=a.at,t=s.map[to];
    const e={p,from,to,side,round:s.round,reveal:[],taken:0,deposit:0,bump:-1,bonus:false,notes:[]};
    if(side===0)s.sel=p;
    let other=s.crew.findIndex(m=>m.side!==side&&m.at===to);
    if(other>=0){
      const b=s.crew[other]; t.gold+=b.bag; b.bag=0;b.at=docks[b.side];e.bump=other;
      e.notes.push(side?'Ваш пират вернулся на причал':'Пират соперника вернулся на причал');
    }
    a.at=to;
    if(!t.open){t.open=true;e.reveal.push(to)}
    if(dist(from,to)>1)e.notes.push('Переход через портал');
    if(t.kind==='light'){
      const near=around[to].filter(i=>!s.map[i].open);
      near.forEach(i=>{s.map[i].open=true;e.reveal.push(i)});
      if(near.length)e.notes.push('Маяк рассеял туман ('+near.length+')');
    }
    if(t.gold>0){
      e.taken=Math.min(t.gold,3-a.bag);
      a.bag+=e.taken;t.gold-=e.taken;
      if(t.kind==='chest'&&!t.gold)t.kind='sand';
      if(e.taken)e.notes.push('Взято золото (+'+e.taken+')');
    }
    if(to===docks[side]&&a.bag){
      e.deposit=a.bag;s.score[side]+=a.bag;a.bag=0;
      e.notes.push('На корабле +'+e.deposit);
    }
    if(t.kind==='box'){
      e.bonus=true;t.kind='sand';e.notes.push('Провизия даёт ещё один ход');
    }
    if(!e.notes.length)e.notes.push(t.kind==='dock'?'Возвращение на причал':label[t.kind]);
    s.log.push(e);
    s.extra=e.bonus;
    if(s.score[side]>=target)s.winner=side;
    else if(!e.bonus){
      if(side===1&&s.round>=limit){
        s.winner=compare(...s.score);
        if(s.winner===2)s.winner=compare(cargo(s,0),cargo(s,1));
      }else{
        s.turn=1-side;
        if(!s.turn)s.round++;
      }
    }
    if(!s.turn&&!moves(s,s.sel).length)s.sel=1-s.sel;
    return e;
  }
  // Restrict planning to the visible board, including when a lighthouse uncovers a cache.
  function visible(s){
    return {...s,map:s.map.map(t=>t.open?{...t}:{kind:'fog',gold:0,open:false})};
  }
  function choose(full,rng=Math.random){
    if(full.winner!==null)return null;
    const s=visible(full),side=s.turn,level=s.level,home=docks[side];
    const allies=s.crew.filter(m=>m.side===side),enemies=s.crew.filter(m=>m.side!==side);
    const possible=[];
    // Evaluate routes through a candidate first step. Exclude occupied squares unless interception is legal.
    function distances(start,blocked){
      const d=cells.map(()=>Infinity),q=[start];d[start]=0;
      for(let j=0;j<q.length;j++){
        for(const y of neighbors(s.map,q[j])){
          if(d[y]!==Infinity||blocked.has(y))continue;
          d[y]=d[q[j]]+1;q.push(y);
        }
      }
      return d;
    }
    const back=distances(home,new Set([docks[1-side]]));
    for(let p=side*2;p<side*2+2;p++){
      const a=s.crew[p],mate=allies.find(m=>m!==a);
      const blocked=new Set([docks[1-side]]);
      if(mate.at!==home)blocked.add(mate.at);
      if(a.bag)enemies.forEach(m=>blocked.add(m.at));
      for(const to of moves(s,p)){
        const t=s.map[to], victim=enemies.find(m=>m.at===to);
        const bag=Math.min(3,a.bag+t.gold+(victim?victim.bag:0));
        const routes=distances(to,blocked);
        const danger=enemies.some(m=>!m.bag&&neighbors(s.map,m.at).includes(to))&&to!==home;
        let v=0;
        if(a.bag&&to===home)v=100+(s.score[side]+a.bag>=target?100:0);
        else if(bag){
          const d=Math.min(routes[home],back[to]+3);
          v=12+bag*4+10/(1+d)+(back[a.at]-d)*5;
          if(s.score[side]+bag>=target)v+=14;
          if(danger)v-=[1,7,17][level];
          if(a.bag&&bag===a.bag&&d>=back[a.at])v-=8;
          if(bag>a.bag)v+=7;
        }else{
          let best=0;
          s.map.forEach((g,i)=>{
            if(!g.gold||!Number.isFinite(routes[i]))return;
            const cost=routes[i]+back[i]*.32;
            best=Math.max(best,(12+g.gold*7)/(cost+1)+(back[a.at]<back[i]&&routes[i]===1?1:0));
          });
          v=best;
          if(!t.open)v+=level===2?3.5:5;
          if(t.kind==='light')v+=around[to].filter(i=>!s.map[i].open).length*2;
          if(to===home)v-=4;
          if(danger)v-=level*1.6;
        }
        if(victim)v+=victim.bag?20:3+dist(to,docks[1-side])*.7;
        if(t.kind==='box')v+=12;
        if(s.log.slice(-6).some(l=>l.p===p&&l.from===to)&&to!==home&&!victim)v-=3.5;
        v+=rng()*[7,2.4,.75][level];
        possible.push({p,to,v});
      }
    }
    if(!possible.length)throw Error('Missing legal move');
    if(level===0&&rng()<.22)return possible[Math.floor(rng()*possible.length)];
    return possible.sort((a,b)=>b.v-a.v)[0];
  }
  const api={cells,around,dist,docks,start,moves,move,choose,cargo,count,label,limit,target};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else root.Tide=api;
})(typeof window==='undefined'?globalThis:window);
