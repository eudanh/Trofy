import {messages} from "./locales.ts";
import {cjkMessages} from "./locales-cjk.ts";
export type Language="en"|"pt-BR"|"es"|"fr"|"de"|"it"|"ru"|"ko"|"zh-CN"|"ja";
export type LanguagePreference="auto"|Language;
let preferred:LanguagePreference="auto";
export function setLanguagePreference(value:LanguagePreference){preferred=value;}
export function selectLanguage(value:unknown):Language {
 if(typeof value!=="string")return "en";
 const base=value.trim().toLowerCase().replaceAll("_","-").split("-")[0];
 return base==="pt"?"pt-BR":base==="es"?"es":base==="fr"?"fr":base==="de"?"de":base==="it"?"it":base==="ru"?"ru":base==="ko"?"ko":base==="ja"?"ja":base==="zh"?"zh-CN":"en";
}
export function language():Language {
 if(preferred!=="auto")return preferred;
 try{
 const native=(globalThis as {__ps5ReactNative?:{platform?:string;language?:unknown}}).__ps5ReactNative;
 if(native?.platform==="ps5")return selectLanguage(native.language);
 return selectLanguage(typeof navigator!=="undefined"?navigator.language:undefined);
 }catch{return "en";}
}
const indexes={"pt-BR":0,en:1,es:2,fr:3,de:4,it:5,ru:6} as const;
function localized(row:readonly string[],locale:Language):string {
 if(locale==="ko"||locale==="zh-CN"||locale==="ja")return cjkMessages[row[0]]?.[locale]??row[1];
 return row[indexes[locale]];
}
const exact=new Map<string,readonly string[]>(messages.map(row=>[row[0],row]));
const escape=(s:string)=>s.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
const patterns=messages.filter(row=>row[0].includes("{")).sort((a,b)=>b[0].replace(/\{\w+\}/g,"").length-a[0].replace(/\{\w+\}/g,"").length).map(row=>{
 const names:string[]=[];
 const parts=row[0].split(/(\{\w+\})/g).map(part=>/^\{\w+\}$/.test(part)?(names.push(part.slice(1,-1)),"(.+?)"):escape(part));
 return {expression:new RegExp("^"+parts.join("")+"$"),names,row};
});
export function translate(text:string,locale:Language=language()):string {
 if(locale==="pt-BR"||!text)return text;
 const key=text.trim(),row=exact.get(key);
 if(row)return text.replace(key,()=>localized(row,locale));
 for(const pattern of patterns){const match=pattern.expression.exec(key);if(match){
  const result=localized(pattern.row,locale).replace(/\{(\w+)\}/g,(_,name:string)=>match[pattern.names.indexOf(name)+1]??"");
  return text.replace(key,()=>result);
 }}
 if(text.includes(" · "))return text.split(" · ").map(part=>translate(part,locale)).join(" · ");
 const button=/^([○△□X] )(.+)$/.exec(text);
 if(button)return button[1]+translate(button[2],locale);
 return text;
}
export function captureTitle(text:string):string {
 return text==="Captura de tela"||text==="Clipe de jogo"?translate(text):text;
}
export function generatedGameDescription(text:string):string {
 return text==="Dados locais do perfil. Horas baseadas nas sessões registradas."||text==="Instalado, sem sessão registrada."?translate(text):text;
}
