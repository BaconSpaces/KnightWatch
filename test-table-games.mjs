import {tableGames} from './table-games-engine.js';
import assert from 'node:assert/strict';
let seed=42;
function rng(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;}
for(const [name,g] of Object.entries(tableGames)){
 for(let run=0;run<60;run++){
  let s=g.initial(rng),n=0;
  while(!s.winner&&!s.draw){
   const actions=g.actions(s);assert.ok(actions.length,name+' no actions');
   const id=run%2?g.choose(s):actions[Math.floor(rng()*actions.length)].id;
   assert.ok(actions.some(a=>a.id===id),name+' invalid choice');
   s=g.apply(s,id,rng);
   if(name==='pigeons'){assert.equal(s.flock+s.bench.X+s.bench.O,36);assert.ok(s.bench.X<=10&&s.bench.O<=10);}
   if(name==='knight')for(const p of Object.values(s.pawns))assert.ok(p.every(v=>v>=-1&&v<=27));
   assert.ok(++n<5000,name+' did not finish');
  }
  assert.equal(g.actions(s).length,0);
 }
 console.log(name,'60 games passed');
}

