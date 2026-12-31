const $=id=>document.getElementById(id);
const names={chess:'chess',checkers:'checkers','american checkers':'checkers','tic tac toe':'tic','tic-tac-toe':'tic',
 'knight circuit':'circuit','orbit shift':'orbit','echo forge':'echo',knight:'knight','oh my knights':'pigeons','oh my pigeons':'pigeons',
 'beacon siege':'beaconSiege','mirror run':'mirrorRun','rune circuit':'runeCircuit'};
function normalize(s){return s.toLowerCase().replace(/[.!?]+$/,'').trim();}
function recognizes(s){const c=normalize(s);return ['start playing','play game','knightwatch play','knight watch play'].includes(c)||(c.startsWith('play ')&&Object.hasOwn(names,c.slice(5)));}
function command(s){
 const c=normalize(s);if(!recognizes(c))return null;
 if(c.startsWith('play ')&&Object.hasOwn(names,c.slice(5))){
  $('gameSelect').value=names[c.slice(5)];
 }
 if($('gameSelect').value==='chess')$('chessOpponent').checked=true;
 $('gameSelect').dispatchEvent(new Event('change'));
 return $('gameSelect').value==='chess'?'You play White. I will play Black.':'The game is ready. Make your move and I will respond.';
}
window.KnightAutomation={command,recognizes};
