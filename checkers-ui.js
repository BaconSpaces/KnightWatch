import {initial,moves,apply,bestMove,squareName} from './checkers-engine.js';
const $=id=>document.getElementById(id);
let board=initial(),turn='r',selected=null,prefix=[],history=[],hint=null,timer=null,active=false;
const other=t=>t==='r'?'b':'r';
const side=p=>p?.toLowerCase();
function legal(){return moves(board,turn);}
function status(){
 if(!legal().length)return (turn==='r'?'Black':'Red')+' wins.';
 return (turn==='r'?'Your turn (red)':'Computer turn (black)')+(prefix.length>1?' · Continue jumping':'');
}
function render(){
 const el=$('checkersBoard');el.replaceChildren();
 const candidates=legal().filter(m=>prefix.length&&prefix.every((s,i)=>m.path[i]===s));
 for(let i=0;i<64;i++){
  const b=document.createElement('button'),p=board[i],dark=((i>>3)+i%8)%2===1;
  b.className='sq '+(dark?'dark':'light')+(p?' checker-'+side(p):'')+(selected===i?' selected':'')+
   (candidates.some(m=>m.path[prefix.length]===i)?' legal':'');
  b.textContent=p?(p===p.toUpperCase()?'♛':'●'):'';
  b.title=squareName(i)+(p?' '+(side(p)==='r'?'red':'black'):'');b.setAttribute('aria-label',b.title);
  b.onclick=()=>click(i);el.append(b);
 }
 $('checkersStatus').textContent=status();
}
function commit(m){
 history.push({board:[...board],turn});board=apply(board,m);turn=other(turn);selected=null;prefix=[];hint=null;render();
}
function click(i){
 if(!active||turn!=='r'||!legal().length)return;
 const all=legal();
 if(prefix.length){
  const next=all.filter(m=>prefix.every((s,j)=>m.path[j]===s)&&m.path[prefix.length]===i);
  if(next.length){
   prefix.push(i);selected=i;
   const done=next.find(m=>m.path.length===prefix.length);
   if(done){commit(done);queueAI();}else render();
   return;
  }
  if(prefix.length>1)return;
 }
 if(side(board[i])===turn&&all.some(m=>m.path[0]===i)){selected=i;prefix=[i];}
 else {selected=null;prefix=[];}
 render();
}
function queueAI(){
 if(turn!=='b'||!legal().length)return;
 timer=setTimeout(()=>{timer=null;if(turn!=='b')return;const m=bestMove(board,'b',5).move;if(m)commit(m);},350);
}
function undo(){
 if(timer){clearTimeout(timer);timer=null;}
 if(!history.length)return false;
 let s=history.pop();board=s.board;turn=s.turn;
 if(turn==='b'&&history.length){s=history.pop();board=s.board;turn=s.turn;}
 selected=null;prefix=[];hint=null;render();return true;
}
function find(){
 if(turn!=='r'){return 'Wait for the computer.';}
 hint=bestMove(board,'r',5).move;
 const text=hint?'Suggested checkers move '+hint.path.map(squareName).join(' to ')+'.':'No legal move.';
 $('checkersStatus').textContent=text;return text;
}
function play(){
 if(turn!=='r')return 'Wait for the computer.';
 if(!hint)hint=bestMove(board,'r',5).move;
 if(!hint)return 'No legal move.';
 const text='Played '+hint.path.map(squareName).join(' to ')+'.';commit(hint);queueAI();return text;
}
function setActive(on){
 active=on;$('checkersPanel').hidden=!on;
 for(const el of document.querySelectorAll('section.layout, article')) {
  const h=el.querySelector('h2')?.textContent;
  if(el.matches('section.layout')||h==='Chess Roulette control'||h==='Train your evaluator')el.hidden=on;
 }
 if(on)render();
}
$('gameSelect').onchange=()=>setActive($('gameSelect').value==='checkers');
$('checkersNew').onclick=()=>{if(timer)clearTimeout(timer);timer=null;board=initial();turn='r';selected=null;prefix=[];history=[];hint=null;render();};
$('checkersUndo').onclick=undo;
$('checkersHint').onclick=find;
$('checkersPlay').onclick=play;
function movePath(path){
 if(!active||turn!=='r')return 'Wait for KnightWatch.';
 const m=legal().find(m=>m.path.map(squareName).join(' ')===path.join(' '));
 if(!m)return 'That checkers move is not legal. Include every landing square for jumps.';
 commit(m);queueAI();return 'Played '+path.join(' to ')+'.';
}
window.KnightCheckers={movePath,get active(){return active;},get finished(){return !legal().length;},get canStep(){return turn==='r'&&!!legal().length;},step:play,find,play,undo,
 context:()=>board.map((p,i)=>p?squareName(i)+':'+p:null).filter(Boolean).join(' ')+'; turn '+turn};
render();
