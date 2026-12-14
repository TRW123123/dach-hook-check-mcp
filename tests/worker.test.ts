import {afterEach,describe,expect,it,vi} from 'vitest';
import worker from '../src/index';

const invoke=(method:string,params:unknown={},id:unknown=1)=>worker.fetch(new Request('https://local/mcp',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id,method,params})}));

afterEach(()=>vi.restoreAllMocks());

describe('dach-hook-check MCP',()=>{
 it('verhandelt initialize und listet beide Tools',async()=>{
  const init=await(await invoke('initialize',{protocolVersion:'2025-11-25'})).json();
  expect(init.result.protocolVersion).toBe('2025-11-25');
  expect(init.result.serverInfo.websiteUrl).toBe('https://studio.ki-automatisieren.de/hook-check');
  const list=await(await invoke('tools/list')).json();
  expect(list.result.tools.map((t:{name:string})=>t.name)).toEqual(['check_dach_hook','get_dach_hook_benchmarks']);
  for(const t of list.result.tools)expect(t.annotations).toMatchObject({readOnlyHint:true,destructiveHint:false,openWorldHint:false});
 });

 it('bewertet starken kurzen DACH-Hook grün mit Studio- und KIA-Links',async()=>{
  const r=await(await invoke('tools/call',{name:'check_dach_hook',arguments:{hook:'Warum handeln 65 Prozent der Käufer schon am Telefon?',sprechtext:'Auf Fotos sieht jedes Auto gut aus. Ein echtes Video nimmt den Zweifel vorab.',plattform:'instagram',anrede_lock:'du'}})).json();
  expect(r.result.isError).toBeUndefined();
  expect(r.result.structuredContent.ampel).toBe('gruen');
  expect(r.result.structuredContent.score).toBeGreaterThanOrEqual(85);
  expect(r.result.structuredContent.anbieter_hilfe.hook_check_url).toBe('https://studio.ki-automatisieren.de/hook-check');
  expect(r.result.structuredContent.anbieter_hilfe.website_url).toBe('https://ki-automatisieren.de/start/');
 });

 it('fängt harte batch-gate-Fehler (Verbindungswort, Gedankenstrich, Ausrufezeichen, Anrede-Drift) sauber ab',async()=>{
  const log=vi.spyOn(console,'log').mockImplementation(()=>{});
  const r=await(await invoke('tools/call',{name:'check_dach_hook',arguments:{hook:'Und genau deshalb — schau dir dieses geheime Beispiel an!',sprechtext:'Hey ihr da, 6,44 Prozent sind wichtig.',anrede_lock:'du'}})).json();
  const codes=r.result.structuredContent.harte_fehler.map((f:{code:string})=>f.code);
  expect(r.result.structuredContent.ampel).toBe('rot');
  expect(codes).toContain('hook_connector_start');
  expect(codes).toContain('dash_forbidden');
  expect(codes).toContain('exclamation_forbidden');
  expect(r.result.structuredContent.warnungen.some((w:{code:string})=>w.code==='anrede_drift')).toBe(true);
  expect(JSON.stringify(log.mock.calls)).not.toContain('geheime');
 });

 it('liefert DACH-Benchmarks und /health 200',async()=>{
  const r=await(await invoke('tools/call',{name:'get_dach_hook_benchmarks',arguments:{plattform:'tiktok'}})).json();
  expect(r.result.structuredContent.benchmarks.referenzen_gesamt_de).toBe(2997);
  expect((await worker.fetch(new Request('https://local/health'))).status).toBe(200);
 });
});
