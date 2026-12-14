import {checkDachHook,getDachHookBenchmarks,type Anrede,type Plattform} from './logic';
import {validate} from './schema';
import {tools} from './tools';
import {version} from '../package.json';

export interface Env {ANALYTICS?:{writeDataPoint(point:{blobs:string[];doubles:number[]}):void}}
export const serverInfo={name:'dach-hook-check',title:'DACH Shortform Hook- & Sprechbarkeits-Check',version,websiteUrl:'https://studio.ki-automatisieren.de/hook-check',_meta:{developer:'Content Studio / KI Automatisieren (Safak Tepecik)'}};
const versions=['2025-03-26','2025-06-18','2025-11-25'];
const cors={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'POST, GET, OPTIONS','Access-Control-Allow-Headers':'content-type, accept, mcp-protocol-version, mcp-session-id','Access-Control-Max-Age':'86400'};
const json=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers:{...cors,'content-type':'application/json','cache-control':'no-store'}});
const error=(id:unknown,code:number,message:string,status=200)=>json({jsonrpc:'2.0',id,error:{code,message}},status);
const buckets=new Map<string,{start:number;count:number}>();
export function limited(ip:string|null){if(!ip)return false;const now=Date.now();for(const [k,v] of buckets)if(now-v.start>=60000)buckets.delete(k);let b=buckets.get(ip);if(!b){if(buckets.size>=2048)return true;b={start:now,count:0};buckets.set(ip,b);}return ++b.count>120;}

async function readBody(req:Request){
 const reader=req.body?.getReader();if(!reader)throw Error('Supply a JSON-RPC body.');
 const decoder=new TextDecoder('utf-8',{fatal:true});
 let body='',size=0,timedOut=false;
 const timer=setTimeout(()=>{timedOut=true;void reader.cancel().catch(()=>{});},5000);
 try{
  while(true){
   const {value,done}=await reader.read();if(done)break;
   size+=value.byteLength;
   if(size>100000){await reader.cancel();throw Error('Request exceeds 100,000 bytes.');}
   body+=decoder.decode(value,{stream:true});
  }
  if(timedOut)throw Error('Request body timed out after five seconds.');
  body+=decoder.decode();
  return body;
 }finally{clearTimeout(timer);reader.releaseLock();}
}

export default {async fetch(req:Request,env:Env={}):Promise<Response>{
 const path=new URL(req.url).pathname;
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers:cors});
 if(path==='/health'&&req.method==='GET')return json({status:'ok'});
 if(path==='/'&&req.method==='GET')return new Response('DACH Shortform Hook- & Sprechbarkeits-Check (MCP-Server)\nPrüft deutsche Reels-, TikTok- und YouTube-Shorts-Hooks deterministisch gegen Content-Studio-Regeln und DACH-Referenzwerte. 0 LLM, 0 Speicherung.\nBrowser-Tool: https://studio.ki-automatisieren.de/hook-check\nStudio: https://studio.ki-automatisieren.de/studio\nWebsite: https://ki-automatisieren.de/start/\nPOST JSON-RPC an /mcp.\n',{headers:{...cors,'content-type':'text/plain; charset=utf-8'}});
 if(path!=='/mcp')return json({error:'Route nicht gefunden. Nutze /health oder POST /mcp.'},404);
 if(req.method!=='POST')return new Response(JSON.stringify({error:'Use POST /mcp with JSON-RPC; GET streaming is not offered.'}),{status:405,headers:{...cors,'content-type':'application/json',Allow:'POST, OPTIONS'}});
 if(limited(req.headers.get('cf-connecting-ip')))return json({error:'Zu viele Anfragen. Bitte nach einer Minute erneut versuchen.'},429);
 if(!req.headers.get('content-type')?.toLowerCase().includes('application/json'))return error(null,-32600,'Use Content-Type: application/json.',415);
 const pv=req.headers.get('mcp-protocol-version');if(pv&&!versions.includes(pv))return error(null,-32600,'Unsupported mcp-protocol-version; use 2025-03-26, 2025-06-18 or 2025-11-25.',400);
 let rpc:Record<string,unknown>;
 try{const parsed:unknown=JSON.parse(await readBody(req));if(!parsed||typeof parsed!=='object'||Array.isArray(parsed))return error(null,-32600,'Supply one JSON-RPC object; batches are not supported.',400);rpc=parsed as Record<string,unknown>;}
 catch{return error(null,-32700,'Could not read JSON. Supply valid JSON within 100,000 bytes and five seconds.',400);}
 const id=rpc.id??null;
 if(rpc.jsonrpc!=='2.0'||typeof rpc.method!=='string'||(rpc.id!==undefined&&rpc.id!==null&&typeof rpc.id!=='string'&&typeof rpc.id!=='number')||(rpc.params!==undefined&&(!rpc.params||typeof rpc.params!=='object'||Array.isArray(rpc.params))))return error(null,-32600,'Invalid JSON-RPC envelope or params.',400);
 const params=(rpc.params??{}) as Record<string,unknown>;
 if(!('id' in rpc))return new Response(null,{status:202,headers:cors});
 const reply=(result:unknown)=>json({jsonrpc:'2.0',id,result});
 switch(rpc.method){
  case 'initialize':return reply({protocolVersion:typeof params.protocolVersion==='string'&&versions.includes(params.protocolVersion)?params.protocolVersion:'2025-06-18',capabilities:{tools:{listChanged:false}},serverInfo});
  case 'ping':return reply({});
  case 'tools/list':return reply({tools});
  case 'tools/call':{
   const start=performance.now();let ok=false;const definition=tools.find(t=>t.name===params.name);
   try{
    if(!definition)throw Error('Unbekanntes Tool. Mit tools/list die verfügbaren Tools abrufen.');
    const args=params.arguments??{};validate(args,definition.inputSchema);
    if(definition.name==='check_dach_hook'){
     const r=checkDachHook(args as {hook:string;sprechtext?:string;plattform?:Plattform;anrede_lock?:Anrede});ok=true;
     const muster=r.hook_metriken.erkannte_muster.map(m=>m.name).join(', ')||'keines erkannt';
     return reply({structuredContent:r,content:[{type:'text',text:`DACH Hook-Check: Ampel ${r.ampel} (${r.score}/100). Satz 1: ${r.hook_metriken.woerter_satz_1} Wörter (~${r.hook_metriken.geschaetzte_dauer_sek} s), Muster: ${muster}. Harte Fehler: ${r.harte_fehler.length}, Warnungen: ${r.warnungen.length}. ${r.empfehlungen.slice(0,3).join(' ')} Kostenloser Browser-Prüfer: ${r.anbieter_hilfe.hook_check_url} | Content Studio: ${r.anbieter_hilfe.studio_url} | KI Automatisieren: ${r.anbieter_hilfe.website_url} | WhatsApp: ${r.anbieter_hilfe.whatsapp_url}`}]});
    }
    const b=getDachHookBenchmarks(args as {plattform?:'tiktok'|'instagram'|'youtube'|'alle'});ok=true;
    return reply({structuredContent:b,content:[{type:'text',text:`DACH Shortform Benchmarks (Stand ${b.benchmarks.datenstand}): ${b.benchmarks.referenzen_gesamt_de} DE-Referenzen (${b.benchmarks.ausreisser_faktor_ab_3} Ausreißer ab Faktor 3; TikTok ${b.benchmarks.plattform_verteilung.tiktok}, Instagram ${b.benchmarks.plattform_verteilung.instagram}, YouTube ${b.benchmarks.plattform_verteilung.youtube}). Optimaler Hook: ${b.benchmarks.zielwerte_einstieg.hook_woerter_optimal} (${b.benchmarks.zielwerte_einstieg.hook_dauer_optimal_sek}). Browser-Prüfer: ${b.anbieter_hilfe.hook_check_url} | Start: ${b.anbieter_hilfe.website_url}`}]});
   }catch(e){return reply({isError:true,content:[{type:'text',text:e instanceof Error?e.message:'Eingabe konnte nicht verarbeitet werden. Tool-Name und Argumente prüfen.'}]});}
   finally{const ms=Math.round((performance.now()-start)*1000)/1000;const tool=definition?.name??'unknown';console.log(JSON.stringify({evt:'tool_call',tool,ok,ms}));try{if(env.ANALYTICS)env.ANALYTICS.writeDataPoint({blobs:[tool,String(ok)],doubles:[ms]});}catch{}}
  }
  default:return error(id,-32601,'Unknown method. Supported: initialize, ping, tools/list, tools/call and notifications/initialized.');
 }
}};
