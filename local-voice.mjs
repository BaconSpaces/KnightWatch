import {spawn} from 'node:child_process';
import {createInterface} from 'node:readline';
import path from 'node:path';
let child=null,seq=0;
const pending=new Map();
export function closeLocalVoice(){child?.kill();}
function speak(dir,text){
 return new Promise((resolve,reject)=>{
  const p=spawn('powershell.exe',['-NoProfile','-ExecutionPolicy','Bypass','-File',path.join(dir,'windows-speech.ps1')],{windowsHide:true,stdio:['pipe','pipe','pipe']});
  let out='',err='';
  const timer=setTimeout(()=>{p.kill();reject(Error('Windows speech timed out'));},60000);
  p.stdout.on('data',c=>out+=c.toString());
  p.stderr.on('data',c=>err+=c.toString());
  p.on('error',e=>{clearTimeout(timer);reject(e);});
  p.on('close',code=>{
   clearTimeout(timer);
   try{if(code!==0)throw Error(err.slice(0,500)||'Windows speech failed');resolve(JSON.parse(out));}
   catch(e){reject(e);}
  });
  p.stdin.on('error',()=>{});
  p.stdin.end(JSON.stringify({text}),'utf8');
 });
}
export function localVoice(dir,request,log){
 if(request.op==='speak')return speak(dir,request.text);
 if(!child){
  const exe=path.join(dir,'.venv-voice','Scripts','python.exe');
  child=spawn(exe,['-u',path.join(dir,'local-voice.py')],{windowsHide:true,stdio:['pipe','pipe','pipe'],env:{...process.env,HF_HUB_OFFLINE:'1',TRANSFORMERS_OFFLINE:'1',HF_HUB_DISABLE_TELEMETRY:'1'}});
  const current=child;
  createInterface({input:child.stdout}).on('line',line=>{
   try{const msg=JSON.parse(line),p=pending.get(msg.id);if(!p)return;
    clearTimeout(p.timer);pending.delete(msg.id);
    if(msg.ok)p.resolve(msg);else p.reject(Error(msg.error||'Local voice failed'));
   }catch{}
  });
  child.stderr.on('data',c=>log('local-whisper',c.toString().slice(0,500)));
  const fail=e=>{if(child!==current)return;child=null;for(const p of pending.values()){clearTimeout(p.timer);p.reject(Error(e));}pending.clear();};
  child.on('error',e=>fail(e.message));child.on('exit',()=>fail('Local voice process stopped'));
 }
 return new Promise((resolve,reject)=>{
  const id=++seq;
  const timer=setTimeout(()=>{pending.delete(id);reject(Error('Transcription timed out'));child?.kill();},300000);
  pending.set(id,{resolve,reject,timer});
  child.stdin.write(JSON.stringify({...request,id})+'\n',err=>{if(err){clearTimeout(timer);pending.delete(id);reject(err);}});
 });
}

