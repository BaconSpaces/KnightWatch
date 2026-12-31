import {tic,circuit,orbit,echo,beacon,best} from './extra-games-engine.js';
const $=id=>document.getElementById(id);
const games={tic,circuit,orbit,echo};
let mode=null,state=null,history=[],timer=null,hint=null;
const game=()=>games[mode];
const coordinate=i=>String.fromCharCode(65+i%5)+(Math.floor(i/5)+1);
function status(){
 if(!state)return '';
 if(state.winner)return state.winner==='X'?'You win!':'KnightWatch wins.';
 if(state.draw)return 'Draw.';
 return state.turn==='X'?'Your turn.':'KnightWatch is thinking.';
}
function render(){
 if(!mode)return;
 const board=$('extraBoard');board.replaceChildren();
 if(mode==='echo'){renderEcho(board);return;}
 board.className='extra-board '+(mode==='circuit'?'circuit-board':'tic-board');
 const legal=game().moves(state);
 state.board.forEach((p,i)=>{
  const b=document.createElement('button'),isBeacon=mode==='circuit'&&beacon(i);
  const current=mode==='circuit'&&(state.knights.X===i||state.knights.O===i);
  b.className='extra-cell'+(p?' mark-'+p:'')+(isBeacon?' beacon':'')+
   (legal.includes(i)&&state.turn==='X'?' available':'')+(hint===i?' suggested':'');
  b.textContent=mode!=='circuit'?(p||''):current?(p==='X'?'♘':'♞'):p?'·':isBeacon?'★':'';
  const label=mode!=='circuit'?'Square '+(i+1):coordinate(i);
  b.setAttribute('aria-label',label+(p?' '+(p==='X'?'your trail or mark':'computer trail or mark'):'')+(isBeacon?' beacon':''));
  b.disabled=!!p||state.turn!=='X'||!legal.includes(i);
  b.onclick=()=>human(i);board.append(b);
 });
 $('extraStatus').textContent=status();
 $('extraScore').textContent=mode==='circuit'?'Your points: '+circuit.points(state,'X')+' · KnightWatch: '+circuit.points(state,'O'):'';
 $('extraHint').disabled=state.turn!=='X'||!legal.length;
 $('extraUndo').disabled=!history.length;
}
function echoMove(i){return 'Take '+(i%3+1)+' from pile '+(Math.floor(i/3)+1);}
function moveLabel(i){return mode==='echo'?echoMove(i):mode==='circuit'?coordinate(i):'Square '+(i+1);}
function renderEcho(board){
 board.className='echo-board';
 const legal=game().moves(state);
 state.board.forEach((count,p)=>{
  const group=document.createElement('div'),title=document.createElement('strong');
  title.textContent='Pile '+(p+1)+' · '+count+' stones';group.append(title);
  const stones=document.createElement('p');stones.textContent='● '.repeat(count);group.append(stones);
  for(let n=1;n<=3;n++){
   const i=p*3+n-1,b=document.createElement('button');
   b.textContent='Take '+n;b.disabled=state.turn!=='X'||!legal.includes(i);
   if(hint===i)b.className='echo-suggested';
   b.onclick=()=>human(i);group.append(b);
  }
  board.append(group);
 });
 $('extraStatus').textContent=status();
 $('extraScore').textContent=state.last?'Last amount taken: '+state.last:'Choose a pile and amount.';
 $('extraHint').disabled=state.turn!=='X'||!legal.length;
 $('extraUndo').disabled=!history.length;
}
function stop(){if(timer!==null){clearTimeout(timer);timer=null;}}
function queue(){
 stop();if(!mode||state.turn!=='O'||!game().moves(state).length)return;
 timer=setTimeout(()=>{
  timer=null;if(!mode||state.turn!=='O')return;
  const m=best(game(),state,mode==='circuit'?5:9);
  if(m!==null){state=game().apply(state,m);hint=null;render();queue();}
 },300);
}
function human(i){
 if(!mode||state.turn!=='X'||!game().moves(state).includes(i))return;
 history.push(state);state=game().apply(state,i);hint=null;render();queue();
}
function reset(){
 stop();if(!mode)return;
 state=game().initial();history=[];hint=null;render();
}
function undo(){
 stop();if(!history.length)return false;
 state=history.pop();hint=null;render();return true;
}
function find(){
 if(!mode||state.turn!=='X')return 'Wait for KnightWatch.';
 hint=best(game(),state,mode==='circuit'?5:9);
 if(hint===null)return 'No legal move.';
 render();return 'Suggested move: '+moveLabel(hint)+'.';
}
function play(){
 if(!mode||state.turn!=='X')return 'Wait for KnightWatch.';
 if(hint===null)find();
 if(hint===null)return 'No legal move.';
 const m=hint;human(m);return 'Played '+moveLabel(m)+'.';
}
function select(){
 const value=$('gameSelect').value,next=games[value]?value:null;
 stop();mode=next;$('extraPanel').hidden=!mode;
 if(mode){
  for(const el of document.querySelectorAll('section.layout, article')){
   const title=el.querySelector('h2')?.textContent;
   if(el.matches('section.layout')||title==='Chess Roulette control'||title==='Train your evaluator')el.hidden=true;
  }
  $('extraTitle').textContent={tic:'Tic-tac-toe',circuit:'Knight Circuit',orbit:'Orbit Shift',echo:'Echo Forge'}[mode];
  $('extraRules').textContent=mode==='orbit'
   ?'Place X on an empty square. After every placement, the outer ring rotates one step clockwise. Make three in a row after the rotation. If both sides form a line, it is a draw.'
   :mode==='echo'
   ?'Take 1, 2, or 3 stones from one pile. You cannot take the same amount as the previous player. The player who leaves no legal move wins.'
   :mode==='tic'
   ?'You are X. Get three marks in a row to win.'
   :'You are the white knight. Jump in an L shape onto an unused square. Each visited square earns 1 point, and each ★ beacon adds 3. If you cannot jump, your turn passes. Highest score wins when both knights are stuck.';
  reset();
 }
}
$('gameSelect').addEventListener('change',select);
$('extraNew').onclick=reset;$('extraUndo').onclick=undo;
$('extraHint').onclick=()=>{$('extraStatus').textContent=find();};
$('extraPlay').onclick=()=>{$('extraStatus').textContent=play();};
function voiceMove(text){
 if(!mode)return null;
 let i=null,m;
 if(mode==='echo'&&(m=text.match(/^take ([1-3]) from pile ([1-3])$/)))i=(Number(m[2])-1)*3+Number(m[1])-1;
 else if(mode==='circuit'&&(m=text.match(/^(?:move |square )?([a-e][1-5])$/)))i=(Number(m[1][1])-1)*5+m[1].charCodeAt(0)-97;
 else if(mode!=='echo'&&mode!=='circuit'&&(m=text.match(/^(?:move |square |place )?([1-9])$/)))i=Number(m[1])-1;
 if(i===null)return null;
 if(state.turn!=='X'||!game().moves(state).includes(i))return 'That move is unavailable.';
 human(i);return 'Played '+moveLabel(i)+'.';
}
window.KnightExtra={voiceMove,get active(){return !!mode;},get finished(){return !!mode&&!game().moves(state).length;},get canStep(){return !!mode&&state.turn==='X'&&!!game().moves(state).length;},step:play,find,play,undo,context:()=>mode+' board '+state.board.map(p=>p||'-').join('')};
select();

