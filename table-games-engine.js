const clone=s=>structuredClone(s),other=p=>p==='X'?'O':'X';
const die=r=>1+Math.floor(r()*6);
function finish(s,x,o){s.winner=x>o?'X':o>x?'O':null;s.draw=x===o;s.phase='done';}
function rotate(s){s.turn=other(s.turn);}
function global(p,n){return ((p==='X'?0:12)+n)%24;}
function target(s,p,k,roll){
 const n=s.pawns[p][k];let dest=n<0?(roll===6?0:-2):n+roll;
 if(dest<0||dest>27)return null;
 const occupied=(who,i)=>s.pawns[who].some((v,j)=>v>=0&&v<24&&global(who,v)===i&&(who!==p||j!==k));
 if(dest<24){
  const cell=global(p,dest);if(occupied(p,cell)||([0,12].includes(cell)&&occupied(other(p),cell)))return null;
  if([5,17].includes(cell)&&dest+2<24){
   const gate=global(p,dest+2);
   if(!occupied(p,gate)&&(![0,12].includes(gate)||!occupied(other(p),gate)))dest+=2;
  }
 }
 if(dest>=24&&s.pawns[p].some((v,j)=>j!==k&&v===dest))return null;
 return dest;
}
export const knight={
 title:'Knight',
 initial:()=>({pawns:{X:[-1,-1,-1,-1],O:[-1,-1,-1,-1]},turn:'X',phase:'roll',roll:0,winner:null,draw:false,log:'Roll to enter a knight.'}),
 actions(s){
  if(s.phase==='done')return [];
  if(s.phase==='roll')return [{id:'roll',label:'Roll die'}];
  return s.pawns[s.turn].flatMap((n,k)=>target(s,s.turn,k,s.roll)===null?[]:[{id:'p'+k,label:'Move knight '+(k+1)}]);
 },
 apply(state,id,r=Math.random){
  const s=clone(state);if(!this.actions(s).some(a=>a.id===id))throw Error('Illegal action');
  if(id==='roll'){
   s.roll=die(r);s.log=s.turn+' rolled '+s.roll+'.';s.phase='move';
   if(!this.actions(s).length){s.log+=' No legal move.';if(s.roll!==6)rotate(s);s.phase='roll';}return s;
  }
  const p=s.turn,k=Number(id.slice(1)),to=target(s,p,k,s.roll);s.pawns[p][k]=to;
  if(to<24){const cell=global(p,to);if(![0,12].includes(cell))s.pawns[other(p)]=s.pawns[other(p)].map(v=>v>=0&&v<24&&global(other(p),v)===cell?-1:v);}
  s.log=p+' moved knight '+(k+1)+' to '+(to>=24?'finish '+(to-23):'track '+global(p,to))+'.';
  if(s.pawns[p].every(v=>v>=24)){s.winner=p;s.phase='done';return s;}
  if(s.roll!==6)rotate(s);s.phase='roll';return s;
 },
 choose(s){
  if(s.phase==='roll')return 'roll';
  const value=a=>{const to=target(s,s.turn,Number(a.id.slice(1)),s.roll),cell=to<24?global(s.turn,to):-1;
   return to+(cell>=0&&![0,12].includes(cell)&&s.pawns[other(s.turn)].some(v=>v>=0&&v<24&&global(other(s.turn),v)===cell)?20:0);};
  return this.actions(s).sort((a,b)=>value(b)-value(a))[0]?.id;
 },
 view:s=>['Track 0–23. Portals 5 and 17 advance two spaces. Starts 0 and 12 are safe.',
  ...['X','O'].map(p=>(p==='X'?'You':'KnightWatch')+': '+s.pawns[p].map(n=>n<0?'home':n>=24?'finish '+(n-23):'track '+global(p,n)).join(' | ')),
  'Last roll: '+(s.roll||'—')]
};
const labels={f3:'Take 3 from flock',f5:'Take 5 from flock',s2:'Steal 2',s4:'Steal 4',roll:'Roll for pigeons',block:'Block'};
function deck(r){const d=[];for(const [type,n] of Object.entries({f3:12,f5:8,s2:8,s4:6,roll:10,block:6}))for(let i=0;i<n;i++)d.push({type,heart:type!=='block'&&i%2===0});
 for(let i=d.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[d[i],d[j]]=[d[j],d[i]];}return d;}
function refill(s,p){while(s.hands[p].length<3&&s.deck.length){s.hands[p].push(s.deck.pop());if(!s.deck.length&&s.final===null)s.final=2;}}
function endP(s){const already=s.final!==null;
 if(s.hands[s.turn].length===3&&s.hands[s.turn].every(c=>c.type==='block')&&s.deck.length)s.hands[s.turn].pop();
 refill(s,s.turn);if(already&&s.final!==null)s.final--;if(s.final===0){finish(s,s.bench.X,s.bench.O);return;}
 rotate(s);s.played=0;s.heartFirst=false;s.phase='play';}
function resolve(s,c,r){
 const p=s.turn,q=other(p);let type=c.type;
 if(type==='roll'){const n=die(r);type=({1:'f3',2:'s2',3:'f5',4:'s4',5:'flick',6:'flick'})[n];s.log+=' Rolled '+n+'.';}
 let n=0;
 if(type==='f3'||type==='f5'){n=Math.min(type==='f3'?3:5,s.flock,10-s.bench[p]);s.flock-=n;s.bench[p]+=n;}
 if(type==='s2'||type==='s4'){const need=Math.min(type==='s2'?2:4,10-s.bench[p]),stolen=Math.min(need,s.bench[q]),extra=Math.min(need-stolen,s.flock);
  s.bench[q]-=stolen;s.flock-=extra;n=stolen+extra;s.bench[p]+=n;}
 if(type==='flick'){n=r()<0.5?Math.min(1+Math.floor(r()*3),s.bench[q]):0;s.bench[q]-=n;s.flock+=n;s.log+=' Flick returned '+n+' to flock.';}
 else s.log+=' Collected '+n+'.';
 if(s.bench[p]>=10){s.winner=p;s.phase='done';return;}
 s.phase='play';if(s.played>=2||!s.hands[p].some(c=>c.type!=='block'&&c.heart&&s.heartFirst))endP(s);
}
export const pigeons={
 title:'Oh My Pigeons!',
 initial(r=Math.random){const s={turn:'X',phase:'play',bench:{X:3,O:3},flock:30,hands:{X:[],O:[]},deck:deck(r),played:0,heartFirst:false,final:null,pending:null,winner:null,draw:false,log:'Collect 10 pigeons to win.'};refill(s,'X');refill(s,'O');return s;},
 actor:s=>s.phase==='react'?other(s.turn):s.turn,
 actions(s){
  if(s.phase==='done')return [];
  if(s.phase==='react')return [{id:'allow',label:'Allow card'},...s.hands[other(s.turn)].flatMap((c,i)=>c.type==='block'?[{id:'block'+i,label:'Play Block'}]:[])];
  const a=s.hands[s.turn].flatMap((c,i)=>c.type!=='block'&&(s.played===0||(s.played===1&&s.heartFirst&&c.heart))?[{id:'c'+i,label:labels[c.type]+(c.heart?' ♥':'')}]:[]);
  if(s.played>0||!a.length)a.push({id:'end',label:'End turn'});return a;
 },
 apply(state,id,r=Math.random){
  const s=clone(state);if(!this.actions(s).some(a=>a.id===id))throw Error('Illegal action');
  if(s.phase==='react'){
   const c=s.pending;s.pending=null;s.phase='play';
   if(id.startsWith('block')){s.hands[other(s.turn)].splice(Number(id.slice(5)),1);s.log='Block cancelled the card.';
    if(s.played>=2||!s.hands[s.turn].some(c=>c.type!=='block'&&c.heart&&s.heartFirst))endP(s);
   }else resolve(s,c,r);return s;
  }
  if(id==='end'){endP(s);return s;}
  const c=s.hands[s.turn].splice(Number(id.slice(1)),1)[0];s.played++;if(s.played===1)s.heartFirst=c.heart;
  s.log=s.turn+' played '+labels[c.type]+'.';
  if(s.hands[other(s.turn)].some(x=>x.type==='block')){s.pending=c;s.phase='react';}else resolve(s,c,r);return s;
 },
 choose(s){const a=this.actions(s);if(s.phase==='react')return a.find(x=>x.id.startsWith('block'))?.id||'allow';
  const w={f5:5,s4:4,f3:3,s2:2,roll:2};return a.filter(x=>x.id.startsWith('c')).sort((a,b)=>w[s.hands[s.turn][Number(b.id.slice(1))].type]-w[s.hands[s.turn][Number(a.id.slice(1))].type])[0]?.id||'end';},
 view:s=>['You '+s.bench.X+'/10 | KnightWatch '+s.bench.O+'/10 | Flock '+s.flock,
  'Your cards: '+s.hands.X.map(c=>labels[c.type]+(c.heart?' ♥':'')).join(' · '),
  s.phase==='react'?'Waiting: '+labels[s.pending.type]+'. You may block it.':'Cards left in deck: '+s.deck.length]
};

const orth=(i,w,h)=>{const r=Math.floor(i/w),c=i%w;return [[r-1,c],[r+1,c],[r,c-1],[r,c+1]].filter(([a,b])=>a>=0&&a<h&&b>=0&&b<w).map(([a,b])=>a*w+b);};
const grid=(s,w)=>Array.from({length:Math.ceil(s.board.length/w)},(_,r)=>s.board.slice(r*w,r*w+w).map(x=>x||'·').join(' '));
const gridActions=ids=>ids.map(i=>({id:String(i),label:'Square '+(i+1)}));
export const beaconSiege={
 title:'Beacon Siege',
 initial(){const board=Array(16).fill(null);board[0]='X';board[15]='O';return {board,turn:'X',winner:null,draw:false,log:'Claim adjacent squares.'};},
 legal(s,p){return s.board.flatMap((v,i)=>!v&&orth(i,4,4).some(n=>s.board[n]===p)?[i]:[]);},
 actions(s){return s.winner||s.draw?[]:gridActions(this.legal(s,s.turn));},
 points(s,p){let v=0;for(let i=0;i<16;i++)if(s.board[i]===p){v+=1+([5,6,9,10].includes(i)?1:0);for(const j of orth(i,4,4))if(j>i&&s.board[j]===p)v++;}return v;},
 apply(state,id){const s=clone(state),i=Number(id);if(!this.actions(s).some(a=>a.id===id))throw Error('Illegal action');
  s.board[i]=s.turn;s.log=s.turn+' claimed '+(i+1)+'.';rotate(s);
  if(!this.legal(s,s.turn).length){if(this.legal(s,other(s.turn)).length)rotate(s);else finish(s,this.points(s,'X'),this.points(s,'O'));}return s;},
 choose(s){return this.actions(s).sort((a,b)=>this.points(this.apply(s,b.id),s.turn)-this.points(this.apply(s,a.id),s.turn))[0]?.id;},
 view(s){return [...grid(s,4),'Points: You '+this.points(s,'X')+' | KnightWatch '+this.points(s,'O'),'Center squares and same-color edges earn bonus points.'];}
};
export const mirrorRun={
 title:'Mirror Run',
 initial:()=>({pos:{X:10,O:14},dash:{X:true,O:true},turn:'X',plies:0,winner:null,draw:false,log:'Reach the opposite edge.'}),
 actions(s){
  if(s.winner||s.draw)return [];const p=s.turn,start=s.pos[p],out=[];
  for(const n of orth(start,5,5)){
   if(n===s.pos[other(p)])continue;
   out.push({id:'s'+n,label:'Step to '+(n+1)});
   const dr=Math.floor(n/5)-Math.floor(start/5),dc=n%5-start%5;
   const rr=Math.floor(n/5)+dr,cc=n%5+dc,to=rr*5+cc;
   if(s.dash[p]&&rr>=0&&rr<5&&cc>=0&&cc<5&&to!==s.pos[other(p)])out.push({id:'d'+to,label:'Dash to '+(to+1)});
  }return out;
 },
 apply(state,id){const s=clone(state);if(!this.actions(s).some(a=>a.id===id))throw Error('Illegal action');
  const p=s.turn,n=Number(id.slice(1));s.pos[p]=n;if(id[0]==='d')s.dash[p]=false;s.plies++;s.log=p+' moved to '+(n+1)+'.';
  if((p==='X'&&n%5===4)||(p==='O'&&n%5===0))s.winner=p;
  else if(s.plies>=60)s.draw=true;else rotate(s);return s;},
 choose(s){const goal=(p,n)=>p==='X'?n%5:4-n%5;
  return this.actions(s).sort((a,b)=>{const v=x=>goal(s.turn,Number(x.id.slice(1)))-(x.id[0]==='d'?0.2:0);return v(b)-v(a);})[0]?.id;},
 view(s){const b=Array(25).fill(null);b[s.pos.X]='X';b[s.pos.O]='O';return [...grid({board:b},5),'Dash available: You '+(s.dash.X?'yes':'no')+' | KnightWatch '+(s.dash.O?'yes':'no')];}
};
export const runeCircuit={
 title:'Rune Circuit',
 initial:()=>({board:Array(15).fill(false),turn:'X',last:-1,plies:0,winner:null,draw:false,log:'Toggle runes to light your side.'}),
 actions:s=>s.winner||s.draw?[]:gridActions(s.board.flatMap((_,i)=>i!==s.last?[i]:[])),
 points(s,p){return s.board.reduce((v,on,i)=>v+(on&&(p==='X'?i%5<2:i%5>2)?1:0),0);},
 apply(state,id){const s=clone(state),i=Number(id);if(!this.actions(s).some(a=>a.id===id))throw Error('Illegal action');
  for(const n of [i,...orth(i,5,3)])s.board[n]=!s.board[n];
  s.last=i;s.plies++;s.log=s.turn+' toggled '+(i+1)+'.';
  if(s.plies===12)finish(s,this.points(s,'X'),this.points(s,'O'));else rotate(s);return s;},
 choose(s){return this.actions(s).sort((a,b)=>{
  const v=x=>{const n=this.apply(s,x.id);return this.points(n,s.turn)-this.points(n,other(s.turn));};return v(b)-v(a);
 })[0]?.id;},
 view(s){return [...Array.from({length:3},(_,r)=>s.board.slice(r*5,r*5+5).map(v=>v?'●':'○').join(' ')),
 'Left two columns: '+this.points(s,'X')+' | Right two: '+this.points(s,'O')+' | Turns '+s.plies+'/12'];}
};
export const tableGames={knight,pigeons,beaconSiege,mirrorRun,runeCircuit};

