import {tic,circuit,orbit,echo,best} from './extra-games-engine.js';
import assert from 'node:assert/strict';
for(const game of [tic,orbit,echo]){
 const seen=new Set();
 function visit(s){
  const key=JSON.stringify(s);if(seen.has(key))return;seen.add(key);
  const moves=game.moves(s);
  if(s.winner||s.draw){assert.equal(moves.length,0);return;}
  assert.ok(moves.length);assert.ok(moves.includes(best(game,s,9)));
  for(const m of moves)visit(game.apply(s,m));
 }
 visit(game.initial());console.log('Passed game states:',seen.size);
}
for(let n=0;n<20;n++){
 let s=circuit.initial(),turns=0;
 while(!s.winner&&!s.draw){
  const moves=circuit.moves(s);assert.ok(moves.length);
  const m=best(circuit,s,5);assert.ok(moves.includes(m));s=circuit.apply(s,m);
  assert.ok(++turns<=23);
 }
}
console.log('Knight Circuit simulations passed.');

