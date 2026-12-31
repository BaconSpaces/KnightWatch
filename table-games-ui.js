import {tableGames} from './table-games-engine.js';
const $=id=>document.getElementById(id);
let mode=null,state=null,history=[],timer=null;
const game=()=>tableGames[mode];
const actor=()=>game().actor?.(state)||state.turn;
const done=()=>!!(state?.winner||state?.draw);
function renderBoard(){
 const el=$('tableBoard');el.replaceChildren();
 const size={knight:[8,24],beaconSiege:[4,16],mirrorRun:[5,25],runeCircuit:[5,15]}[mode];
 el.hidden=!size;if(!size)return;
 const [width,count]=size;el.className='table-board';el.style.setProperty('--columns',width);
 const legal=new Set(game().actions(state).map(a=>a.id));
 for(let i=0;i<count;i++){
  const b=document.createElement('button');b.type='button';b.className='table-tile';
  let label=String(i+1),action=String(i),canClick=false;
  if(mode==='knight'){
   const pieces=['X','O'].flatMap(p=>state.pawns[p].flatMap((n,k)=>n>=0&&n<24&&((p==='X'?0:12)+n)%24===i?[p+(k+1)]:[]));
   label=i+ (pieces.length?' '+pieces.join(' '):'');
   if([5,17].includes(i))b.classList.add('portal');
   if([0,12].includes(i))b.classList.add('safe');
  }else if(mode==='mirrorRun'){
   label=(i+1)+(state.pos.X===i?' X':state.pos.O===i?' O':'');
  }else{
   const v=state.board[i];label=(i+1)+(mode==='runeCircuit'?(v?' ●':' ○'):(v?' '+v:''));
   canClick=true;
   if(v==='X'||(mode==='runeCircuit'&&v))b.classList.add('tile-x');
   if(v==='O')b.classList.add('tile-o');
  }
  b.textContent=label;b.disabled=!(canClick&&!done()&&actor()==='X'&&legal.has(action));
  b.setAttribute('aria-label','Square '+label);
  if(!b.disabled)b.onclick=()=>human(action);
  el.append(b);
 }
}
function render(){
 if(!mode)return;
 renderBoard();
 const lines=game().view(state);
 $('tableView').textContent=lines.join('\n');
 $('tableStatus').textContent=done()?(state.draw?'Draw.':state.winner==='X'?'You win!':'KnightWatch wins.'):
  (actor()==='X'?'Your turn.':'KnightWatch is playing.')+' '+(state.log||'');
 const area=$('tableActions');area.replaceChildren();
 if(!done()&&actor()==='X')for(const a of game().actions(state)){
  const b=document.createElement('button');b.textContent=a.label;b.onclick=()=>human(a.id);area.append(b);
 }
 $('tableUndo').disabled=!history.length;
 $('tableHint').disabled=done()||actor()!=='X';
 $('tablePlay').disabled=done()||actor()!=='X';
}
function stop(){if(timer!==null){clearTimeout(timer);timer=null;}}
function apply(id){
 state=game().apply(state,id);render();queue();
}
function queue(){
 stop();if(!mode||done()||actor()!=='O')return;
 timer=setTimeout(()=>{timer=null;if(mode&&!done()&&actor()==='O'){const id=game().choose(state);if(id!=null)apply(id);}},650);
}
function human(id){
 if(!mode||done()||actor()!=='X'||!game().actions(state).some(a=>a.id===id))return false;
 history.push(structuredClone(state));apply(id);return true;
}
function reset(){stop();if(!mode)return;state=game().initial();history=[];render();queue();}
function undo(){
 stop();if(!history.length){queue();return false;}
 state=history.pop();render();queue();return true;
}
function find(){
 if(!mode||done()||actor()!=='X')return 'Wait for your turn.';
 const id=game().choose(state),a=game().actions(state).find(x=>x.id===id);
 return a?'Suggested action: '+a.label+'.':'No action available.';
}
function play(){if(!mode||done()||actor()!=='X')return 'Wait for your turn.';
 const id=game().choose(state),a=game().actions(state).find(x=>x.id===id);
 return a&&human(id)?'Played: '+a.label+'.':'No action available.';
}
function select(){
 const value=$('gameSelect').value;stop();mode=Object.hasOwn(tableGames,value)?value:null;
 $('tablePanel').hidden=!mode;
 if(mode){
  for(const el of document.querySelectorAll('section.layout, article')){
   const title=el.querySelector('h2')?.textContent;
   if(el.matches('section.layout')||title==='Chess Roulette control'||title==='Train your evaluator')el.hidden=true;
  }
  $('tableTitle').textContent=game().title;
  $('tableRules').textContent={
   knight:'Roll 6 to enter a knight. Move four knights around the track into exact finish spaces. Land on rivals to send them home. A 6 gives another turn. Portals advance two spaces when clear.',
   pigeons:'Collect 10 pigeons. Play a card each turn. Two heart cards can be played together. Block can cancel an opponent’s card. Roll cards can knock pigeons back into the flock. When the deck ends, each player gets one more turn.',
   beaconSiege:'Claim empty squares next to your own. Each square scores one, center squares add one, and each adjacent pair of your squares adds one. Highest score wins.',
   mirrorRun:'Move to the opposite edge with single orthogonal steps. Each player can dash two squares once. First to the opposite edge wins.',
   runeCircuit:'Toggle a rune and its orthogonal neighbors. You score lit runes in the left two columns, KnightWatch in the right two. The center is neutral. After 12 turns, highest score wins.'
  }[mode];reset();
 }
}
$('gameSelect').addEventListener('change',select);
$('tableNew').onclick=reset;$('tableUndo').onclick=undo;
$('tableHint').onclick=()=>{$('tableStatus').textContent=find();};
$('tablePlay').onclick=()=>{$('tableStatus').textContent=play();};
function voiceMove(text){
 if(!mode||done()||actor()!=='X')return null;
 const normalize=s=>s.toLowerCase().replace(/[♥]/g,'').trim();
 const aliases={roll:'roll die',allow:'allow card',block:'play block',end:'end turn'};
 const phrase=aliases[text]||text;
 const a=game().actions(state).find(a=>normalize(a.label)===phrase||
  (a.label.startsWith('Square ')&&phrase==='square '+a.label.slice(7)));
 if(!a)return null;
 human(a.id);return 'Played '+a.label+'.';
}
window.KnightTables={voiceMove,get active(){return !!mode;},get finished(){return !!mode&&done();},get canStep(){return !!mode&&!done()&&actor()==='X';},find,play,undo,step:play,
 context:()=>mode+' '+game().view(state).join(' ')};
select();

