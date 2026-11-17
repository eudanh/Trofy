import { createContext, useContext, useEffect, useRef, useState } from "react";
import {useFocus} from "@ps5-react/core";
import type { ReactNode } from "react";
import {normalizePreferences} from "./preferences";
import type {Preferences} from "./preferences";
import {setLanguagePreference} from "./i18n";
export const tones=["Plim","Toque","Clique","Estalo","Cristal"];
export const pulses=[{name:"Pluma",weak:6,ms:35,count:1},{name:"Toque",weak:9,ms:40,count:1},{name:"Pulso",weak:12,ms:45,count:1},{name:"Duplo",weak:10,ms:24,count:2},{name:"Trio",weak:14,ms:20,count:3}];
declare global {var __trofyFeedback:{tone(index:number):boolean;photoOpen?():boolean;pulse(index:number):boolean;vibration?(enabled:boolean):void;light(title:string,enabled:boolean):boolean;readPreferences():string;savePreferences(value:string):boolean;storageReady?():boolean;preferencesState?():number;squareHold?(enabled:boolean,haptics?:boolean):void;squareHoldEnabled?():boolean;holdPulse?(progress:number):void}|undefined;}
const defaults=normalizePreferences(null);
function initial(){try{const raw=globalThis.__trofyFeedback?.readPreferences()??(typeof sessionStorage!=="undefined"?sessionStorage.getItem("trofy-experience"):null);return normalizePreferences(JSON.parse(raw??"null"));}catch{return normalizePreferences(null);}}
const Context=createContext<{preferences:Preferences;update:(p:Partial<Preferences>)=>void;stored:boolean;saving:boolean}>({preferences:defaults,update:()=>{},stored:false,saving:false});
export function ExperienceProvider({children}:{children:ReactNode}){
 const [preferences,setPreferences]=useState(initial);
 setLanguagePreference(preferences.language);
 const [hydrated,setHydrated]=useState(()=>globalThis.__trofyFeedback?.storageReady?.()??true);
 const [stored,setStored]=useState(false),[saving,setSaving]=useState(false);
 useEffect(()=>{
  globalThis.__trofyFeedback?.vibration?.(preferences.vibration);
  if(!preferences.light)globalThis.__trofyFeedback?.light("",false);
 },[preferences.vibration,preferences.light]);
 useEffect(()=>{
  if(hydrated)return;
  const timer=setInterval(()=>{if(globalThis.__trofyFeedback?.storageReady?.()??true){setPreferences(initial());setHydrated(true);}},150);
  return ()=>clearInterval(timer);
 },[hydrated]);
 useEffect(()=>{
  if(!hydrated)return;
  let timer:ReturnType<typeof setInterval>|undefined;
  try{
   const bytes=JSON.stringify(preferences),native=globalThis.__trofyFeedback;
   if(native){
    setStored(native.savePreferences(bytes));
    const refresh=()=>{const state=native.preferencesState?.()??0;setSaving(state===1);if(native.preferencesState)setStored(state===2);if(state!==1&&timer!==undefined)clearInterval(timer);return state;};
    if(refresh()===1)timer=setInterval(refresh,150);
   }else if(typeof sessionStorage!=="undefined"){sessionStorage.setItem("trofy-experience",bytes);setStored(false);}
  }catch{setStored(false);setSaving(false);}
  return ()=>{if(timer!==undefined)clearInterval(timer);};
 },[preferences,hydrated]);
 return <Context.Provider value={{preferences,stored,saving,update:p=>setPreferences(value=>normalizePreferences({...value,...p}))}}>{children}</Context.Provider>;
}
export const useExperience=()=>useContext(Context);
export function playTone(index:number){try{if(index>=0)globalThis.__trofyFeedback?.tone(index);}catch{}}
export const cue={key:5,erase:6,keyboardOpen:7,keyboardClose:8,record:9} as const;
let sectionSoundAt=-Infinity;
export function playSectionTone(index:number){sectionSoundAt=Date.now();playTone(index);}
export function playPhotoBlup(){try{if(globalThis.__trofyFeedback?.photoOpen)globalThis.__trofyFeedback.photoOpen();else playTone(1);}catch{}}
export function pulsePad(index:number){try{if(index>=0)globalThis.__trofyFeedback?.pulse(index);}catch{}}

// Sound follows the focused control or an explicit page/filter change, never
// image arrival. Other screens retain their own feedback behavior.
export function useNavigationSound(prefixes:string[],selection:string,enabled=true){
 const {focusedKey}=useFocus();const {preferences}=useExperience();
 const signature=(focusedKey??"")+"|"+selection;
 const previous=useRef(signature);
 useEffect(()=>{if(previous.current!==signature&&enabled&&Date.now()-sectionSoundAt>=120&&prefixes.some(p=>(focusedKey??"").startsWith(p)))playTone(preferences.sound);previous.current=signature;},[signature,enabled,preferences.sound]);
}
