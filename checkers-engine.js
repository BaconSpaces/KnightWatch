// American checkers: mandatory captures, complete jump sequences, crowning ends a turn.
export const initial=()=>Array.from({length:64},(_,i)=>{
 const r=i>>3,c=i%8;
 return (r+c)%2===1?(r<3?'b':r>4?'r':null):null;
});
const side=p=>p?p.toLowerCase():null;
function dirs(p){return p===p.toUpperCase()?[-1,1]:p==='r'?[-1]:[1];}
function inside(r,c){return r>=0&&r<8&&c>=0&&c<8;}
function crowned(p,r){return p==='r'&&r===0?'R':p==='b'&&r===7?'B':p;}
function jumps(board,from,p,path,taken){
 const r=from>>3,c=from%8,out=[];
 for(const dr of dirs(p))for(const dc of [-1,1]){
  const rr=r+dr*2,cc=c+dc*2,mid=(r+dr)*8+c+dc,to=rr*8+cc;
  if(!inside(rr,cc)||!board[mid]||side(board[mid])===side(p)||board[to])continue;
  const b=[...board];b[from]=null;b[mid]=null;b[to]=crowned(p,rr);
  const next=[...path,to],caps=[...taken,mid];
  if(b[to]!==p)out.push({path:next,captured:caps});
  else out.push(...jumps(b,to,p,next,caps));
 }
 return out.length?out:taken.length?[{path,captured:taken}]:[];
}
export function moves(board,turn){
 let captures=[],simple=[];
 for(let i=0;i<64;i++){
  const p=board[i];if(side(p)!==turn)continue;
  captures.push(...jumps(board,i,p,[i],[]));
  const r=i>>3,c=i%8;
  for(const dr of dirs(p))for(const dc of [-1,1]){
   const rr=r+dr,cc=c+dc;if(inside(rr,cc)&&!board[rr*8+cc])simple.push({path:[i,rr*8+cc],captured:[]});
  }
 }
 return captures.length?captures:simple;
}
export function apply(board,m){
 const b=[...board],from=m.path[0],to=m.path.at(-1),p=b[from];
 b[from]=null;for(const c of m.captured)b[c]=null;b[to]=crowned(p,to>>3);return b;
}
const other=t=>t==='r'?'b':'r';
function evaluate(b,t){
 let v=0;for(let i=0;i<64;i++){const p=b[i];if(!p)continue;
  const s=side(p),king=p!==p.toLowerCase(),r=i>>3,c=i%8;
  const n=king?1.8:1+(s==='r'?7-r:r)*0.035;
  v+=(s===t?1:-1)*(n+(c>1&&c<6?0.025:0));
 }return v;
}
export function bestMove(board,turn,depth=4,alpha=-Infinity,beta=Infinity){
 const legal=moves(board,turn);if(!legal.length)return {value:-100-depth,move:null};
 if(depth===0)return {value:evaluate(board,turn),move:null};
 let value=-Infinity,move=null;
 for(const m of legal){
  const v=-bestMove(apply(board,m),other(turn),depth-1,-beta,-alpha).value;
  if(v>value){value=v;move=m;}alpha=Math.max(alpha,v);if(alpha>=beta)break;
 }return {value,move};
}
export const squareName=i=>String.fromCharCode(97+i%8)+(8-(i>>3));
