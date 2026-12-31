import {localVoice} from './local-voice.mjs';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawn,execFile} from 'node:child_process';
import {promisify} from 'node:util';
import crypto from 'node:crypto';
const dir=path.dirname(fileURLToPath(import.meta.url));

const logDir=path.join(dir,'logs');
fs.mkdirSync(logDir,{recursive:true});
function voiceLog(event,detail=''){
  const clean=String(detail).replace(/[\r\n]+/g,' ').slice(0,500);
  try{fs.appendFileSync(path.join(logDir,'voice.log'),new Date().toISOString()+' ['+event+'] '+clean+'\n','utf8');}catch(e){console.error('Voice log:',e.message);}
}
const token=crypto.randomBytes(24).toString('hex');
const run=promisify(execFile);
async function mouse(args){
  const {stdout}=await run('powershell.exe',['-NoProfile','-ExecutionPolicy','Bypass','-File',path.join(dir,'mouse.ps1'),...args],{windowsHide:true,timeout:75000,maxBuffer:100000});
  return JSON.parse(stdout.trim());
}
const files={'/favicon-16x16.png':'favicon-16x16.png','/favicon-32x32.png':'favicon-32x32.png','/apple-touch-icon.png':'apple-touch-icon.png','/knightwatch-logo.png':'knightwatch-logo.png','/favicon.ico':'favicon.ico','/table-games-engine.js':'table-games-engine.js','/table-games-ui.js':'table-games-ui.js','/game-automation.js':'game-automation.js','/extra-games-ui.js':'extra-games-ui.js','/extra-games-engine.js':'extra-games-engine.js','/video.min.js':'video.min.js','/video-js.min.css':'video-js.min.css','/checkers-ui.js':'checkers-ui.js','/checkers-engine.js':'checkers-engine.js','/':'index.html','/app.js':'app.js','/engine.js':'engine.js','/worker.js':'worker.js','/chess.js':'chess.js','/style.css':'style.css'};
const types={png:'image/png',ico:'image/x-icon',html:'text/html',js:'text/javascript',css:'text/css',mp3:'audio/mpeg',wav:'audio/wav'};
http.createServer(async(req,res)=>{
  const route=new URL(req.url,'http://127.0.0.1').pathname;
  if(req.headers.host!=='127.0.0.1:8877'){res.writeHead(403);return res.end();}
  if(['/api/transcribe','/api/mouse','/api/chat','/api/voice-log'].includes(route)){
    const reply=(status,obj)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(obj));};
    if(req.method!=='POST'||req.headers.origin!=='http://127.0.0.1:8877'||req.headers['x-voice-token']!==token)return reply(403,{error:'Forbidden'});
    try{
      const parts=[];let size=0;
      for await(const c of req){size+=c.length;if(size>8000000)return reply(413,{error:'Request too large'});parts.push(c);}
      const buf=Buffer.concat(parts);
      if(route==='/api/transcribe'){
        const type=req.headers['content-type']||'';
        if(!/^audio\/(webm|mp4|ogg|wav)(;|$)/i.test(type)||buf.length<100)return reply(400,{error:'Invalid recording'});
        voiceLog('transcription','Processing locally');
        const result=await localVoice(dir,{op:'transcribe',audio:buf.toString('base64')},voiceLog);
        voiceLog('transcript',result.text);return reply(200,{text:result.text});
      }
      const data=JSON.parse(buf.toString());
      if(route==='/api/voice-log'){
        if(!['microphone','recording','playback','browser-error'].includes(data.event))return reply(400,{error:'Invalid event'});
        voiceLog(data.event,data.detail||'');return reply(200,{ok:true});
      }
      if(route==='/api/mouse'){
        if(data.op==='capture')return reply(200,await mouse(['-Mode','capture']));
        if(data.op!=='move'||!['x1','y1','x2','y2'].every(k=>Number.isInteger(data[k])&&data[k]>=0&&data[k]<20000))return reply(400,{error:'Invalid coordinates'});
        return reply(200,await mouse(['-Mode','move','-X1',String(data.x1),'-Y1',String(data.y1),'-X2',String(data.x2),'-Y2',String(data.y2)]));
      }
      if(typeof data.text!=='string'||data.text.length>1000||typeof data.fen!=='string'||data.fen.length>150)return reply(400,{error:'Invalid question'});
      const r=await fetch('http://127.0.0.1:11434/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({model:'llama3.1:8b',stream:false,options:{num_ctx:2048,num_predict:130},messages:[{role:'system',content:'You are KnightWatch, a helpful conversational assistant and chess and American checkers coach. Answer general questions as well as chess questions. Be concise and friendly. The practice board FEN is '+data.fen+'. Explain chess concepts when relevant. The app can find, play locally, or send a suggested move after confirmation via commands. Do not claim to have performed actions you have not performed.'},{role:'user',content:data.text}]}),signal:AbortSignal.timeout(180000)});
      if(!r.ok)return reply(502,{error:'Start Ollama and install llama3.1:8b for conversation.'});
      return reply(200,{text:(await r.json()).message?.content||''});
    }catch(e){if(route==='/api/transcribe')voiceLog('transcription-error',e.message);return reply(502,{error:route==='/api/mouse'?'Mouse control failed or was stopped. Check the game window and calibration.':'Request failed. Check the service connection.'});}
  }
  if(route==='/api/speak'){
    const fail=(status,error)=>{res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify({error}));};
    if(req.method!=='POST'||req.headers.origin!=='http://127.0.0.1:8877'||req.headers['x-voice-token']!==token||!req.headers['content-type']?.startsWith('application/json'))return fail(403,'Forbidden');
    try{
      let body='';for await(const c of req){body+=c;if(body.length>2500)return fail(413,'Text too long.');}
      const {text}=JSON.parse(body);
      if(typeof text!=='string'||!text.trim()||text.length>500)return fail(400,'Invalid speech text.');
      voiceLog('speech-request',text);
      const result=await localVoice(dir,{op:'speak',text},voiceLog);
      const wav=Buffer.from(result.audio,'base64');
      voiceLog('speech-ready','Local '+result.device+', '+wav.length+' bytes');
      res.writeHead(200,{'Content-Type':'audio/wav','Cache-Control':'no-store','X-Voice-Source':String(result.device||'Windows speech')});return res.end(wav);
    }catch(e){voiceLog('speech-error',e.message);return fail(502,'Local voice failed. See logs/voice.log.');}
  }
  const f=files[route];
  if(req.method!=='GET'||!f){res.writeHead(404);return res.end();}
  res.writeHead(200,{'Content-Type':types[f.split('.').pop()],'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self' data:; worker-src 'self'; media-src 'self' blob:; frame-ancestors 'none'"});
  if(f==='index.html')return res.end(fs.readFileSync(path.join(dir,f),'utf8').replace('__VOICE_TOKEN__',token));
  fs.createReadStream(path.join(dir,f)).pipe(res);
}).listen(8877,'127.0.0.1',()=>{
  console.log('KnightWatch: http://127.0.0.1:8877');
  voiceLog('server','KnightWatch started on 8877');
  if(process.env.OPEN_CHESS==='1'&&process.platform==='win32')spawn('explorer.exe',['http://127.0.0.1:8877'],{stdio:'ignore',windowsHide:true}).on('error',()=>{});
}).on('error',err=>{console.error(err.code==='EADDRINUSE'?'KnightWatch port is already in use. Open http://127.0.0.1:8877/ or close the conflicting application.':err.message);process.exitCode=1;});
