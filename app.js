import {Chess} from './chess.js';
import {defaults,validWeights} from './engine.js';
const $=id=>document.getElementById(id);
const symbols={w:{k:'♔',q:'♕',r:'♖',b:'♗',n:'♘',p:'♙'},b:{k:'♚',q:'♛',r:'♜',b:'♝',n:'♞',p:'♟'}};
let replyWorker=null,replyTimer=null,replyGeneration=0;
let game=new Chess(),selected=null,flipped=false,draft=null,hint=null,analysisWorker=null,trainingWorker=null,weights=[...defaults],audio=null;
try{const w=JSON.parse(localStorage.getItem('chess-trainer-weights'));if(validWeights(w))weights=w;}catch{}
function save(){localStorage.setItem('chess-trainer-weights',JSON.stringify(weights));}
function invalidate(){hint=null;if(analysisWorker){analysisWorker.terminate();analysisWorker=null;}$('analysis').textContent='Find a move for the current position.';}
function squares(){
  const a=[];for(let r=8;r>=1;r--)for(let f=0;f<8;f++)a.push(String.fromCharCode(97+f)+r);
  return flipped?a.reverse():a;
}
function boardMap(){const m={};for(const row of game.board())for(const p of row)if(p)m[p.square]=p.color+p.type;return m;}
function render(){
  const board=$('board');board.replaceChildren();
  const map=draft||boardMap();
  const legal=selected&&!draft?game.moves({square:selected,verbose:true}).map(m=>m.to):[];
  for(const sq of squares()){
    const b=document.createElement('button'),code=map[sq];
    b.className='sq '+(((sq.charCodeAt(0)-97+Number(sq[1]))%2===0)?'light':'dark')+(selected===sq?' selected':'')+(legal.includes(sq)?' legal':'')+(code?.[0]==='w'?' whitepiece':'');
    b.textContent=code?symbols[code[0]][code[1]]:'';
    b.title=sq+(code?' '+code:'');b.setAttribute('aria-label',b.title);
    b.onclick=()=>square(sq);board.append(b);
  }
  $('turn').textContent=draft?'Editing position':game.isCheckmate()?'Checkmate':game.isDraw()?'Draw':(game.turn()==='w'?'White':'Black')+' to move'+(game.isCheck()?' · Check':'');
  if(!draft)$('fen').value=game.fen();
  $('apply').disabled=!hint||!!draft||opponentTurn();
  $('chessOpponentStatus').textContent=draft?'Finish editing to continue.':!$('chessOpponent').checked?'Practice mode. You can move both sides.':game.isGameOver()?'Game finished. Start a new board to play again.':game.turn()==='w'?'You play White. KnightWatch plays Black.':'KnightWatch is thinking…';
}

function opponentTurn(){return $('chessOpponent').checked&&!draft&&game.turn()==='b'&&!game.isGameOver();}
function cancelChessReply(){
  replyGeneration++;clearTimeout(replyTimer);replyTimer=null;
  replyWorker?.terminate();replyWorker=null;
}
function queueChessReply(){
  cancelChessReply();
  if(!opponentTurn()||$('gameSelect').value!=='chess')return;
  const generation=replyGeneration,fen=game.fen();
  replyTimer=setTimeout(()=>{
    if(generation!==replyGeneration)return;
    replyWorker=new Worker('/worker.js',{type:'module'});
    const worker=replyWorker;
    const fail=()=>{
      if(generation!==replyGeneration)return;
      worker.terminate();replyWorker=null;
      $('chessOpponentStatus').textContent='KnightWatch could not move. Toggle the opponent off and on to retry.';
    };
    worker.onerror=fail;
    worker.onmessage=({data})=>{
      if(generation!==replyGeneration)return;
      if(data.error||!data.result?.move){fail();return;}
      worker.terminate();replyWorker=null;
      if(!opponentTurn()||game.fen()!==fen||$('gameSelect').value!=='chess')return;
      try{game.move(data.result.move);selected=null;invalidate();render();}
      catch{fail();}
    };
    worker.postMessage({type:'analyze',fen,weights,depth:Number($('depth').value),roulette:$('mode').value==='roulette'});
  },250);
}
$('chessOpponent').onchange=()=>{selected=null;queueChessReply();render();};
$('gameSelect').addEventListener('change',()=>{queueChessReply();render();});

function square(sq){
  if(draft){const p=$('piece').value;if(p)draft[sq]=p;else delete draft[sq];render();return;}
  if(opponentTurn())return;
  if(selected){
    const moves=game.moves({square:selected,verbose:true}).filter(m=>m.to===sq);
    if(moves.length){
      const promotion=moves.find(m=>m.promotion==='q')||moves[0];
      game.move(promotion);selected=null;invalidate();render();queueChessReply();return;
    }
  }
  selected=game.get(sq)?.color===game.turn()?sq:null;render();
}
function loadFen(fen){
  try{const next=new Chess(fen);game=next;draft=null;selected=null;$('edit').checked=false;invalidate();render();queueChessReply();}
  catch(e){$('analysis').textContent='Invalid FEN: '+e.message;}
}
$('reset').onclick=()=>loadFen(new Chess().fen());
$('undo').onclick=()=>{
  if(draft)return;
  cancelChessReply();
  const undone=game.undo();
  if(undone&&$('chessOpponent').checked&&game.turn()==='b')game.undo();
  selected=null;invalidate();render();
};
$('flip').onclick=()=>{flipped=!flipped;render();};
$('load').onclick=()=>loadFen($('fen').value.trim());
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText(game.fen());$('analysis').textContent='FEN copied.';}catch{$('fen').select();}};
for(const color of ['w','b'])for(const type of ['k','q','r','b','n','p']){
  const o=document.createElement('option');o.value=color+type;o.textContent=(color==='w'?'White ':'Black ')+type.toUpperCase()+' '+symbols[color][type];$('piece').append(o);
}
$('edit').onchange=()=>{
  cancelChessReply();selected=null;invalidate();
  if($('edit').checked){draft=boardMap();$('side').value=game.turn();}
  else draft=null;
  render();
};
$('finish').onclick=()=>{
  if(!draft)return;
  const rows=[];
  for(let r=8;r>=1;r--){
    let s='',empty=0;
    for(let f=0;f<8;f++){
      const p=draft[String.fromCharCode(97+f)+r];
      if(!p){empty++;continue;}
      if(empty){s+=empty;empty=0;}
      s+=p[0]==='w'?p[1].toUpperCase():p[1];
    }
    if(empty)s+=empty;rows.push(s);
  }
  loadFen(rows.join('/')+' '+$('side').value+' - - 0 1');
};
$('hint').onclick=()=>{
  if(draft)return;
  if(analysisWorker)analysisWorker.terminate();
  analysisWorker=new Worker('/worker.js',{type:'module'});$('analysis').textContent='Analyzing…';hint=null;render();
  analysisWorker.onmessage=({data})=>{
    analysisWorker.terminate();analysisWorker=null;
    if(data.error){$('analysis').textContent=data.error;return;}
    hint=data.result.move;
    if(!hint){$('analysis').textContent='No move available.';render();return;}
    const names={p:'pawn',n:'knight',b:'bishop',r:'rook',q:'queen',k:'king'};
    const piece=game.get(hint.from);
    $('analysis').textContent='Suggested move '+hint.san+'\nMove the '+names[piece.type]+' from '+hint.from+' to '+hint.to+'.'+($('mode').value==='roulette'?' Roulette risk estimate applied.':'');
    if($('voiceReplies').checked)void speakText($('analysis').textContent);
    render();
  };
  analysisWorker.onerror=()=>{$('analysis').textContent='Analysis failed.';analysisWorker?.terminate();analysisWorker=null;};
  analysisWorker.postMessage({type:'analyze',fen:game.fen(),weights,depth:Number($('depth').value),roulette:$('mode').value==='roulette'});
};
$('apply').onclick=()=>{if(hint&&!draft&&!opponentTurn()){game.move(hint);selected=null;invalidate();render();queueChessReply();}};
$('mode').onchange=$('depth').onchange=()=>{invalidate();render();};
$('train').onclick=()=>{
  if(trainingWorker)return;
  trainingWorker=new Worker('/worker.js',{type:'module'});
  $('training').textContent='Training locally…';$('train').disabled=true;
  trainingWorker.onmessage=({data})=>{
    if(data.error){$('training').textContent=data.error;endTraining();return;}
    if(data.weights&&validWeights(data.weights)){weights=data.weights;save();}
    if(data.progress)$('training').textContent='Completed '+data.progress+'/'+data.games+' games.';
    if(data.done){$('training').textContent='Training finished.';endTraining();invalidate();render();}
  };
  trainingWorker.onerror=()=>{$('training').textContent='Training failed.';endTraining();};
  trainingWorker.postMessage({type:'train',games:Number($('games').value),weights});
};
function endTraining(){trainingWorker?.terminate();trainingWorker=null;$('train').disabled=false;}
$('cancel').onclick=()=>{if(trainingWorker){endTraining();$('training').textContent='Training stopped. Completed games were saved.';}};
$('export').onclick=()=>{
  const url=URL.createObjectURL(new Blob([JSON.stringify({version:1,weights})],{type:'application/json'}));
  const a=document.createElement('a');a.href=url;a.download='chess-weights.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
};
$('import').onclick=()=>$('file').click();
$('file').onchange=async()=>{
  try{
    if(trainingWorker)throw Error('Stop training first.');
    const f=$('file').files[0];if(!f)return;if(f.size>10000)throw Error('File too large.');
    const s=JSON.parse(await f.text());if(s.version!==1||!validWeights(s.weights))throw Error('Invalid weights.');
    if(confirm('Replace current evaluator weights?')){weights=s.weights;save();invalidate();render();$('training').textContent='Weights imported.';}
  }catch(e){$('training').textContent=e.message;}finally{$('file').value='';}
};
const vjs=window.videojs('replyAudio',{controls:true,preload:'auto',width:340,height:48,html5:{vhs:{overrideNative:false}}});
let audioUrl='';
const audioPlayer={
 get src(){return audioUrl;},
 set src(url){audioUrl=url;vjs.src({src:url,type:'audio/wav'});},
 get hidden(){return $('audioContainer').hidden;},
 set hidden(value){$('audioContainer').hidden=value;},
 onended:null,onerror:null,
 play(){return vjs.play();},pause(){vjs.pause();},
 removeAttribute(){vjs.reset();audioUrl='';}
};
vjs.on('ended',()=>audioPlayer.onended?.());
vjs.on('error',()=>audioPlayer.onerror?.());
const voiceToken=document.querySelector('meta[name="voice-token"]').content;
function logVoice(event,detail=''){
  void fetch('/api/voice-log',{method:'POST',headers:{'Content-Type':'application/json','X-Voice-Token':voiceToken},body:JSON.stringify({event,detail:String(detail).slice(0,300)})}).catch(()=>{});
}
async function speakText(text){
  $('speak').disabled=true;
  if(audio){audio.pause();audio.removeAttribute('src');audio.hidden=true;audio=null;}
  try{
    const r=await fetch('/api/speak',{method:'POST',headers:{'Content-Type':'application/json','X-Voice-Token':voiceToken},body:JSON.stringify({text:text.slice(0,500)})});
    if(!r.ok)throw Error((await r.json()).error||'Speech failed');
    const source=r.headers.get('X-Voice-Source');
    if(source)$('voiceStatus').textContent='Playing '+source+' through Video.js.';
    const url=URL.createObjectURL(await r.blob());
    if(audio){audio.pause();if(audio.src.startsWith('blob:'))URL.revokeObjectURL(audio.src);}
    audio=audioPlayer;audio.hidden=false;audio.src=url;
    try{await audio.play();logVoice('playback','Started');}catch(e){logVoice('browser-error',e.message);$('voiceStatus').textContent='Reply ready. Press play in the audio player.';}
  }catch(e){$('voiceStatus').textContent=e.message;}
  finally{$('speak').disabled=false;}
}
$('speak').onclick=()=>{
  if(!hint){$('training').textContent='Find a move before speaking.';return;}
  void speakText($('analysis').textContent);
};
async function request(route,data,type='application/json'){
  const r=await fetch('/api/'+route,{method:'POST',headers:{'Content-Type':type,'X-Voice-Token':voiceToken},body:type==='application/json'?JSON.stringify(data):data});
  const j=await r.json();if(!r.ok)throw Error(j.error||'Request failed');return j;
}
let corners=[];
try{const c=JSON.parse(localStorage.getItem('chess-corners'));if(Array.isArray(c)&&c.length===4&&c.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)))corners=c;}catch{}
const cornerNames=['a8','h8','h1','a1'];
function calStatus(){
  $('calStatus').textContent=corners.length===4?'Calibration ready.': 'Next square: '+cornerNames[corners.length]+'.';
  $('sendMove').disabled=corners.length!==4;
  $('calibrate').disabled=corners.length===4;
}
$('calibrate').onclick=async()=>{
  if(corners.length>=4)return;
  const sq=cornerNames[corners.length];$('calibrate').disabled=true;
  $('calStatus').textContent='Switch to Chess Roulette, hover '+sq+' and press F6 within 60 seconds.';
  try{const p=await request('mouse',{op:'capture'});corners.push({x:p.x,y:p.y});if(corners.length===4)localStorage.setItem('chess-corners',JSON.stringify(corners));}
  catch(e){$('voiceStatus').textContent=e.message;}
  finally{calStatus();}
};
$('clearCal').onclick=()=>{corners=[];localStorage.removeItem('chess-corners');calStatus();};
// Project a square center onto the four calibrated screen points.
function project(sq){
  const uv=[[0,0],[1,0],[1,1],[0,1]],a=[];
  for(let i=0;i<4;i++){
    const [u,v]=uv[i],{x,y}=corners[i];
    a.push([u,v,1,0,0,0,-u*x,-v*x,x],[0,0,0,u,v,1,-u*y,-v*y,y]);
  }
  for(let i=0;i<8;i++){
    let p=i;for(let j=i+1;j<8;j++)if(Math.abs(a[j][i])>Math.abs(a[p][i]))p=j;
    if(Math.abs(a[p][i])<1e-8)throw Error('Invalid calibration. Reset and try again.');
    [a[i],a[p]]=[a[p],a[i]];const d=a[i][i];for(let k=i;k<=8;k++)a[i][k]/=d;
    for(let j=0;j<8;j++)if(j!==i){const f=a[j][i];for(let k=i;k<=8;k++)a[j][k]-=f*a[i][k];}
  }
  const h=a.map(r=>r[8]),u=(sq.charCodeAt(0)-97)/7,v=(8-Number(sq[1]))/7,d=h[6]*u+h[7]*v+1;
  return {x:Math.round((h[0]*u+h[1]*v+h[2])/d),y:Math.round((h[3]*u+h[4]*v+h[5])/d)};
}
$('sendMove').onclick=async()=>{
  if(!hint||corners.length!==4){$('calStatus').textContent='Find a move and calibrate first.';return;}
  if(!confirm('Send '+hint.san+' to Chess Roulette? Switch to the game within five seconds. F8 cancels.'))return;
  const move={...hint},fen=game.fen();
  try{
    const a=project(move.from),b=project(move.to);
    $('calStatus').textContent='Switch to Chess Roulette now. F8 cancels.';$('sendMove').disabled=true;
    await request('mouse',{op:'move',x1:a.x,y1:a.y,x2:b.x,y2:b.y});
    if(game.fen()===fen){game.move(move);selected=null;invalidate();render();}
    $('calStatus').textContent='Clicks sent. Verify the website accepted the move and sync the opponent move.';
  }catch(e){$('calStatus').textContent=e.message;}
  finally{$('sendMove').disabled=corners.length!==4;}
};
let recorder=null,media=null,parts=[],recordTimer=null;
$('record').onclick=async()=>{
  try{
    if(!navigator.mediaDevices?.getUserMedia)throw Error('Microphone unavailable in this browser.');
    media=await navigator.mediaDevices.getUserMedia({audio:true});
    logVoice('microphone','Permission granted');
    recorder=new MediaRecorder(media);parts=[];
    recorder.ondataavailable=e=>{if(e.data.size)parts.push(e.data);};
    recorder.onstop=async()=>{
      clearTimeout(recordTimer);media?.getTracks().forEach(t=>t.stop());
      $('stopRecord').disabled=true;$('voiceStatus').textContent='Sending recording to local voice engine…';
      try{
        const type=recorder.mimeType||'audio/webm';
        const blob=new Blob(parts,{type});
        const j=await request('transcribe',blob,type);
        $('voiceStatus').textContent='You said: '+j.text;if(j.text){if(!isGameCommand(j.text))await readTranscript(j.text);await respond(j.text);}
      }catch(e){$('voiceStatus').textContent=e.message;}
      finally{$('record').disabled=false;recorder=null;parts=[];}
    };
    recorder.start();logVoice('recording','Started');$('record').disabled=true;$('stopRecord').disabled=false;
    $('voiceStatus').textContent='Listening. Stop to send your recording to local voice engine.';
    recordTimer=setTimeout(()=>{if(recorder?.state==='recording')recorder.stop();},20000);
  }catch(e){logVoice('browser-error',e.message);media?.getTracks().forEach(t=>t.stop());$('voiceStatus').textContent=e.message;$('record').disabled=false;}
};
$('stopRecord').onclick=()=>{if(recorder?.state==='recording')recorder.stop();};
window.KnightChess={resume:queueChessReply,pause:cancelChessReply};

function normalizeMoveText(text){
 const numbers={one:'1',two:'2',three:'3',four:'4',five:'5',six:'6',seven:'7',eight:'8',nine:'9'};
 return text.toLowerCase().replace(/[.!?]+$/,'').replace(/\b(one|two|three|four|five|six|seven|eight|nine)\b/g,n=>numbers[n]).replace(/\b([a-h])\s+([1-8])\b/g,'$1$2').trim();
}
function isGameCommand(text){return /^[a-h][1-8]\s+(?:to\s+)?[a-h][1-8](?:\s+(?:to\s+)?[a-h][1-8])*[.!?]*$/i.test(normalizeMoveText(text))||/^(move |square |place |take |roll|allow|block|end|step to |dash to |play block|play knight|move knight)/i.test(text.trim())||!!window.KnightAutomation?.recognizes(text)||/^(find (a )?move|suggest a move|play (the )?move|undo|send (the )?move)[.!?]*$/i.test(text.trim());}
async function respond(message){
  const text=String(message||'').trim();if(!text)return;
  const cmd=text.toLowerCase().replace(/[.!?]+$/,'').trim();
  const autoAnswer=window.KnightAutomation?.command(cmd);
  if(autoAnswer){$('chatReply').textContent=autoAnswer;if($('voiceReplies').checked)await speakText(autoAnswer);return;}
  const moveText=normalizeMoveText(text);
  let moveAnswer=window.KnightTables?.active?window.KnightTables.voiceMove(moveText):
    window.KnightExtra?.active?window.KnightExtra.voiceMove(moveText):null;
  const path=moveText.replace(/^move /,'').replace(/\bto\b/g,' ').replace(/[, -]+/g,' ').trim();
  if(window.KnightCheckers?.active&&/^[a-h][1-8](?: [a-h][1-8])+$/.test(path))
    moveAnswer=window.KnightCheckers.movePath(path.split(' '));
  if(!window.KnightTables?.active&&!window.KnightExtra?.active&&!window.KnightCheckers?.active&&
    /^[a-h][1-8] [a-h][1-8]$/.test(path)&&!draft&&!opponentTurn()){
    const [from,to]=path.split(' '),m=game.moves({square:from,verbose:true}).find(m=>m.to===to&&(!m.promotion||m.promotion==='q'));
    if(m){game.move(m);selected=null;invalidate();render();queueChessReply();moveAnswer='Played '+m.san+'.';}
    else moveAnswer='That chess move is not legal.';
  }
  if(moveAnswer){$('chatReply').textContent=moveAnswer;if($('voiceReplies').checked)await speakText(moveAnswer);return;}
  const tables=window.KnightTables;
  if(tables?.active){
   let answer;
   if(['find move','find a move','suggest a move'].includes(cmd))answer=tables.find();
   else if(['play move','play the move'].includes(cmd))answer=tables.play();
   else if(cmd==='undo')answer=tables.undo()?'Turn undone.':'Nothing to undo.';
   if(answer){$('chatReply').textContent=answer;if($('voiceReplies').checked)await speakText(answer);return;}
  }
  const extra=window.KnightExtra;
  if(extra?.active){
    let answer;
    if(['find move','find a move','suggest a move'].includes(cmd))answer=extra.find();
    else if(['play move','play the move'].includes(cmd))answer=extra.play();
    else if(cmd==='undo')answer=extra.undo()?'Turn undone.':'Nothing to undo.';
    if(answer){$('chatReply').textContent=answer;if($('voiceReplies').checked)await speakText(answer);return;}
  }
  const checkers=window.KnightCheckers;
  if(checkers?.active){
    let answer;
    if(['find move','find a move','suggest a move'].includes(cmd))answer=checkers.find();
    else if(['play move','play the move'].includes(cmd))answer=checkers.play();
    else if(cmd==='undo'){answer=checkers.undo()?'Turn undone.':'Nothing to undo.';}
    if(answer){$('chatReply').textContent=answer;if($('voiceReplies').checked)await speakText(answer);return;}
  }
  if(cmd==='find move'||cmd==='find a move'||cmd==='suggest a move'){$('hint').click();return;}
  if(cmd==='play move'||cmd==='play the move'){const ready=!!hint;$('apply').click();if($('voiceReplies').checked)await speakText(ready?'Move played on the practice board.':'Find a move first.');return;}
  if(cmd==='send move'||cmd==='send the move'){$('sendMove').click();return;}
  if(cmd==='undo'){$('undo').click();if($('voiceReplies').checked)await speakText('Undone on the practice board.');return;}
  if(cmd==='speak move'){if(hint)await speakText($('analysis').textContent);return;}
  $('chatReply').textContent='Thinking locally…';
  try{
    const context=window.KnightTables?.active?window.KnightTables.context()+'. Question: ':window.KnightExtra?.active?window.KnightExtra.context()+'. Question: ':window.KnightCheckers?.active?'American checkers position '+window.KnightCheckers.context()+'. Question: ':'';
    const r=await request('chat',{text:(context+text).slice(0,1000),fen:game.fen()});
    $('chatReply').textContent=r.text;
    if($('voiceReplies').checked)await speakText(r.text);
  }catch(e){$('chatReply').textContent=e.message;}
}
$('chatForm').onsubmit=e=>{e.preventDefault();void respond($('chatText').value);};
$('sayText').onclick=()=>{const text=$('chatText').value.trim();if(text)void (isGameCommand(text)?respond(text):speakText(text));};
calStatus();
render();

// Read or transcribe recordings locally.
async function readTranscript(value){
  const status=$('voiceStatus'), text=String(value||'').trim();
  if(!text){status.textContent='Record or enter a transcript first.';return;}
  const chunks=[];let part='';
  for(const word of text.split(/\s+/)){
    if(part && part.length+word.length+1>450){chunks.push(part);part='';}
    for(let i=0;i<word.length;i+=450){
      const piece=word.slice(i,i+450);
      if(part && part.length+piece.length+1>450){chunks.push(part);part='';}
      part+=(part?' ':'')+piece;
    }
  }
  if(part)chunks.push(part);
  // Playback begins automatically after transcription.
  try{
    for(let i=0;i<chunks.length;i++){
      status.textContent='Generating speech '+(i+1)+' of '+chunks.length+' locally...';
      const r=await fetch('/api/speak',{method:'POST',headers:{'Content-Type':'application/json','X-Voice-Token':voiceToken},body:JSON.stringify({text:chunks[i]})});
      if(!r.ok)throw Error((await r.json()).error||'Speech failed');
      const player=audioPlayer, url=URL.createObjectURL(await r.blob());
      if(audio){audio.pause();if(audio.src.startsWith('blob:'))URL.revokeObjectURL(audio.src);}
      audio=player;player.hidden=false;player.src=url;
      status.textContent='Reading '+(i+1)+' of '+chunks.length+'.';
      await new Promise((resolve,reject)=>{
        const cleanup=()=>{player.onended=null;player.onerror=null;};
        player.onended=()=>{cleanup();resolve();};
        player.onerror=()=>{cleanup();reject(Error('Audio playback failed.'));};
        player.play().catch(e=>{cleanup();reject(e);});
      });
    }
    status.textContent='Finished reading transcript.';
  }catch(e){status.textContent='Playback stopped: '+e.message+'. Use the audio player if needed.';}
}

