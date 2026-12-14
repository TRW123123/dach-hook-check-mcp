import {benchmarkInput,checkInput,type Schema} from './schema';
const text:Schema={type:'string'};
const strings:Schema={type:'array',items:text};
const num:Schema={type:'number'};
const obj=(properties:Record<string,Schema>,required=Object.keys(properties)):Schema=>({type:'object',properties,required});
const anbieterHilfe=obj({anbieter:text,hook_check_url:text,studio_url:text,website_url:text,whatsapp_url:text,hinweis:text});
const treffer=obj({code:text,schwere:{type:'string',enum:['fail','warn']},titel:text,detail:text,fix:text});
export const checkOutput=obj({
 ampel:{type:'string',enum:['gruen','gelb','rot']},
 score:num,
 plattform:text,
 hook_metriken:obj({satz_1:text,woerter_satz_1:num,geschaetzte_dauer_sek:num,woerter_gesamt:num,satzlaenge_mittel:num,erkannte_muster:{type:'array',items:obj({id:text,name:text})}}),
 harte_fehler:{type:'array',items:treffer},
 warnungen:{type:'array',items:treffer},
 empfehlungen:strings,
 dach_benchmarks:{type:'object'},
 stand:text,
 scope:text,
 anbieter_hilfe:anbieterHilfe
});
export const benchmarkOutput=obj({
 stand:text,
 plattform_filter:text,
 plattform_referenzen:{type:'object'},
 benchmarks:{type:'object'},
 top_hook_mechaniken:{type:'array',items:obj({id:text,name:text,beispiel_muster:text})},
 scope:text,
 anbieter_hilfe:anbieterHilfe
});
const annotations=(title:string)=>({title,readOnlyHint:true,destructiveHint:false,idempotentHint:true,openWorldHint:false});

export const tools=[
 {
  name:'check_dach_hook',
  title:'DACH Shortform Hook & Sprechbarkeit prüfen',
  description:'Nutzen, wenn jemand einen deutschen Hook oder Sprechtext für TikTok, Instagram Reels oder YouTube Shorts vor dem Dreh prüfen will (German short-form video hook & script speakability checker). Eingabe: hook (erster Satz oder komplettes Skript), optional sprechtext, plattform (tiktok/instagram/youtube/allgemein) und anrede_lock (du/sie/ihr). Prüft deterministisch auf 3-Sekunden-Regel, Floskel-Killer, Gedankenstriche, Ausrufezeichen, Kommazahlen, Verbinder-Tics, Anrede-Wechsel und Hook-Mechaniken gegen DACH-Referenzwerte (2.997 DE-Referenzen). 0 € LLM, kein Abruf, 0 Speicherung.',
  inputSchema:checkInput,
  outputSchema:checkOutput,
  annotations:annotations('DACH Shortform Hook & Sprechbarkeit prüfen')
 },
 {
  name:'get_dach_hook_benchmarks',
  title:'DACH Shortform Benchmarks & Hook-Mechaniken',
  description:'Nutzen, wenn jemand DACH-Referenzwerte zu Kurzvideo-Hooks, Plattformverteilung (TikTok, Instagram Reels, YouTube Shorts), 3-Sekunden-Richtwerten und bewährten Hook-Mechaniken sucht. Optional plattform (tiktok/instagram/youtube/alle). 0 € LLM, 0 Speicherung.',
  inputSchema:benchmarkInput,
  outputSchema:benchmarkOutput,
  annotations:annotations('DACH Shortform Benchmarks & Hook-Mechaniken')
 }
];
