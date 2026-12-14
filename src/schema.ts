export type Schema={type?:string;description?:string;examples?:unknown[];properties?:Record<string,Schema>;items?:Schema;required?:string[];additionalProperties?:boolean;enum?:readonly unknown[];maxLength?:number;minLength?:number;minimum?:number;exclusiveMinimum?:number;maximum?:number;maxItems?:number;pattern?:string;default?:unknown};

export function validate(value:unknown,s:Schema,path='arguments'):void{
 if(s.type==='object'){
  if(!value||typeof value!=='object'||Array.isArray(value))throw Error(`${path} muss ein Objekt sein.`);
  const v=value as Record<string,unknown>;
  for(const k of s.required??[])if(!(k in v))throw Error(`${path}.${k} fehlt (Pflichtfeld).`);
  for(const [k,x] of Object.entries(v)){
   const child=s.properties&&Object.hasOwn(s.properties,k)?s.properties[k]:undefined;
   if(!child){if(s.additionalProperties===false)throw Error(`${path}: unbekanntes Feld ${k}.`);}
   else validate(x,child,`${path}.${k}`);
  }
 }else if(s.type==='string'){
  if(typeof value!=='string'||!value.trim()||Array.from(value).length>(s.maxLength??Infinity)||(s.minLength!==undefined&&Array.from(value.trim()).length<s.minLength))
   throw Error(`${path} muss ein nicht leerer Text sein (${s.minLength?`mindestens ${s.minLength}, `:''}höchstens ${s.maxLength} Zeichen).`);
 }
 if(s.enum&&!s.enum.includes(value))throw Error(`${path} muss einer dieser Werte sein: ${s.enum.join(', ')}.`);
}

export const checkInput:Schema={
 type:'object',
 additionalProperties:false,
 required:['hook'],
 properties:{
  hook:{type:'string',description:'Der gesprochene erste Satz (Hook) oder das komplette Kurzvideo-Skript auf Deutsch.',minLength:5,maxLength:8000},
  sprechtext:{type:'string',description:'Optionaler vollständiger Sprechtext (falls hook nur den ersten Satz enthält).',minLength:5,maxLength:12000},
  plattform:{type:'string',enum:['tiktok','instagram','youtube','allgemein'],description:'Zielplattform (Vorgabe: allgemein).'},
  anrede_lock:{type:'string',enum:['du','sie','ihr'],description:'Optionale feste Anrede-Prüfung (du, sie oder ihr), um Anrede-Wechsel im Skript sofort zu erkennen.'}
 }
};

export const benchmarkInput:Schema={
 type:'object',
 additionalProperties:false,
 properties:{
  plattform:{type:'string',enum:['tiktok','instagram','youtube','alle'],description:'Optionaler Plattformfilter (Vorgabe: alle).'}
 }
};
