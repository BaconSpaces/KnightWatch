import {Chess} from './chess.js';
export const defaults=[3,0.3,0.3,0.2,0.15];
const value={p:1,n:3.2,b:3.3,r:5,q:9,k:0};
export function features(game){
  let material=0,center=0,advance=0,bishops=0,king=0;
  for(const row of game.board())for(const p of row){
    if(!p)continue;
    const sign=p.color==='w'?1:-1, file=p.square.charCodeAt(0)-97, rank=Number(p.square[1])-1;
    const central=3.5-(Math.abs(file-3.5)+Math.abs(rank-3.5))/2;
    material+=sign*value[p.type];
    if(p.type==='k')king-=sign*central;
    else center+=sign*central;
    if(p.type==='p')advance+=sign*(p.color==='w'?rank-1:6-rank);
    if(p.type==='b')bishops+=sign;
  }
  return [material/10,center/10,advance/8,bishops/2,king/4];
}
export function score(game,w){return features(game).reduce((a,v,i)=>a+v*w[i],0);}
export function validWeights(w){return Array.isArray(w)&&w.length===5&&w.every(v=>Number.isFinite(v)&&Math.abs(v)<=20);}
export function search(game,w,depth=2,roulette=false,alpha=-Infinity,beta=Infinity){
  const sign=game.turn()==='w'?1:-1;
  if(depth===0)return {value:game.isCheck()&&game.isCheckmate()?-10000:sign*score(game,w),move:null};
  const moves=game.moves({verbose:true});
  if(!moves.length)return {value:game.isCheck()?-10000:0,move:null};
  if(game.isDraw())return {value:0,move:null};
  moves.sort((a,b)=>(value[b.captured]||0)-(value[a.captured]||0));
  let best=-Infinity,move=null;
  for(const m of moves){
    const risk=roulette&&m.piece!=='k'?(value[m.piece]||0)*w[0]/60:0;
    game.move(m);
    const child=search(game,w,depth-1,roulette,-beta-risk,-alpha-risk);
    // Approximation only. Penalize loss of the moved piece on a 1-in-6 roll.
    const v=-child.value-risk;
    game.undo();
    if(v>best){best=v;move={from:m.from,to:m.to,promotion:m.promotion,san:m.san};}
    alpha=Math.max(alpha,v);if(alpha>=beta)break;
  }
  return {value:best,move};
}
export function trainGame(weights){
  const g=new Chess(),w=[...weights],rate=0.015;
  for(let ply=0;ply<80;ply++){
    if(g.isGameOver())break;
    const x=features(g),v=Math.tanh(x.reduce((a,t,i)=>a+t*w[i],0));
    const moves=g.moves({verbose:true});
    let selected;
    if(Math.random()<0.25)selected=moves[Math.floor(Math.random()*moves.length)];
    else {
      const sign=g.turn()==='w'?1:-1;
      let best=-Infinity;
      for(const m of moves){
        g.move(m);
        const s=g.isCheckmate()?100:sign*score(g,w);
        g.undo();
        const noisy=s+Math.random()*0.03;
        if(noisy>best){best=noisy;selected=m;}
      }
    }
    g.move(selected);
    const terminal=g.isGameOver()||ply===79;
    const target=g.isCheckmate()?(g.turn()==='w'?-1:1):terminal?0:Math.tanh(score(g,w));
    for(let i=0;i<w.length;i++)w[i]=Math.max(-20,Math.min(20,w[i]+rate*(target-v)*(1-v*v)*x[i]));
  }
  return w;
}
