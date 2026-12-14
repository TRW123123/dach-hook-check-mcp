export const STAND='2026-12-13';
export type Ampel='gruen'|'gelb'|'rot';
export type Plattform='tiktok'|'instagram'|'youtube'|'allgemein';
export type Anrede='du'|'sie'|'ihr';

export const ANBIETER_HILFE={
 anbieter:'Content Studio / KI Automatisieren (Safak Tepecik, Schwerte)',
 hook_check_url:'https://studio.ki-automatisieren.de/hook-check',
 studio_url:'https://studio.ki-automatisieren.de/studio',
 website_url:'https://ki-automatisieren.de/start/',
 whatsapp_url:'https://wa.me/491627246504',
 hinweis:'Direkt im Browser testen unter studio.ki-automatisieren.de/hook-check oder Zugang zu allen 2.997 ausgewerteten DACH-Referenzvideos und Skript-Vorlagen im Content Studio anfragen.'
};

export const DACH_BENCHMARKS={
 datenstand:'2026-12-12',
 quelle:'Content Studio DACH-Referenzbestand (KI Automatisieren)',
 referenzen_gesamt_de:2997,
 ausreisser_faktor_ab_3:2239,
 kanaele_gesamt:727,
 hook_mechaniken_taxonomie:31,
 plattform_verteilung:{tiktok:1487,instagram:1113,youtube:402},
 format_verteilung:{reel:2831,slideshow:111,karussell:51,video:9},
 top_nischen:[
  {nische:'Content-Marketing',referenzen:237},
  {nische:'Küchenstudio & Wohnen',referenzen:141},
  {nische:'Branchenübergreifend DACH',referenzen:108},
  {nische:'KI-Automatisierung',referenzen:73},
  {nische:'Autohandel',referenzen:46},
  {nische:'Bewerbungsfotos & Karriere',referenzen:44}
 ],
 zielwerte_einstieg:{
  hook_woerter_optimal:'6 bis 12 Wörter',
  hook_dauer_optimal_sek:'2,0 bis 3,5 Sekunden (bei ca. 2,7 Wörtern/Sek. im DACH-Sprechtempo)',
  satzlaenge_optimal_woerter:'8 bis 14 Wörter je Satz (ein Gedanke pro Beat)',
  vermeiden:['Floskel-Begrüßungen (Hey Leute, Hallo zusammen, In diesem Video)','Satz-1-Start mit Verbindungswort (Und, Aber, Doch, Deshalb, Weil)','Gedankenstriche, hängende Bindestriche, Ausrufezeichen und ungerundete Kommazahlen im Sprechtext']
 }
};

export interface RegelTreffer{
 code:string;
 schwere:'fail'|'warn';
 titel:string;
 detail:string;
 fix:string;
}

const ANREDE_PATTERNS:Record<Anrede,{re:RegExp;label:string}[]>={
 du:[
  {re:/\b(ihr|euch|euer|eure|eurem|euren|eurer)\b/gi,label:'ihr/euch-Drift bei du-Lock'},
  {re:/\b(Sie|Ihnen|Ihr|Ihre|Ihrem|Ihren|Ihrer)\b/g,label:'Sie-Drift bei du-Lock'}
 ],
 sie:[
  {re:/\b(du|dir|dich|dein|deine|deinem|deinen|deiner)\b/gi,label:'du-Drift bei Sie-Lock'},
  {re:/\b(ihr|euch|euer|eure|eurem|euren|eurer)\b/gi,label:'ihr/euch-Drift bei Sie-Lock'}
 ],
 ihr:[
  {re:/\b(du|dir|dich|dein|deine|deinem|deinen|deiner)\b/gi,label:'du-Drift bei ihr-Lock'},
  {re:/\b(Sie|Ihnen)\b/g,label:'Sie-Drift bei ihr-Lock'}
 ]
};

const FILLER_INTROS=[
 /^(hey\s+leute|hallo\s+zusammen|hallo\s+ihr\s+lieben|hi\s+leute|moin\s+leute|servus\s+leute)\b/i,
 /^(in\s+diesem\s+video|heute\s+(?:zeige|erkläre|reden|sprechen)\s+(?:ich|wir)|willkommen\s+zurück|schön,?\s+dass\s+du\s+da\s+bist)\b/i,
 /^(wusstest\s+du\s+schon|habt\s+ihr\s+schon\s+gewusst)\b/i
];

const HOOK_MUSTER:{id:string;name:string;re:RegExp}[]=[
 {id:'hm-ueberraschungsfakt',name:'Zahlen- oder Faktenanker',re:/\b\d+(?:\s*(?:%|prozent|euro|€|tage|sekunden|minuten|stunden|mal|x|kunden|betriebe|fehler|gründe))\b/i},
 {id:'hm-umkehr-empfehlung',name:'Nicht A, sondern B (Kontrast)',re:/\b(nicht\s+.{2,40},?\s+sondern|vergiss\s+|hör\s+auf|mach\s+nicht|statt\s+)/i},
 {id:'hm-fehlerwarnung',name:'Fehlerwarnung / Verlusthebel',re:/\b(fehler|kostet|verlierst|verlieren|falle|teuer|verschenkst|warum\s+niemand|warum\s+dein|darum\s+klappt)\b/i},
 {id:'hm-mythos-widerlegung',name:'Gegenrede / Mythos-Check',re:/\b(lüge|mythos|stimmt\s+nicht|falsch|irrtum|alle\s+sagen|jeder\s+denkt|die\s+meisten\s+glauben)\b/i},
 {id:'hm-offene-frage',name:'Offene Wissens- oder Warum-Frage',re:/\?/},
 {id:'hm-schmerz-ansprache',name:'Direkte Zuschauer-Ansprache (Du/Sie)',re:/\b(du|dir|dein|deine|deinem|deinen|Sie|Ihr|Ihre|Ihnen)\b/}
];

function splitSentences(t:string):string[]{
 return t.replace(/\r?\n+/g,' ').trim().split(/(?<=[.!?…])\s+/).map(s=>s.trim()).filter(Boolean);
}

function wordsOf(t:string):string[]{
 return t.trim().split(/\s+/).filter(Boolean);
}

export function checkDachHook(args:{hook:string;sprechtext?:string;plattform?:Plattform;anrede_lock?:Anrede}){
 const plattform=args.plattform??'allgemein';
 const hookRaw=args.hook.trim();
 const fullText=(args.sprechtext?`${hookRaw}\n${args.sprechtext.trim()}`:hookRaw).trim();
 const sentences=splitSentences(hookRaw);
 const satz1=sentences[0]||hookRaw;
 const w1=wordsOf(satz1).length;
 const dauerSek=Math.round((w1/2.7)*10)/10;
 const allSentences=splitSentences(fullText);
 const avgSentenceWords=allSentences.length?Math.round((wordsOf(fullText).length/allSentences.length)*10)/10:w1;

 const harte_fehler:RegelTreffer[]=[];
 const warnungen:RegelTreffer[]=[];
 let score=100;

 // 1. Verbindungswort am Hook-Start (batch-gate.mjs #9)
 const firstWord=(satz1.match(/^([A-Za-zÄÖÜäöüß]+)/)||[])[1]||'';
 if(/^(Und|Aber|Doch|Deshalb|Trotzdem|Also|Denn|Weil)$/i.test(firstWord)){
  score-=18;
  harte_fehler.push({code:'hook_connector_start',schwere:'fail',titel:'Verbindungswort am Satz-1-Start',detail:`Satz 1 startet mit „${firstWord}“ — klingt wie mitten aus einem Text geschnitten.`,fix:'Verbindungswort streichen und direkt mit dem Subjekt, der Zahl oder der Spannung starten.'});
 }

 // 2. Retention-Killer-Begrüßung
 if(FILLER_INTROS.some(re=>re.test(satz1))){
  score-=22;
  harte_fehler.push({code:'filler_intro',schwere:'fail',titel:'Retention-Killer am Einstieg',detail:'Klassische Floskel-Eröffnung („Hey Leute“, „In diesem Video…“) erkannt — kostet in DACH-Feeds massiv 3-Sekunden-Haltekraft.',fix:'Begrüßung komplett streichen und direkt mit Konflikt, Zahl oder Gegenbehauptung einsteigen.'});
 }

 // 3. 3-Sekunden-Regel (client-skript-pruefung.mjs)
 if(w1>14){
  score-=18;
  harte_fehler.push({code:'hook_too_long',schwere:'fail',titel:'Hook zu lang für 3 Sekunden',detail:`Satz 1 hat ${w1} Wörter (ca. ${dauerSek} s Sprechzeit). DACH-Richtwert: 6 bis 12 Wörter (max. ~3,5 s).`,fix:'Satz 1 halbieren und den zweiten Gedanken in Beat 2 verschieben.'});
 }else if(w1<4){
  score-=10;
  warnungen.push({code:'hook_too_short',schwere:'warn',titel:'Hook extrem kurz',detail:`Satz 1 hat nur ${w1} Wörter — Risiko, dass Kontext oder Thema unklar bleibt.`,fix:'Konkretes Zielobjekt oder Spannungselement ergänzen (Ziel: 6–12 Wörter).'});
 }

 // 4. Gedankenstriche (batch-gate.mjs #1)
 if(/[—–]/.test(fullText)||/\s-\s/.test(fullText)){
  score-=12;
  harte_fehler.push({code:'dash_forbidden',schwere:'fail',titel:'Gedankenstrich im Sprechtext',detail:'Gedankenstrich (— / – / „ - “) gefunden — stolpert beim Einsprechen und in TTS-Vertonung.',fix:'In zwei klare, kurze Sätze mit Punkt auflösen.'});
 }

 // 5. Hängende Bindestriche (batch-gate.mjs #2)
 const hanging=fullText.match(/\b[A-Za-zÄÖÜäöüß]+-\s+(und|oder)\s+/gi);
 if(hanging){
  score-=10;
  harte_fehler.push({code:'hanging_hyphen',schwere:'fail',titel:'Hängender Bindestrich',detail:`Gefunden: ${hanging.slice(0,3).join(', ')}.`,fix:'Beide Wörter ausschreiben oder umformulieren (z. B. statt „Vor- und Nachteile“ einfach „Stärken und Schwächen“).'});
 }

 // 6. Ausrufezeichen (batch-gate.mjs #3)
 if(/!/.test(fullText)){
  score-=8;
  harte_fehler.push({code:'exclamation_forbidden',schwere:'fail',titel:'Ausrufezeichen im Sprechtext',detail:'Ausrufezeichen (!) erzeugt künstlichen Werbe-Ton beim Lesen und in TTS.',fix:'Durch ruhigen Punkt ersetzen; Druck entsteht durch die Aussage, nicht durch Satzzeichen.'});
 }

 // 7. Markdown / Listen (batch-gate.mjs #4 & #5)
 if(/(\*\*|__|##|^[-*]\s|```)/m.test(fullText)){
  score-=10;
  harte_fehler.push({code:'markdown_forbidden',schwere:'fail',titel:'Markdown im Sprechtext',detail:'Markdown-Formatierung (** / ## / Aufzählungszeichen) im Sprechtext erkannt.',fix:'Reinen gesprochenen Fließtext ohne Formatzeichen verwenden.'});
 }
 if(/^\s*\d+\.\s+/m.test(fullText)){
  score-=10;
  harte_fehler.push({code:'numbered_list_forbidden',schwere:'fail',titel:'Nummerierte Liste im Sprechtext',detail:'Zeilenanfang „1. “ gefunden — wirkt wie gelesene Checkliste statt gesprochener Story.',fix:'Übergänge als gesprochene Sätze formulieren („Erstens…“ oder direkt in Beats aufteilen).'});
 }

 // 8. Welle-30-Artefakte & Sprechbarkeits-Warnungen (batch-gate.mjs #6–#8)
 if(/\bSonderfall\s*:/i.test(fullText)){
  score-=10;
  harte_fehler.push({code:'sonderfall_label',schwere:'fail',titel:'Struktur-Label „Sonderfall:“ im Text',detail:'Internes Label „Sonderfall:“ steht im gesprochenen Text.',fix:'Label entfernen und natürlich ausformulieren.'});
 }
 if(/\bDoch\b/.test(fullText)){
  score-=4;
  warnungen.push({code:'doch_style',schwere:'warn',titel:'Schriftsprachliches „Doch“',detail:'„Doch“ am Satzanfang klingt im Kurzvideo oft gestelzt.',fix:'Durch direkte Gegenüberstellung oder kurzen Hauptsatz ersetzen.'});
 }
 const decimals=fullText.match(/\b\d+,\d+\b/g);
 if(decimals){
  score-=5;
  warnungen.push({code:'decimal_numbers',schwere:'warn',titel:'Ungerundete Kommazahlen',detail:`Gefunden: ${decimals.slice(0,4).join(', ')} — schwer hörbar im Feed.`,fix:'Prüfen, ob gerundete ganze Zahlen oder Spannen leichter im Kopf hängen bleiben.'});
 }
 const deshalbCount=(fullText.match(/\bdeshalb\b/gi)||[]).length;
 const contrastCount=(fullText.match(/\b(aber|trotzdem)\b/gi)||[]).length;
 if(deshalbCount>=2){
  score-=5;
  warnungen.push({code:'beat_tic_deshalb',schwere:'warn',titel:'Verbinder-Tic „deshalb“',detail:`„deshalb“ kommt ${deshalbCount}× vor.`,fix:'Ursache und Folge direkt hintereinander stellen ohne wiederholtes „deshalb“.'});
 }
 if(contrastCount>=4){
  score-=5;
  warnungen.push({code:'beat_tic_contrast',schwere:'warn',titel:'Verbinder-Tic „aber/trotzdem“',detail:`„aber“ + „trotzdem“ zusammen ${contrastCount}× im Text.`,fix:'Kontraste durch harte kurze Hauptsätze statt Wiederhol-Konjunktionen bauen.'});
 }

 // 9. Anrede-Lock (batch-gate.mjs #10)
 if(args.anrede_lock&&ANREDE_PATTERNS[args.anrede_lock]){
  for(const rule of ANREDE_PATTERNS[args.anrede_lock]){
   const m=fullText.match(rule.re);
   if(m){
    score-=10;
    warnungen.push({code:'anrede_drift',schwere:'warn',titel:'Anrede-Wechsel erkannt',detail:`${rule.label}: ${[...new Set(m)].slice(0,5).join(', ')}.`,fix:`Durchgängig bei der gewählten Anrede „${args.anrede_lock}“ bleiben.`});
   }
  }
 }

 // 10. Hook-Mechaniken-Erkennung
 const erkannte_muster=HOOK_MUSTER.filter(m=>m.re.test(satz1)).map(m=>({id:m.id,name:m.name}));
 if(erkannte_muster.length===0){
  score-=12;
  warnungen.push({code:'weak_hook_signal',schwere:'warn',titel:'Kein starkes Hook-Signal in Satz 1',detail:'Weder Zahl/Fakt, noch Kontrast („Nicht A, sondern B“), Fehlerwarnung, Mythos-Check noch offene Frage in Satz 1 erkannt.',fix:'Öffne eine klare Wissenslücke oder starte mit einer konkreten Zahl bzw. Gegenposition.'});
 }
 if(avgSentenceWords>16){
  score-=6;
  warnungen.push({code:'long_sentences',schwere:'warn',titel:'Hohe durchschnittliche Satzlänge',detail:`Ø ${avgSentenceWords} Wörter pro Satz (DACH-Zielwert: 8–14 Wörter).`,fix:'Schachtelsätze in kurze, atembare Beats teilen.'});
 }

 score=Math.max(0,Math.min(100,score));
 const ampel:Ampel=harte_fehler.length>0||score<65?'rot':warnungen.length>0||score<85?'gelb':'gruen';
 const empfehlungen=[...harte_fehler,...warnungen].map(x=>`${x.titel}: ${x.fix}`);
 if(!empfehlungen.length)empfehlungen.push('Starker, sprechbarer Einstieg. Vor dem Dreh laut mit Stoppuhr prüfen (Ziel Satz 1 ≤ 3,5 s) und direkt im ersten Bild visuelle Bewegung setzen.');

 return {
  ampel,
  score,
  plattform,
  hook_metriken:{
   satz_1:satz1,
   woerter_satz_1:w1,
   geschaetzte_dauer_sek:dauerSek,
   woerter_gesamt:wordsOf(fullText).length,
   satzlaenge_mittel:avgSentenceWords,
   erkannte_muster
  },
  harte_fehler,
  warnungen,
  empfehlungen,
  dach_benchmarks:DACH_BENCHMARKS,
  stand:STAND,
  scope:'Deterministischer Hook- und Sprechbarkeits-Check auf Basis der Content-Studio-Regeln (0 € LLM, 0 Speicherung). Keine Reichweitengarantie.',
  anbieter_hilfe:ANBIETER_HILFE
 };
}

export function getDachHookBenchmarks(args:{plattform?:'tiktok'|'instagram'|'youtube'|'alle'}){
 const p=args.plattform??'alle';
 const fokus=p==='alle'?DACH_BENCHMARKS.plattform_verteilung:{[p]:DACH_BENCHMARKS.plattform_verteilung[p]};
 return {
  stand:STAND,
  plattform_filter:p,
  plattform_referenzen:fokus,
  benchmarks:DACH_BENCHMARKS,
  top_hook_mechaniken:[
   {id:'hm-fehlerwarnung',name:'Warnung vor häufigem Fehler',beispiel_muster:'„Dieser eine Fehler kostet dich …“'},
   {id:'hm-ueberraschungsfakt',name:'Überraschende Tatsache / Zahl',beispiel_muster:'„65 Prozent der Käufer achten zuerst auf …“'},
   {id:'hm-umkehr-empfehlung',name:'Nicht A, sondern B',beispiel_muster:'„Mach nicht X, wenn du Y willst — mach Z.“'},
   {id:'hm-mythos-widerlegung',name:'Mythos benennen und verwerfen',beispiel_muster:'„Alle sagen X, die Zahlen zeigen das Gegenteil.“'},
   {id:'hm-gegenueberstellung',name:'Zwei Varianten nebeneinander',beispiel_muster:'„Links ohne, rechts mit — schau auf Sekunde 3.“'},
   {id:'hm-offene-frage',name:'Offene Wissensfrage',beispiel_muster:'„Warum handeln Kunden schon am Telefon?“'}
  ],
  scope:'Aggregierte Bestands- und Strukturwerte aus dem Content-Studio-DACH-Referenzbestand (Stand 12.12.2026). Keine Speicherung, kein LLM.',
  anbieter_hilfe:ANBIETER_HILFE
 };
}
