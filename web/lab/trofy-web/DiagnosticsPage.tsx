import {useRef, useState, useSyncExternalStore} from "react";
import {clearDiagnostics, diagnosticSnapshot, diagnosticsText, setDiagnostics, subscribeDiagnostics} from "./diagnostics";
import {useWebLocale} from "./web-language";

export function DiagnosticsPage() {
  const {t} = useWebLocale();
  const state = useSyncExternalStore(subscribeDiagnostics, diagnosticSnapshot);
  const [copied,setCopied] = useState(false), [manual,setManual] = useState("");
  const text = useRef<HTMLTextAreaElement>(null);
  async function copy() {
    const report=diagnosticsText();
    try { await navigator.clipboard.writeText(report); setCopied(true); }
    catch { setManual(report); requestAnimationFrame(()=>{text.current?.select();try{setCopied(document.execCommand("copy"));}catch{setCopied(false);}}); }
  }
  return <article className="diagnostics-page">
    <h1>{t("Diagnóstico web")}</h1>
    <p className="muted">{t("Registros deste navegador, sem consultas adicionais ao PS5.")}</p>
    <div className="diagnostics-actions">
      <button className="primary" aria-pressed={state.enabled} onClick={()=>{setDiagnostics(!state.enabled);setCopied(false);setManual("");}}>{t(state.enabled?"Desativar diagnóstico":"Ativar diagnóstico")}</button>
      <button onClick={()=>void copy()}>{t(copied?"Copiado":"Copiar registros")}</button>
      <button onClick={()=>{clearDiagnostics();setManual("");setCopied(false);}}>{t("Limpar registros")}</button>
    </div>
    <p role="status">{t(state.enabled?"Diagnóstico ativo":"Diagnóstico desativado")}</p>
    {manual&&<textarea ref={text} readOnly value={manual} aria-label={t("Registros do diagnóstico")} onFocus={event=>event.currentTarget.select()} />}
    <p className="muted">{t("Os registros são apagados ao fechar ou atualizar a página.")}</p>
    <ol className="diagnostics-events">{[...state.events].reverse().map((event,index)=><li key={event.at+index}>
      <strong>{event.code}</strong><span>{event.operation} · {new Date(event.at).toLocaleTimeString()}</span>
      <pre>{JSON.stringify(event.details,null,2)}</pre>
    </li>)}</ol>
  </article>;
}
