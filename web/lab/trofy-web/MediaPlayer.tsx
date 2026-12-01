import {useEffect,useRef,useState,useSyncExternalStore} from "react";
import type {Capture} from "./catalog";
import {diagnosticSnapshot,recordDiagnostic,subscribeDiagnostics} from "./diagnostics";
import {useWebLocale} from "./web-language";

export function MediaPlayer({capture,label}:{capture:Capture;label?:string}){
 const {t}=useWebLocale();
 const diagnostic=useSyncExternalStore(subscribeDiagnostics,diagnosticSnapshot);
 const ref=useRef<HTMLVideoElement>(null), wantsPlay=useRef(false);
 const [attempt,setAttempt]=useState(0),[failure,setFailure]=useState(""),[showHelp,setShowHelp]=useState(false);
 useEffect(()=>{
  const player=ref.current;if(!player)return;
  let active=true,timer:number|undefined,lastTime=0;
  const data=()=>({attempt,mediaCode:player.error?.code??0,readyState:player.readyState,networkState:player.networkState,currentTime:player.currentTime,duration:player.duration,buffered:player.buffered.length});
  const clear=()=>{window.clearTimeout(timer);timer=undefined;};
  const fail=(code:string)=>{if(!active)return;clear();wantsPlay.current=false;setFailure(code);recordDiagnostic(code,"player",data());player.pause();};
  const wait=()=>{if(!active||player.paused&&!wantsPlay.current||timer!==undefined)return;timer=window.setTimeout(()=>fail("MEDIA_TIMEOUT"),30_000);};
  const play=()=>{wantsPlay.current=true;setFailure("");wait();recordDiagnostic("MEDIA_PLAY","player",data());};
  const playing=()=>{clear();wantsPlay.current=false;setFailure("");recordDiagnostic("MEDIA_PLAYING","player",data());};
  const ready=()=>{clear();};
  const pause=()=>{clear();wantsPlay.current=false;};
  const error=()=>fail(`MEDIA_${player.error?.code??0}`);
  const time=()=>{if(player.currentTime>lastTime+.1){lastTime=player.currentTime;clear();}};
  const events:{[name:string]:EventListener}={play,playing,canplay:ready,loadeddata:ready,pause,ended:pause,error,waiting:wait,stalled:wait,seeking:wait,timeupdate:time};
  for(const [name,fn]of Object.entries(events))player.addEventListener(name,fn);
  if(wantsPlay.current){wait();void player.play().catch(error=>{
   if(!active)return;
   if(error instanceof DOMException&&error.name==="NotAllowedError")fail("MEDIA_GESTURE");
   else if(!(error instanceof DOMException&&error.name==="AbortError"))fail("MEDIA_PLAY_REJECTED");
  });}
  return()=>{active=false;clear();for(const[name,fn]of Object.entries(events))player.removeEventListener(name,fn);player.pause();player.removeAttribute("src");player.load();};
 },[capture.id,capture.source,attempt]);
 const message=failure==="MEDIA_TIMEOUT"?"O vídeo demorou demais para responder.":failure==="MEDIA_3"?"O navegador não conseguiu decodificar este vídeo.":failure==="MEDIA_4"?"Este navegador não suporta o formato deste vídeo. Use o botão de baixar.":failure==="MEDIA_GESTURE"?"Toque em reproduzir para iniciar o vídeo.":"O clipe não carregou desta vez.";
 return <div className="web-player">
  <video key={capture.id+":"+attempt} ref={ref} controls playsInline preload="metadata" poster={capture.preview} src={capture.source} aria-label={label??t("Clipe de vídeo")}/>
  {failure&&<div className="playback-error"><p role="alert">{t(message)} {diagnostic.enabled&&<code>{failure}</code>}</p>
   <div className="playback-actions">
    <button className="primary" onClick={()=>{wantsPlay.current=true;setFailure("");setShowHelp(false);setAttempt(value=>value+1);}}>{t("Tentar reproduzir")}</button>
    <button type="button" className="playback-help-toggle" aria-expanded={showHelp} onClick={()=>setShowHelp(v=>!v)}>{t("Por que este vídeo não abriu?")}</button>
   </div>
   {showHelp&&<div className="playback-help">
    <p>{t("Possíveis motivos:")}</p>
    <ul>
     <li>{t("Formato do PS5 (WebM 4K/HDR ou HEVC) não suportado pelo navegador deste aparelho.")}</li>
     <li>{t("Arquivo muito grande para carregar rápido no Wi-Fi.")}</li>
     <li>{t("Dica: use Baixar clipe para assistir no player do aparelho ou abra pelo computador.")}</li>
    </ul>
   </div>}
   {diagnostic.enabled&&<a href="#diagnostico">{t("Ver diagnóstico")}</a>}
  </div>}
 </div>;
}
