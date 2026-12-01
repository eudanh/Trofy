import {imageError,imageLoaded} from "./image-errors";
import {useAlbumMedia} from "./album-media";
import {MediaPlayer} from "./MediaPlayer";
import {observedFetch} from "./diagnostics";
import { useEffect, useRef, useState } from "react";
import type { Capture, Game, WebTrophy } from "./catalog";
import { Icon, MediaDownload, type WebCatalog } from "./App";
import { useWebLocale } from "./web-language";
import "./trophies.css";

const tiers = { platinum: "Platina", gold: "Ouro", silver: "Prata", bronze: "Bronze" };
const statusLabel = (trophy: WebTrophy) => trophy.stateKnown === false
  ? "Estado indisponível" : trophy.earned ? "Conquistado" : "A conquistar";
export const trophyLink = (id: string) => `#trofeu?id=${encodeURIComponent(id)}`;
export const gameLink = (id: string) => `#jogo?id=${encodeURIComponent(id)}`;
export const gameTrophiesLink = (id: string) => `#trofeus?jogo=${encodeURIComponent(id)}`;

function TrophyEmblem({ trophy }: { trophy: WebTrophy }) {
  return <span className="trophy-emblem tier-tile" data-tier={trophy.tier}>
    {trophy.icon ? <img src={trophy.icon} alt="" loading="lazy" decoding="async" onLoad={imageLoaded} onError={imageError} /> : <Icon name="trophy" />}
  </span>;
}

export function TrophyBrowser({ catalog, gameFilter }: { catalog: WebCatalog; gameFilter: string }) {
  const { t, language } = useWebLocale();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("earned");
  const [limit, setLimit] = useState(60);
  const games = new Map(catalog.games.map(game => [game.id, game]));
  const search = query.trim().toLocaleLowerCase(language);
  const mediaByTrophy = new Map<string, Set<Capture["kind"]>>();
  for (const capture of catalog.captures) {
    for (const id of capture.trophyIds ?? []) {
      const kinds = mediaByTrophy.get(id) ?? new Set();
      kinds.add(capture.kind);
      mediaByTrophy.set(id, kinds);
    }
  }
  const trophies = (catalog.trophies ?? []).filter(trophy =>
    games.has(trophy.gameId)
    && (gameFilter === "all" || trophy.gameId === gameFilter)
    && (!search || [trophy.title, trophy.description, games.get(trophy.gameId)?.title].join(" ").toLocaleLowerCase(language).includes(search))
    && (filter === "all" || (trophy.stateKnown !== false && trophy.earned === (filter === "earned"))));
  return <>
    <div className="intro"><p className="eyebrow">{t("Coleção do perfil")}</p>
      <h1>{t("Troféus")}</h1><p className="muted">{t("Acompanhe seu tempo de jogo e seus troféus.")}</p>
    </div>
    <div className="trophy-controls">
      <label className="trophy-search"><Icon name="search" />
        <input type="search" aria-label={t("Buscar troféu")} placeholder={t("Buscar troféu")} value={query}
          onChange={event => { setQuery(event.target.value); setLimit(60); }} />
      </label>
      <select aria-label={t("Filtrar troféus por jogo")} value={gameFilter} onChange={event => {
        location.hash = event.target.value === "all" ? "trofeus" : gameTrophiesLink(event.target.value).slice(1);
        setLimit(60);
      }}>
        <option value="all">{t("Todos os jogos")}</option>
        {catalog.games.map(game => <option value={game.id} key={game.id}>{game.title}</option>)}
      </select>
      <div className="filters" role="group" aria-label={t("Filtrar troféus")}>
        {[["earned", "Conquistados"], ["pending", "Pendentes"], ["all", "Todas"]].map(([key, label]) =>
          <button key={key} aria-pressed={filter === key} onClick={() => { setFilter(key); setLimit(60); }}>{t(label)}</button>)}
      </div>
    </div>
    <ul className="trophy-browser-list">
      {trophies.slice(0, limit).map(trophy => {
        const kinds = mediaByTrophy.get(trophy.id);
        return <li key={trophy.id}><a href={trophyLink(trophy.id)}>
          <TrophyEmblem trophy={trophy} />
          <span className="trophy-row-copy"><strong>{trophy.title}</strong>
            <span>{games.get(trophy.gameId)?.title} · {t(tiers[trophy.tier])}</span>
            {kinds?.has("video") ? <span className="trophy-media-label"><Icon name="play" />{t("Ver clipe")}</span>
              : kinds?.has("photo") ? <span><Icon name="gallery" /> {t("Fotos vinculadas")}</span>
                : <span>{t(statusLabel(trophy))}</span>}
          </span><Icon name="arrow" />
        </a></li>;
      })}
    </ul>
    {!trophies.length && <p className="empty">{t("Nenhum troféu neste filtro.")}</p>}
    {trophies.length > limit && <button className="primary" onClick={() => setLimit(limit + 60)}>{t("Ver mais troféus")}</button>}
  </>;
}

function TrophyClip({ capture, live }: { capture: Capture; live: boolean }) {
  const { t } = useWebLocale();
  return <div className="trophy-clip">
    <MediaPlayer capture={capture} label={t("Clipe da conquista")}/>
    <MediaDownload capture={capture} live={live} />
  </div>;
}

export function TrophyDetail({ trophy, game, catalog, live, onPhoto, back }: {
  trophy: WebTrophy; game: Game; catalog: WebCatalog; live: boolean; onPhoto: (capture: Capture) => void; back: string;
}) {
  const { t, language } = useWebLocale();
  const media = useAlbumMedia(game.id, catalog.captures, live, true);
  const linked = media.captures.filter(capture => capture.trophyIds?.includes(trophy.id));
  const clips = linked.filter(capture => capture.kind === "video");
  const photos = linked.filter(capture => capture.kind === "photo");
  const date = trophy.earnedAt && Number.isFinite(Date.parse(trophy.earnedAt)) ? new Intl.DateTimeFormat(language, {
    dateStyle: "medium", ...(trophy.earnedAt.includes("T") ? { timeStyle: "short" as const } : { timeZone: "UTC" }),
  }).format(new Date(trophy.earnedAt)) : "";
  return <article className="trophy-detail">
    <a className="trophy-back" href={back}><Icon name="back" />{t("Troféus")}</a>
    <div className="trophy-title"><TrophyEmblem trophy={trophy} /><div>
      <h1>{trophy.title}</h1>
      <a className="trophy-game-link" href={gameLink(game.id)}>{game.title}</a>
      <p className="muted">{t(tiers[trophy.tier])} · {t(statusLabel(trophy))}</p>
    </div></div>
    {trophy.description && <p className="trophy-description">{trophy.description}</p>}
    {trophy.earned && trophy.stateKnown !== false && date && <p className="trophy-earned-date">{t("Conquistado em {date}", { date })}</p>}
    {!!clips.length && <section aria-labelledby="trophy-clip-title">
      <h2 id="trophy-clip-title">{t("Clipe da conquista")}</h2>
      {clips.map(capture => <TrophyClip key={capture.id} capture={capture} live={live} />)}
    </section>}
    {!!photos.length && <section aria-labelledby="trophy-photos-title">
      <h2 id="trophy-photos-title">{t("Fotos vinculadas")}</h2>
      <div className="trophy-photos">{photos.map(capture => <button key={capture.id} aria-label={t(capture.title)}
        onClick={() => onPhoto(capture)}><img src={capture.preview} alt="" loading="lazy" onLoad={imageLoaded} onError={imageError} /></button>)}</div>
    </section>}
    {media.status === "loading" && <p className="trophy-media-status" role="status">{t("Buscando mídias do jogo…")}</p>}
    {media.next&&media.status==="ready"&&<button className="primary" onClick={media.loadMore}>{t("Carregar mais mídias")}</button>}
    {media.status === "error" && <div className="trophy-media-status"><p role="alert">{t("Não foi possível consultar as mídias deste jogo.")}</p>
      <button className="trophy-back" onClick={media.retry}>{t("Tentar novamente")}</button></div>}
    {!linked.length && !media.next && media.status === "ready" && <p className="trophy-media-status">
      {t(live ? "Nenhuma mídia vinculada a este troféu." : "Nenhuma mídia vinculada nesta amostra.")}
    </p>}
  </article>;
}
