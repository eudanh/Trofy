import React, {
  useState,
  useEffect,
  useRef,
  createContext,
  useContext,
  useLayoutEffect,
} from "react";
import type { CSSProperties, ReactNode } from "react";
import { ControllerRepeater, sampleController } from "./controller";
type Props = { children?: ReactNode; style?: any; [key: string]: any };
function flatten(value: any): CSSProperties {
  if (Array.isArray(value)) return Object.assign({}, ...value.map(flatten));
  const s = { ...value };
  if(s.borderWidth>0&&!s.borderStyle)s.borderStyle="solid";
  if (s.fontFamily) s.fontFamily = "TrofyInter, sans-serif";
  if (s.lineHeight && s.lineHeight > 4) s.lineHeight = `${s.lineHeight}px`;
  delete s.backgroundGradient;
  return s;
}
export function View({
  children,
  style,
  onPress,
  focusable,
  onFocus,
  onPointerDown,
  onPointerCancel,
  onBlur,
  autoFocus,
  focusKey,
  nextFocusUp,
  nextFocusDown,
  nextFocusLeft,
  nextFocusRight,
  accessibilityLabel,
  disabled,
  ...rest
}: Props) {
  const [focused, setFocused] = useState(false);
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (autoFocus && !document.activeElement?.closest("[data-trofy-focus]"))
      ref.current?.focus();
  }, [autoFocus]);
  const resolved = flatten(
    typeof style === "function" ? style({ focused, pressed: false }) : style,
  );
  const base: CSSProperties = {
    display: "flex",
    flexDirection: "column",
    position: "relative",
    flexShrink: 0,
    minWidth: 0,
    ...resolved,
  };
  if (onPress || focusable)
    return (
      <button
        ref={ref}
        type="button"
        disabled={disabled}
        data-trofy-focus={focusable===false?undefined:focusKey ?? ""}
        tabIndex={focusable===false?-1:undefined}
        data-up={nextFocusUp}
        data-down={nextFocusDown}
        data-left={nextFocusLeft}
        data-right={nextFocusRight}
        aria-label={accessibilityLabel}
        onClick={onPress}
        onPointerDown={onPointerDown}
        onPointerCancel={onPointerCancel}
        onFocus={() => {
          setFocused(true);
          onFocus?.();
        }}
        onBlur={() => {
          setFocused(false);
          onBlur?.();
        }}
        style={{
          margin: 0,
          border: 0,
          background: "transparent",
          padding: 0,
          textAlign: "left",
          color: "inherit",
          ...base,
        }}
      >
        {children}
      </button>
    );
  return <div style={base}>{children}</div>;
}
export function Text({ children, style, numberOfLines }: Props) {
  return (
    <span
      style={{
        display: "block",
        flexShrink: 0,
        whiteSpace: numberOfLines === 1 ? "nowrap" : "pre-wrap",
        ...flatten(style),
        ...(numberOfLines === 1
          ? {
              overflow: "hidden",
              textOverflow: "ellipsis",
            }
          : numberOfLines > 1 ? {
              display: "-webkit-box",
              WebkitLineClamp: numberOfLines,
              WebkitBoxOrient: "vertical",
              overflow: "hidden",
            } : {}),
      }}
    >
      {children}
    </span>
  );
}
export function Image({ source, resizeMode = "cover", style }: Props) {
  return (
    <img
      alt=""
      draggable={false}
      src={typeof source === "string" ? source : source?.uri}
      style={{ flexShrink: 0, objectFit: resizeMode === "stretch" ? "fill" : resizeMode, ...flatten(style) }}
    />
  );
}
export function Svg({ children, style, ...props }: Props) {
  return (
    <svg {...props} aria-hidden="true" style={flatten(style)}>
      {children}
    </svg>
  );
}
export function Path(props: Props) {
  return <path {...props} />;
}
export function Circle(props: Props) {
  return <circle {...props} />;
}
export function Rect(props: Props) {
  return <rect {...props} />;
}
export function ScrollView({ children, style }: Props) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        overflowY: "auto",
        ...flatten(style),
      }}
    >
      {children}
    </div>
  );
}
function MotionView({initial,animate,transition,style,...props}:Props){
  const[mounted,setMounted]=useState(initial===false||initial===undefined);
  useLayoutEffect(()=>{const frame=requestAnimationFrame(()=>setMounted(true));return()=>cancelAnimationFrame(frame);},[]);
  const target=(mounted?animate:initial)||{};
  return <View {...props} style={(state:any)=>({...flatten(typeof style==="function"?style(state):style),opacity:target.opacity??1,transform:`translate(${(target.x??0)*1.25}px,${(target.y??0)*1.25}px) scale(${target.scale??target.scaleX??1},${target.scale??target.scaleY??1}) rotate(${target.rotate??0}deg)`,transition:`transform ${transition?.duration??.3}s cubic-bezier(.2,.72,.18,1) ${transition?.delay??0}s,opacity ${transition?.duration??.3}s ease ${transition?.delay??0}s`})}/>;
}
export const motion={View:MotionView};
export function useFocus(){const[key,setKey]=useState<string|null>(null);useEffect(()=>{const changed=()=>setKey((document.activeElement as HTMLElement)?.dataset.trofyFocus??null);document.addEventListener("focusin",changed);changed();return()=>document.removeEventListener("focusin",changed);},[]);const api=useRef({focus:(target:string)=>{const element=[...document.querySelectorAll<HTMLElement>("[data-trofy-focus]")].find(e=>e.dataset.trofyFocus===target);element?.focus({preventScroll:true});return !!element;},blur:()=>{(document.activeElement as HTMLElement)?.blur();}});return {focusedKey:key,...api.current};}
const RootContext = createContext(false);
const navigationEvents=new Set<(event:any)=>void>();
export function useNavigationEvents(listener:(event:any)=>void){const current=useRef(listener);current.current=listener;useEffect(()=>{const forward=(event:any)=>current.current(event);navigationEvents.add(forward);return()=>{navigationEvents.delete(forward);};},[]);}
function activeNavigationScope(scopes:HTMLElement[],strict:boolean){
  return (strict?scopes.filter(element=>element.dataset.focusScope==="modal").at(-1)??scopes[0]:scopes.at(-1))??document.body;
}
function moveFocus(direction: string,strict:boolean) {
  const current = document.activeElement as HTMLElement;
  const explicit = current?.dataset[direction];
  const scopes = [
    ...document.querySelectorAll<HTMLElement>("[data-focus-scope]"),
  ];
  const scope = activeNavigationScope(scopes,strict);
  const els = [
    ...scope.querySelectorAll<HTMLButtonElement>(
      "[data-trofy-focus]:not(:disabled)",
    ),
  ].filter((x) => {
    const bounds = x.getBoundingClientRect();
    return bounds.width > 0 && bounds.height > 0 && getComputedStyle(x).visibility !== "hidden";
  });
  if (explicit) {
    const target = els.find((el) => el.dataset.trofyFocus === explicit);
    if (target) {
      target.focus();
      return;
    }
    if(strict)return;
  }
  if (!els.includes(current as HTMLButtonElement)) {
    els[0]?.focus();
    return;
  }
  const a = current.getBoundingClientRect();
  const ax = a.x + a.width / 2,
    ay = a.y + a.height / 2;
  const horizontal = direction === "left" || direction === "right";
  const sign = direction === "left" || direction === "up" ? -1 : 1;
  const candidates = els
    .filter((el) => el !== current)
    .map((el) => {
      const b = el.getBoundingClientRect();
      const dx = b.x + b.width / 2 - ax,
        dy = b.y + b.height / 2 - ay;
      return {
        el,
        primary: (horizontal ? dx : dy) * sign,
        secondary: Math.abs(horizontal ? dy : dx),
      };
    })
    .filter((v) => v.primary > 1)
    .sort(
      (a, b) => a.primary + 2 * a.secondary - (b.primary + 2 * b.secondary),
    );
  candidates[0]?.el.focus({ preventScroll: false });
}
export function FocusScope({
  children,
  onBack,
  onAction,
  autoFocus,
  inert,
  trap,
}: Props) {
  const nested = useContext(RootContext);
  const callbacks = useRef({ onBack, onAction });
  callbacks.current = { onBack, onAction };
  const scopeRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (inert) return;
    const prev = document.activeElement as HTMLElement;
    if (autoFocus || trap) {
      scopeRef.current
        ?.querySelector<HTMLButtonElement>("[data-trofy-focus]")
        ?.focus();
    }
    return () => {
      if (trap && prev?.isConnected) prev.focus();
    };
  }, [autoFocus, trap, inert]);
  useEffect(() => {
    if (inert) return;
    const handler = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return;
      const action =
        event.key === "q"
          ? "l1"
          : event.key === "e"
            ? "r1"
            : event.key === "t"
              ? "triangle"
              : event.key.startsWith("square-") ? event.key
              : event.key === "[" ? "l2" : event.key === "]" ? "r2"
                : event.key === "f" ? "square" : event.key === "p" ? "touchpad"
                  : event.key.startsWith("Arrow") ? event.key.slice(5).toLowerCase() : null;
      if (["Backspace", "Escape"].includes(event.key)) {
        if (callbacks.current.onBack?.()) {
          event.preventDefault();
          event.stopPropagation();
        }
      } else if (action && callbacks.current.onAction?.(action)) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    const element = scopeRef.current;
    element?.addEventListener("keydown", handler);
    return () => element?.removeEventListener("keydown", handler);
  }, [inert]);
  if (inert) return <div style={{ display: "none" }} />;
  return (
    <RootContext.Provider value={true}>
      <div
        ref={scopeRef}
        data-focus-scope={trap ? "modal" : nested ? "nested" : "root"}
        style={{ display: "contents" }}
      >
        {children}
      </div>
    </RootContext.Provider>
  );
}
export function Preview({ children, lab = false, strictNavigation = false }: { children: ReactNode; lab?: boolean; strictNavigation?:boolean }) {
  const [controller, setController] = useState(false);
  const previewRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(
    Math.min(window.innerWidth / 1600, (window.innerHeight - 40) / 900),
  );
  useLayoutEffect(() => {
    const resize = () =>
      setScale(
        Math.max(
          0.2,
          Math.min(window.innerWidth / 1600, (window.innerHeight - 40) / 900),
        ),
      );
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || (e.target as HTMLElement)?.isContentEditable) return;
      if (e.key.startsWith("Arrow")) {
        e.preventDefault();
        const direction=e.key.replace("Arrow", "").toLowerCase(),before=document.activeElement;
        moveFocus(direction,strictNavigation);
        for(const listener of navigationEvents)listener({type:before===document.activeElement?"blocked":"move",direction});
      } else if(e.key==="["||e.key==="]"){for(const listener of navigationEvents)listener({type:"action",action:e.key==="]"?"r2":"l2",handled:false});e.preventDefault();}
    };
    window.addEventListener("keydown", onKey);
    let raf = 0;
    let connected = false;
    let wasUsable=false;
    let activePad: number | undefined;
    const repeat = new ControllerRepeater();
    let previousFocus=document.activeElement;
    const sendKey = (key: string) => {
      if(key.startsWith("square-progress-")){globalThis.__trofyFeedback?.holdPulse?.(Math.max(.01,Number(key.slice(16))/100));}
      if(key==="square-cancel"){globalThis.__trofyFeedback?.holdPulse?.(0); if(!document.activeElement?.getAttribute("data-trofy-focus")?.startsWith("library-cover-"))return;}
      const scopes = [...document.querySelectorAll<HTMLElement>("[data-focus-scope]")];
      const scope = activeNavigationScope(scopes,strictNavigation);
      let target = document.activeElement as HTMLElement | null;
      if (!target || !scope.contains(target)) {
        target = [...scope.querySelectorAll<HTMLButtonElement>("[data-trofy-focus]:not(:disabled)")].find(e => e.getBoundingClientRect().width > 0) ?? null;
        target?.focus();
      }
      if (key === "Enter") target?.click();
      else (target ?? scope).dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
    };
    const loop = (now: number) => {
      const pad = [...(navigator.getGamepads?.() ?? [])].find(pad => pad?.connected);
      if (!!pad !== connected) { connected = !!pad; setController(connected); }
      if (pad?.index !== activePad) { repeat.reset(); activePad = pad?.index; }
      if(document.activeElement!==previousFocus){
        repeat.cancelSquare();
        sendKey("square-cancel");
        previousFocus=document.activeElement;
      }
      if (pad && !document.hidden && document.hasFocus()) {
        for (const key of repeat.step(sampleController(pad), now,globalThis.__trofyFeedback?.squareHoldEnabled?.()??false)) sendKey(key);
      } else {
        if(wasUsable)sendKey("square-cancel");
        repeat.reset();
      }
      wasUsable=!!pad&&!document.hidden&&document.hasFocus();
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      window.removeEventListener("keydown", onKey);
      cancelAnimationFrame(raf);
    };
  }, [strictNavigation]);
  return (
    <div ref={previewRef} className="preview-shell">
      <div
        className="trofy-stage"
        style={{ width: 1600 * scale, height: 900 * scale }}
      >
        <div className="trofy-canvas" style={{ transform: `scale(${scale})` }}>
          {children}
        </div>
      </div>
      <div className="preview-note">
        {lab ? <><span>Avaliação no PC · Dados ilustrativos</span><span>← → navegar · Enter abrir · Esc voltar · [ ] trocar jogo · O opções</span><span>{controller ? "Controle conectado" : "Conecte o controle e pressione X"}</span><a href="/">Visual atual</a><button type="button" onClick={() => { if (document.fullscreenElement) void document.exitFullscreen(); else void previewRef.current?.requestFullscreen?.().catch(() => {}); }}>Tela cheia</button></> : <>Prévia do app para TV · Setas para navegar · Enter para abrir · Esc para voltar · Q / E para alternar menus · {controller ? "Controle conectado" : "Controle também aceito"}</>}
      </div>
    </div>
  );
}

