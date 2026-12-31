import fs from 'node:fs';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const dir=path.dirname(fileURLToPath(import.meta.url)),url='http://127.0.0.1:8877/';
const log=path.join(dir,'logs','voice.log');
fs.mkdirSync(path.dirname(log),{recursive:true});if(!fs.existsSync(log))fs.writeFileSync(log,'');
let child=null,existing=false;
try{const r=await fetch(url,{signal:AbortSignal.timeout(1500)});const h=await r.text();if(!r.ok||!h.includes('<title>KnightWatch</title>'))throw Error('Port 8877 belongs to another app.');existing=true;}catch(e){if(e.message.includes('another app')){console.error(e.message);process.exit(1);}}
if(!existing){
 child=spawn(process.execPath,['server.js'],{cwd:dir,stdio:'inherit',env:{...process.env,OPEN_CHESS:'0'}});
 child.on('error',e=>console.error(e.message));
 child.on('exit',c=>{console.log('Server stopped ('+c+'). Press Ctrl+C to close this console.');});
}
console.log('KnightWatch voice console');console.log('Page: '+url);console.log('Log: '+log);console.log('Ctrl+C closes this console'+(child?' and stops its server.':'. The existing server stays running.'));
if(process.env.KNIGHTWATCH_NO_BROWSER!=='1')spawn('explorer.exe',[url],{stdio:'ignore',windowsHide:true}).on('error',()=>{});
let offset=Math.max(0,fs.statSync(log).size-16000);
function tail(){
 try{const size=fs.statSync(log).size;if(size<offset)offset=0;if(size===offset)return;
 const fd=fs.openSync(log,'r'),buf=Buffer.alloc(size-offset);try{fs.readSync(fd,buf,0,buf.length,offset);}finally{fs.closeSync(fd);}offset=size;process.stdout.write(buf.toString('utf8'));
 }catch(e){console.error('Log read:',e.message);}
}
tail();setInterval(tail,500);
process.on('SIGINT',()=>{child?.kill();process.exit(0);});
