import {useEffect,useState} from "react";
import logo from "./branding/trofy-logo-01.png";
import "./brand-loading.css";

export function BrandLoading(){
 const [run,setRun]=useState(0),[done,setDone]=useState(false);
 const replay=()=>{setDone(false);setRun(n=>n+1);};
 useEffect(()=>{const timer=setTimeout(()=>setDone(true),5600);return()=>clearTimeout(timer);},[run]);
 useEffect(()=>{const key=(e:KeyboardEvent)=>{if(e.key===" "&&e.target===document.body){e.preventDefault();setDone(true);}if(e.key==="r"||e.key==="R")replay();};window.addEventListener("keydown",key);return()=>window.removeEventListener("keydown",key);},[]);
 return <section className={`brand-loading ${done?"brand-done":""}`} aria-label="Prévia da abertura do Trofy">
  <div className="brand-kicker">IDENTIDADE TROFY · PRÉVIA DA ANIMAÇÃO</div>
  <div className="brand-center" key={run}>
   <div className="brand-emblem">
    {(["left","right"] as const).map(side=><div key={side} className={`brand-rays brand-rays-${side}`} aria-hidden="true">
     {[0,1,2].map(i=><span key={i} style={{"--ray":i} as React.CSSProperties}><i/></span>)}
    </div>)}
    <svg className="brand-mark" width={320} height={320} viewBox="0 0 1254 1254" role="img" aria-label="Troféu com a letra T integrada">
     <defs><filter id="brand-white-mark" colorInterpolationFilters="sRGB">
      {/* Render the approved white silhouette alone; preserve the original
          blue square image unchanged for the application icon. */}
      <feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  1.18 0 0 0 -0.18"/>
     </filter></defs>
     <image href={logo} width="1254" height="1254" filter="url(#brand-white-mark)"/>
    </svg>
   </div>
   <h1>Trofy</h1>
   <p role="status">{done?"Cada jogo, uma história.":"Carregando sua história…"}</p>
  </div>
  <div className="brand-preview-controls">
   <span>Três raios de cada lado · Sem som</span>
   <button data-trofy-focus="brand-replay" onClick={replay}>Repetir</button>
   <button data-trofy-focus="brand-finish" onClick={()=>setDone(true)}>Concluir agora</button>
  </div>
 </section>;
}
