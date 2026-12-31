import {trainGame,validWeights,search} from './engine.js';
import {Chess} from './chess.js';
self.onmessage=({data})=>{
  if(!validWeights(data.weights))return self.postMessage({error:'Invalid weights'});
  if(data.type==='analyze'){
    try{const g=new Chess(data.fen);return self.postMessage({result:search(g,data.weights,Math.max(1,Math.min(3,data.depth)),data.roulette===true)});}
    catch(e){return self.postMessage({error:e.message});}
  }
  let w=data.weights;
  const games=Math.max(1,Math.min(50,Number(data.games)||5));
  try{
    for(let i=0;i<games;i++){w=trainGame(w);self.postMessage({progress:i+1,games,weights:w});}
    self.postMessage({done:true,weights:w});
  }catch(e){self.postMessage({error:e.message});}
};
