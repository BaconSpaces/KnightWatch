const $=id=>document.getElementById(id);
let running=false,generation=0,timer=null;
const names={chess:'chess',checkers:'checkers','american checkers':'checkers','tic tac toe':'tic','tic-tac-toe':'tic',
 'knight circuit':'circuit','orbit shift':'orbit','echo forge':'echo',knight:'knight','oh my pigeons':'pigeons',
 'beacon siege':'beaconSiege','mirror run':'mirrorRun','rune circuit':'runeCircuit'};
const startWords=['start playing','start autoplay','autoplay','play game','knightwatch play','knight watch play'];
const stopWords=['stop playing','stop autoplay','stop game'];
function normalize(s){return s.toLowerCase().replace(/[.!?]+$/,'').trim();}
function recognizes(s){const c=normalize(s);return startWords.includes(c)||stopWords.includes(c)||(c.startsWith('play ')&&Object.hasOwn(names,c.slice(5)));}
function stop(){running=false;generation++;clearTimeout(timer);$('autoStatus').textContent='Autoplay stopped.';$('autoStart').disabled=false;$('autoStop').disabled=true;}
function schedule(g){timer=setTimeout(()=>void tick(g),850);}
async function tick(g){
 if(!running||g!==generation)return;
 const valid=()=>running&&g===generation;
 try{
  const mode=$('gameSelect').value;
  let api=mode==='chess'?window.KnightChess:mode==='checkers'?window.KnightCheckers:
   window.KnightExtra?.active?window.KnightExtra:window.KnightTables;
  if(!api)throw Error('Game controls unavailable.');
  if(api.finished){stop();$('autoStatus').textContent='Game finished.';return;}
  if(api.canStep!==false)await api.step?.(valid);
  if(valid())schedule(g);
 }catch(e){if(valid()){stop();$('autoStatus').textContent=e.message;}}
}
function start(){
 if(running)return 'Autoplay is already running.';
 running=true;const g=++generation;$('autoStart').disabled=true;$('autoStop').disabled=false;
 $('autoStatus').textContent='KnightWatch is playing both sides of the local game.';schedule(g);
 return 'KnightWatch is playing the selected game.';
}
function command(s){
 const c=normalize(s);
 if(startWords.includes(c))return start();
 if(stopWords.includes(c)){stop();return 'Autoplay stopped.';}
 if(c.startsWith('play ')&&Object.hasOwn(names,c.slice(5))){
  const value=names[c.slice(5)];stop();$('gameSelect').value=value;
  $('gameSelect').dispatchEvent(new Event('change'));return start();
 }
 return null;
}
$('autoStart').onclick=start;$('autoStop').onclick=stop;
$('gameSelect').addEventListener('change',stop);
window.KnightAutomation={start,stop,command,recognizes};

