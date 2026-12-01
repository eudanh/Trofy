import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { CSSProperties, KeyboardEvent } from "react";
import { FocusScope } from "@ps5-react/core";
import { Icon, TrophyArtwork, tierColor, tierLabels } from "../../trofy/ui";
import { ConsoleHeader } from "../../trofy/console-header";
import { complete, gameHours, normalized, percent, playedDate } from "../../trofy/model";
import type { Game, Trophy } from "../../trofy/model";
import type { ScreenProps } from "../../trofy/screens";
import { gameImages } from "./assets";
import { coverPlacement, useCarouselMotion } from "./carousel-motion";
import { useNavigationSound } from "./navigation-sound";

type Props = ScreenProps & {
  index: number;
  setIndex: (index: number) => void;
  filter: boolean;
  setFilter: (filter: boolean) => void;
  query: string;
  search: () => void;
  clear: () => void;
  openTrophies?: (game: Game) => void;
};

function highlights(trophies: Trophy[], id: string) {
  const earned = trophies.filter(t => t.gameId === id && t.earned && t.stateKnown !== false);
  const first = earned[0];
  const different = earned.find(t => t.tier !== first?.tier);
  return [first, different, ...earned].filter((t, i, a): t is Trophy => !!t && a.findIndex(v => v?.id === t.id) === i).slice(0, 3);
}

function CalendarIcon() {
  return <svg width="31" height="31" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 2v6m10-6v6M3 10h18m-13 4h2m4 0h2m-8 3h2m4 0h2"/></svg>;
}

function GameBackground({ source }: { source?: string }) {
  const [layers, setLayers] = useState<{ current?: string; previous?: string }>({ current: source });
  useEffect(() => {
    let active = true;
    const reveal = () => {
      if (active) setLayers(value => value.current === source ? value : { current: source, previous: value.current });
    };
    if (!source) reveal();
    else {
      const image = new window.Image();
      image.src = source;
      void image.decode().then(reveal).catch(() => { /* retain the current backdrop if the new source fails */ });
    }
    return () => { active = false; };
  }, [source]);
  useEffect(() => {
    if (!layers.previous) return;
    const old = layers.previous;
    const timer = setTimeout(() => setLayers(value => value.previous === old ? { current: value.current } : value), 520);
    return () => clearTimeout(timer);
  }, [layers.previous, layers.current]);
  return <>
    {layers.previous ? <img key={layers.previous} className="lab-background lab-background-out" src={layers.previous} alt="" draggable={false}/> : null}
    {layers.current ? <img key={layers.current} className="lab-background lab-background-in" src={layers.current} alt="" draggable={false}/> : null}
  </>;
}

export function CandidateLibrary({ p, s, go, open, inspect, index, setIndex, filter, setFilter, query, search, clear, openTrophies }: Props) {
  const [options, setOptions] = useState(false);
  const covers = useRef(new Map<string, HTMLButtonElement>());
  const track = useRef<HTMLDivElement>(null);
  const sound = useNavigationSound();
  const pointerSelecting = useRef(false);
  const needFocus = useRef(true);
  const direction = useRef(1);
  const list = s.games.filter(g => (!filter || complete(g)) && normalized(g.title).includes(normalized(query)));
  const position = Math.max(0, Math.min(index, list.length - 1));
  const game = list[position];
  const signature = list.map(item => item.id).join(":");
  const [motion, setMotion] = useState({ signature, position, cursor: position });
  let currentMotion = motion;
  // Virtual occurrences stay keyed to their place in the circular sequence.
  // Recycling happens outside the visible area, never across its centre.
  if (motion.signature !== signature) {
    currentMotion = { signature, position, cursor: position };
    setMotion(currentMotion);
  } else if (motion.position !== position) {
    let step = (position - motion.position + list.length) % list.length;
    if (step > list.length / 2 || step === list.length / 2 && direction.current < 0) step -= list.length;
    currentMotion = { signature, position, cursor: motion.cursor + step };
    setMotion(currentMotion);
  }
  const cursor = currentMotion.cursor;
  const visualCursor = useCarouselMotion(cursor, signature, covers, track);
  // Keep both the visible and arriving windows during fast input. At most
  // fourteen covers exist, regardless of the size of the user's collection.
  const windowAt = (center: number) => Array.from({ length: 7 }, (_, i) => center + i - 3);
  const occurrences = !list.length ? [] : list.length === 1 ? [cursor] : [...new Set([...windowAt(cursor), ...windowAt(Math.round(visualCursor))])];
  const cards = game ? highlights(s.trophies, game.id) : [];
  const previousGame = game && list[(position + list.length - 1) % list.length];
  const nextGame = game && list[(position + 1) % list.length];
  const theme = {
    "--lab-bg": p.bg, "--lab-paper": p.card, "--lab-ink": p.ink, "--lab-muted": p.muted,
    "--lab-blue": p.accent, "--lab-line": p.line, "--lab-soft": p.soft,
    "--lab-night": p.bg === "#000000" ? "1" : "0",
  } as CSSProperties;
  useEffect(() => {
    if (index !== position && list.length) setIndex(position);
  }, [index, position, list.length, setIndex]);
  useLayoutEffect(() => {
    if (!game || !needFocus.current) return;
    covers.current.get(String(cursor))?.focus({ preventScroll: true });
    needFocus.current = false;
  }, [game?.id, cursor]);

  function select(value: number, focus = true) {
    if (!list.length) return;
    needFocus.current = focus;
    direction.current = Math.sign(value - position) || direction.current;
    const target = (value + list.length) % list.length;
    if (target !== position) { sound.play(); sound.pulse(); }
    if (target === position && focus) covers.current.get(String(cursor))?.focus({ preventScroll: true });
    setIndex(target);
  }
  function onKey(event: KeyboardEvent<HTMLDivElement>) {
    if (event.defaultPrevented) return;
    const key = event.key;
    if (options) {
      if (key === "o" || key === "O") { event.preventDefault(); event.stopPropagation(); setOptions(false); }
      return;
    }
    const coverFocused = (event.target as HTMLElement).closest("[data-lab-cover]");
    const highlightsFocused = (event.target as HTMLElement).closest(".lab-highlights");
    if (coverFocused && key === "ArrowDown") {
      const highlights = event.currentTarget.querySelector<HTMLButtonElement>(".lab-highlight, [data-trofy-focus='lab-all-trophies']");
      const firstTrophy = event.currentTarget.querySelector<HTMLButtonElement>(".lab-highlight") ?? highlights;
      if (firstTrophy) { event.preventDefault(); event.stopPropagation(); firstTrophy.focus({ preventScroll: true }); }
    } else if (highlightsFocused && key === "ArrowUp") {
      event.preventDefault(); event.stopPropagation(); covers.current.get(String(cursor))?.focus({ preventScroll: true });
    } else if (highlightsFocused && (key === "ArrowLeft" || key === "ArrowRight")) {
      const targets = [...highlightsFocused.querySelectorAll<HTMLButtonElement>(".lab-highlight, [data-trofy-focus='lab-all-trophies']")];
      const current = targets.indexOf(event.target as HTMLButtonElement);
      const next = Math.max(0, Math.min(targets.length - 1, current + (key === "ArrowRight" ? 1 : -1)));
      event.preventDefault(); event.stopPropagation(); targets[next]?.focus({ preventScroll: true });
    } else if (key === "[" || key === "]" || coverFocused && (key === "ArrowLeft" || key === "ArrowRight")) {
      event.preventDefault(); event.stopPropagation(); select(position + (key === "[" || key === "ArrowLeft" ? -1 : 1));
    } else if (key === "o" || key === "O" || key === "f" || key === "F") {
      event.preventDefault(); event.stopPropagation(); setOptions(true);
    } else if (key === "t" || key === "T") {
      event.preventDefault(); event.stopPropagation(); search();
    }
  }
  function trophyPage() { if (game) (openTrophies ?? open)(game); }
  function navigate(page: Parameters<typeof go>[0]) { setOptions(false); go(page); }

  return <div className="lab-host" style={theme} onKeyDown={onKey} onPointerDownCapture={sound.prime} onKeyDownCapture={sound.prime}>
    <div className="lab-shared-header"><ConsoleHeader p={p} s={s} page="games" home={false} go={go} search={search}/></div>
    <div className="lab-library" data-active-game={game?.id ?? ""}>
    <GameBackground source={game ? gameImages(game.id)?.hero : undefined}/>
    <div className="lab-wash"/>
    <div className="lab-carousel" aria-label="Selecionar jogo">
      <div ref={track} className="lab-cover-track" style={{ transform: `translate3d(${-cursor * 240}px,0,0)` }}>
      {occurrences.map(occurrence => {
        const i = ((occurrence % list.length) + list.length) % list.length;
        const item = list[i], delta = occurrence - cursor;
        const slot = coverPlacement(delta), selected = delta === 0;
        const edge = Math.abs(delta) >= 3;
        return <button key={`${signature}:${occurrence}`} ref={node => { if (node) covers.current.set(String(occurrence), node); else covers.current.delete(String(occurrence)); }} type="button"
          className={`lab-cover${selected ? " lab-cover-active" : ""}${edge ? " lab-cover-edge" : ""}`} data-trofy-focus={edge ? undefined : `lab-cover-${item.id}`} data-lab-cover={edge ? undefined : item.id} data-occurrence={occurrence}
          aria-hidden={edge || undefined} tabIndex={edge ? -1 : undefined}
          aria-label={selected ? `Abrir registro de ${item.title}` : `Selecionar ${item.title}`} aria-pressed={selected}
          onPointerDown={() => { pointerSelecting.current = true; }} onPointerCancel={() => { pointerSelecting.current = false; }}
          onFocus={() => { if (!edge && !selected && !pointerSelecting.current) select(position + delta, false); }} onClick={() => { pointerSelecting.current = false; if (selected) open(item); else select(position + delta); }}
          style={{ left: occurrence * 240, width: slot.w, height: slot.h, zIndex: 8 - Math.abs(delta), transform: `translate3d(${slot.x - delta * 240}px,${slot.y}px,0) perspective(900px) rotateY(${slot.turn}deg)` }}>
          {gameImages(item.id)?.cover || item.cover ? <img src={gameImages(item.id)?.cover ?? item.cover} alt="" draggable={false}/> : <span className="lab-missing"><Icon name="game" size={60} color={p.muted}/>{item.title}</span>}
          <span className="lab-platform">{item.platform}</span>
        </button>;
      })}
      </div>
      <div className="lab-edge-fade lab-edge-fade-left"/><div className="lab-edge-fade lab-edge-fade-right"/>
      <div className="lab-switch lab-switch-left"><button type="button" data-trofy-focus="lab-previous" aria-label={previousGame ? `Jogo anterior: ${previousGame.title}` : "Jogo anterior"} onClick={() => select(position - 1)} disabled={list.length < 2}><kbd>L2</kbd><Icon name="back" size={30} color={p.ink}/></button><span>Jogo<br/>anterior</span></div>
      <div className="lab-switch lab-switch-right"><button type="button" data-trofy-focus="lab-next" aria-label={nextGame ? `Próximo jogo: ${nextGame.title}` : "Próximo jogo"} onClick={() => select(position + 1)} disabled={list.length < 2}><kbd>R2</kbd><Icon name="arrow" size={30} color={p.ink}/></button><span>Próximo<br/>jogo</span></div>
      {!game ? <div className="lab-empty"><h1>Nenhum jogo encontrado</h1><button type="button" data-trofy-focus="lab-reset" onClick={() => { setFilter(false); clear(); }}>Mostrar todos os jogos</button></div> : null}
    </div>
    {game ? <>
      <section key={game.id} className="lab-game-info" aria-label="Informações do jogo selecionado">
        <div className="lab-game-art">{gameImages(game.id)?.cover || game.cover ? <img src={gameImages(game.id)?.cover ?? game.cover} alt=""/> : <Icon name="game" size={45} color={p.muted}/>}</div>
        <div className="lab-game-name" aria-live="polite"><h1>{game.title}</h1><span>{game.platform}</span></div>
        <div className="lab-info-metric"><Icon name="clock" size={31} color={p.muted}/><div><strong>{gameHours(game)}</strong><small>jogadas</small></div></div>
        <div className="lab-info-metric lab-info-date"><CalendarIcon/><div><strong style={{ fontSize: playedDate(game.lastPlayed).length > 15 ? 15 : 22 }}>{playedDate(game.lastPlayed)}</strong><small>última sessão</small></div></div>
        <div className="lab-info-metric"><Icon name="trophy" size={31} color={p.muted}/><div><strong>{game.total ? `${game.earned} / ${game.total}` : "—"}</strong><small>{game.trophiesKnown === false ? "troféus · parcial" : "troféus"}</small></div></div>
        <div className="lab-info-completion"><svg width="84" height="84" viewBox="0 0 88 88" aria-hidden="true"><circle cx="44" cy="44" r="35" fill="none" stroke={p.soft} strokeWidth="8"/><circle cx="44" cy="44" r="35" pathLength="100" fill="none" stroke={p.accent} strokeWidth="8" strokeLinecap="round" strokeDasharray={`${game.total ? percent(game) : 0} 100`} transform="rotate(-90 44 44)"/></svg><div><strong>{game.total ? `${percent(game)}%` : "—"}</strong><small>{game.trophiesKnown === false ? "leitura parcial" : "da coleção"}</small></div></div>
      </section>
      <section className="lab-highlights" aria-label="Troféus em destaque"><div className="lab-highlights-heading"><h2>Troféus em destaque</h2><button type="button" data-trofy-focus="lab-all-trophies" onClick={trophyPage}>Ver todos os troféus <Icon name="arrow" size={21} color={p.accent}/></button></div><div className="lab-highlight-list">
        {cards.map(t => <button key={t.id} type="button" data-trofy-focus={`lab-trophy-${t.id}`} className="lab-highlight" aria-label={`Ver conquista: ${t.title}`} onClick={() => inspect(t)}><TrophyArtwork trophy={t} p={p} size={58}/><span><strong>{t.title}</strong><small style={{ color: tierColor[t.tier] }}>{tierLabels[t.tier]} <span style={{ color: p.accent }}>· Conquistado</span></small></span><Icon name="check" size={23} color={p.accent}/></button>)}
        {!cards.length ? <span className="lab-no-trophies">Nenhuma conquista confirmada disponível para destacar.</span> : null}
      </div></section>
    </> : null}
    <footer className="lab-footer"><button type="button" data-trofy-focus="lab-open" onClick={() => game && open(game)} disabled={!game}><kbd>×</kbd>Abrir registro</button><button type="button" data-trofy-focus="lab-back" onClick={() => go("home")}><kbd>○</kbd>Voltar</button><button type="button" data-trofy-focus="lab-options" onClick={() => setOptions(true)}><kbd>≡</kbd>Menu de opções</button></footer>
    {options ? <div className="lab-modal"><FocusScope autoFocus trap onBack={() => { setOptions(false); return true; }}><section className="lab-options" aria-label="Opções da biblioteca"><h2>Biblioteca</h2><button type="button" data-trofy-focus="lab-options-close" onClick={() => setOptions(false)}>Voltar à coleção</button><button type="button" data-trofy-focus="lab-options-filter" aria-pressed={filter} onClick={() => { setFilter(!filter); setOptions(false); }}>{filter ? "Mostrar todos os jogos" : "Mostrar coleções completas"}</button><button type="button" data-trofy-focus="lab-options-search" onClick={() => { setOptions(false); search(); }}>Buscar jogo</button>{query ? <button type="button" data-trofy-focus="lab-options-clear" onClick={() => { clear(); setOptions(false); }}>Limpar busca: {query}</button> : null}<button type="button" data-trofy-focus="lab-options-sound" aria-pressed={sound.enabled} onClick={sound.toggle}>Som de navegação: {sound.enabled ? "ligado" : "desligado"}</button><button type="button" data-trofy-focus="lab-options-activity" onClick={() => navigate("activity")}>Atividade</button><button type="button" data-trofy-focus="lab-options-stats" onClick={() => navigate("stats")}>Estatísticas</button><button type="button" data-trofy-focus="lab-options-settings" onClick={() => navigate("settings")}>Aparência e configurações</button></section></FocusScope></div> : null}
    </div>
  </div>;
}
