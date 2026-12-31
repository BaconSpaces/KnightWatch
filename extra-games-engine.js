export const tic={
 initial:()=>({board:Array(9).fill(null),turn:'X',winner:null,draw:false}),
 moves:s=>s.winner||s.draw?[]:s.board.flatMap((p,i)=>p?[]:[i]),
 apply(s,i){
  if(!this.moves(s).includes(i))throw Error('Illegal move');
  const board=[...s.board];board[i]=s.turn;
  const lines=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
  const winner=lines.some(l=>l.every(n=>board[n]===s.turn))?s.turn:null;
  return {board,turn:s.turn==='X'?'O':'X',winner,draw:!winner&&board.every(Boolean)};
 },
 score:s=>s.winner==='X'?1:s.winner==='O'?-1:0
};
const beacons=new Set([2,10,12,14,22]);
export const beacon=i=>beacons.has(i);
const jumps=Array.from({length:25},(_,i)=>{
 const r=Math.floor(i/5),c=i%5,out=[];
 for(const [dr,dc] of [[1,2],[1,-2],[-1,2],[-1,-2],[2,1],[2,-1],[-2,1],[-2,-1]]){
  const a=r+dr,b=c+dc;if(a>=0&&a<5&&b>=0&&b<5)out.push(a*5+b);
 }return out;
});
function available(s,p){return jumps[s.knights[p]].filter(i=>!s.board[i]);}
function points(s,p){return s.board.reduce((n,x,i)=>n+(x===p?1+(beacon(i)?3:0):0),0);}
export const circuit={
 initial(){const board=Array(25).fill(null);board[0]='X';board[24]='O';return {board,knights:{X:0,O:24},turn:'X',winner:null,draw:false};},
 moves:s=>s.winner||s.draw?[]:available(s,s.turn),
 apply(s,i){
  if(!this.moves(s).includes(i))throw Error('Illegal move');
  const board=[...s.board],knights={...s.knights,[s.turn]:i};board[i]=s.turn;
  const other=s.turn==='X'?'O':'X',next={board,knights,turn:other,winner:null,draw:false};
  if(!available(next,other).length){
   if(available(next,s.turn).length)next.turn=s.turn;
   else{const d=points(next,'X')-points(next,'O');next.winner=d>0?'X':d<0?'O':null;next.draw=d===0;}
  }
  return next;
 },
 points,
 score:s=>points(s,'X')-points(s,'O'),
 mobility:s=>available(s,'X').length-available(s,'O').length
};
export function best(game,state,depth){
 if(game===echo)return echoChoice(state);
 const maximizing=state.turn==='X';
 function search(s,d,alpha,beta){
  const moves=game.moves(s);
  if(!moves.length)return game===tic?(s.winner==='X'?100+d:s.winner==='O'?-100-d:0):game.score(s);
  if(d===0)return game===tic?0:game.score(s)+game.mobility(s)*0.35;
  const max=s.turn==='X';let v=max?-Infinity:Infinity;
  for(const m of moves){
   const n=search(game.apply(s,m),d-1,alpha,beta);
   if(max){v=Math.max(v,n);alpha=Math.max(alpha,v);}else{v=Math.min(v,n);beta=Math.min(beta,v);}
   if(beta<=alpha)break;
  }return v;
 }
 let chosen=null,value=maximizing?-Infinity:Infinity;
 for(const m of game.moves(state)){
  const v=search(game.apply(state,m),depth-1,-Infinity,Infinity);
  if(maximizing?v>value:v<value){value=v;chosen=m;}
 }
 return chosen;
}


const lines3=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
const ring=[0,1,2,5,8,7,6,3];
export const orbit={
 initial:()=>({board:Array(9).fill(null),turn:'X',winner:null,draw:false}),
 moves:s=>s.winner||s.draw?[]:s.board.flatMap((p,i)=>p?[]:[i]),
 apply(s,i){
  if(!this.moves(s).includes(i))throw Error('Illegal move');
  const board=[...s.board];board[i]=s.turn;
  const old=ring.map(n=>board[n]);
  ring.forEach((n,k)=>{board[ring[(k+1)%8]]=old[k];});
  const wins=['X','O'].filter(p=>lines3.some(l=>l.every(n=>board[n]===p)));
  const winner=wins.length===1?wins[0]:null;
  return {board,turn:s.turn==='X'?'O':'X',winner,draw:wins.length===2||(!winner&&board.every(Boolean))};
 },
 score:s=>s.winner==='X'?100:s.winner==='O'?-100:0,
 mobility:()=>0
};
export const echo={
 initial:()=>({board:[7,5,3],last:0,turn:'X',winner:null,draw:false}),
 moves(s){
  if(s.winner)return [];
  const out=[];
  for(let p=0;p<3;p++)for(let n=1;n<=3;n++)if(n<=s.board[p]&&n!==s.last)out.push(p*3+n-1);
  return out;
 },
 apply(s,i){
  if(!this.moves(s).includes(i))throw Error('Illegal move');
  const p=Math.floor(i/3),n=i%3+1,board=[...s.board];board[p]-=n;
  const next={board,last:n,turn:s.turn==='X'?'O':'X',winner:null,draw:false};
  if(!this.moves(next).length)next.winner=s.turn;
  return next;
 },
 score:s=>s.winner==='X'?100:s.winner==='O'?-100:0,
 mobility:()=>0
};


const echoMemo=new Map();
function echoChoice(s){
 function solve(pos){
  if(pos.winner)return {value:echo.score(pos),move:null};
  const key=pos.board.join(',')+'|'+pos.last+'|'+pos.turn;
  if(echoMemo.has(key))return echoMemo.get(key);
  const max=pos.turn==='X';let value=max?-Infinity:Infinity,move=null;
  for(const m of echo.moves(pos)){
   const v=solve(echo.apply(pos,m)).value;
   if(max?v>value:v<value){value=v;move=m;}
  }
  const result={value,move};echoMemo.set(key,result);return result;
 }
 return solve(s).move;
}

