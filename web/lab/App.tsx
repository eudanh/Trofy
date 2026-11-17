// Browser-only orchestration copied from Trofy 0.2.11. Native entry is unchanged.
import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { View, FocusScope, motion } from "@ps5-react/core";
import { Home } from "../../trofy/home";
import { useHomeArt } from "../../trofy/home-art";
import { InterfaceBoundary } from "../../trofy/interface-boundary";
import { ConsoleHeader, CollectionMetrics } from "../../trofy/console-header";
import { TrophyDetail } from "../../trofy/trophy-detail";
import { Diagnostics } from "../../trofy/diagnostics";
import type { Game, Memory, Trophy } from "../../trofy/model";
import { playedDate } from "../../trofy/model";
import {
  boundedStartup,
  readStartup,
  emptySnapshot,
  demoSnapshot,
  STARTUP_BUDGET_MS,
} from "../../trofy/startup";
import type { Snapshot } from "../../trofy/startup";
import {
  MemoryImage,
  Box,
  Button,
  Empty,
  Icon,
  Label,
  Panel,
  Pill,
  palettes,
  tierColor,
} from "../../trofy/ui";
import {
  Games,
  Trophies,
  Gallery,
  GameSummary,
  Activity,
  Stats,
} from "../../trofy/screens";
import type { Page, ScreenProps } from "../../trofy/screens";
import { CandidateLibrary } from "./library";
import { GameAmbient, GameEntryOverlay, useGameEntry } from "./game-entry";
import { ExperienceSettings } from "./experience-settings";
import { GameMemories, memoriesPerPage } from "./game-memories";

const nav: { id: Page; label: string; icon: string }[] = [
  { id: "home", label: "Início", icon: "home" },
  { id: "games", label: "Jogos", icon: "game" },
  { id: "trophies", label: "Conquistas", icon: "trophy" },
  { id: "gallery", label: "Galeria", icon: "image" },
  { id: "activity", label: "Atividade", icon: "activity" },
  { id: "stats", label: "Estatísticas", icon: "chart" },
];
export default function App() {
  return <InterfaceBoundary><TrofyApp /></InterfaceBoundary>;
}
function TrofyApp() {
  const entry = useGameEntry();
  const [experienceSettings, setExperienceSettings] = useState(false);
  const [memoryPage, setMemoryPage] = useState(0);
  const localSnapshot = useRef<Snapshot>(emptySnapshot);
  const [libraryPage, setLibraryPage] = useState(0);
  const [momentLimit, setMomentLimit] = useState(6);
  const [homeMomentPage, setHomeMomentPage] = useState(0);
  const [page, setPage] = useState<Page>("games"),
    [selected, setSelected] = useState<Game | null>(null),
    [trophy, setTrophy] = useState<Trophy | null>(null),
    [image, setImage] = useState<Memory | null>(null),
    [snapshot, setSnapshot] = useState<Snapshot>(emptySnapshot),
    [opening, setOpening] = useState(true),
    [splashExit, setSplashExit] = useState(false),
    [theme, setTheme] = useState<"blue" | "night">("blue"),
    [gameFilter, setGameFilter] = useState(false),
    [trophyFilter, setTrophyFilter] = useState("Todas"),
    [trophyGame, setTrophyGame] = useState("all"),
    [trophyPage, setTrophyPage] = useState(0),
    [query, setQuery] = useState(""),
    [keyboard, setKeyboard] = useState(false),
    [draft, setDraft] = useState(""),
    [detailTab, setDetailTab] = useState("Resumo");
  const p = palettes[theme];
  const homeArt = useHomeArt(snapshot.games[0]);
  useEffect(() => setHomeMomentPage(0), [snapshot.games[0]?.id]);
  useEffect(() => setLibraryPage(0), [query, gameFilter]);
  useEffect(() => {
    let active = true;
    let reveal: ReturnType<typeof setTimeout>,
      done: ReturnType<typeof setTimeout>;
    boundedStartup(readStartup, STARTUP_BUDGET_MS).then(({ snapshot: s, timedOut }) => {
      if (!active) return;
      const loaded = s.diagnostics ? s : {
        ...s,
        diagnostics: [timedOut ? "STARTUP:TIMEOUT" : s.mode === "demo" ? "PREVIEW:DEMO" : s.mode === "live" ? "READER:NO_CODES" : "STARTUP:FAILED"],
      };
      localSnapshot.current = loaded;
      setSnapshot(loaded);
      reveal = setTimeout(() => {
        if (!active) return;
        setSplashExit(true);
        done = setTimeout(() => {
          if (active) setOpening(false);
        }, 260);
      }, 750);
    });
    return () => {
      active = false;
      clearTimeout(reveal);
      clearTimeout(done);
    };
  }, []);
  function go(next: Page) {
    setExperienceSettings(false);
    entry.clear();
    setPage(next);
    setSelected(null);
    setImage(null);
    setTrophy(null);
    setTrophyPage(0);
    setKeyboard(false);
  }
  function open(g: Game) {
    if (page === "games" && !selected) entry.start(document.querySelector<HTMLElement>(".lab-cover-active"));
    setSelected(g);
    setDetailTab("Resumo");
    setMemoryPage(0);
    setTrophyPage(0);
  }
  function closeGame() { entry.clear(); setSelected(null); }
  function search() {
    setDraft(query);
    setKeyboard(true);
  }
  function back() {
    if (keyboard) {
      setKeyboard(false);
      return true;
    }
    if (image) {
      setImage(null);
      return true;
    }
    if (trophy) { setTrophy(null); return true; }
    if (selected) {
      closeGame();
      return true;
    }
    if (page === "settings" && experienceSettings) { setExperienceSettings(false); return true; }
    if (page !== "home") {
      go(page === "diagnostics" ? "settings" : "home");
      return true;
    }
    return false;
  }
  function tabs(action: string) {
    if (keyboard || image || opening) return false;
    if (action !== "l1" && action !== "r1") return false;
    if (selected) {
      const detailTabs = ["Resumo", "Troféus", "Memórias"];
      setDetailTab(
        detailTabs[
          (detailTabs.indexOf(detailTab) + (action === "r1" ? 1 : 2)) % 3
        ],
      );
      setTrophyPage(0);
    } else {
      const i = Math.max(
        0,
        nav.findIndex((n) => n.id === page),
      );
      go(nav[(i + (action === "r1" ? 1 : 5)) % 6].id);
    }
    return true;
  }
  function detailKeys(event: KeyboardEvent<HTMLDivElement>) {
    if (event.defaultPrevented || !selected || keyboard || image || trophy || opening || (event.key !== "[" && event.key !== "]")) return;
    const step = event.key === "]" ? 1 : -1;
    if (detailTab === "Troféus") {
      const filters = ["Todas", "Conquistadas", "A conquistar"];
      setTrophyFilter(filters[(filters.indexOf(trophyFilter) + step + filters.length) % filters.length]);
      setTrophyPage(0);
    } else if (detailTab === "Memórias") {
      const count = snapshot.memories.filter(item => item.gameId === selected.id).length;
      const last = Math.max(0, Math.ceil(count / memoriesPerPage) - 1);
      setMemoryPage(current => Math.max(0, Math.min(last, current + step)));
    } else return;
    event.preventDefault(); event.stopPropagation();
  }
  const props: ScreenProps = {
    p,
    s: snapshot,
    go,
    open,
    show: setImage,
    inspect: setTrophy,
    demo: () => setSnapshot(demoSnapshot),
    momentLimit,
    homeArt,
    homeMomentPage,
    setHomeMomentPage,
  };
  const trophyProps = {
    ...props,
    filter: trophyFilter,
    setFilter: setTrophyFilter,
    gameId: trophyGame,
    setGameId: setTrophyGame,
    index: trophyPage,
    setIndex: setTrophyPage,
  };
  function settings() {
    if (experienceSettings) return <ExperienceSettings p={p} close={() => setExperienceSettings(false)}/>;
    return (
      <>
        <Label size={30} bold color={p.ink}>
          Do seu jeito
        </Label>
        <Box x={880} y={0} w={410}><Button p={p} label="Animações, sons e controle" onPress={() => setExperienceSettings(true)}><Label color={p.accent}>Animações, sons e controle</Label><Icon name="arrow" color={p.accent}/></Button></Box>
        <Panel y={60} w={1290} h={180} p={p}>
          <Box x={28} y={24} w={1210}>
            <Label size={24} bold color={p.ink}>
              Aparência
            </Label>
            <Label size={18} color={p.muted} style={{ marginTop: 8 }}>
              Escolha o tema para esta sessão.
            </Label>
            <View style={{ flexDirection: "row", gap: 18, marginTop: 18 }}>
              <Pill
                p={p}
                label="Padrão"
                selected={theme === "blue"}
                onPress={() => setTheme("blue")}
              />
              <Pill
                p={p}
                label="Modo noturno"
                selected={theme === "night"}
                onPress={() => setTheme("night")}
              />
            </View>
          </Box>
        </Panel>
        <Panel y={255} w={1290} h={155} p={p}>
          <Box x={28} y={18} w={1210}>
            <Label size={23} bold color={p.ink}>Momentos na página inicial</Label>
            <Label size={16} color={p.muted} style={{ marginTop: 5 }}>Até este número de capturas dos dois últimos jogos, em grupos de três. Apenas as prévias visíveis carregam imagens.</Label>
            <View style={{ flexDirection: "row", gap: 14, marginTop: 12 }}>{[3, 6, 12].map((limit) => <Pill key={limit} p={p} label={`${limit} momentos`} selected={momentLimit === limit} onPress={() => setMomentLimit(limit)} />)}</View>
          </Box>
        </Panel>
        <Panel y={425} w={1290} h={215} p={p}>
          <Box x={28} y={24} w={1210}>
            <Label size={24} bold color={p.ink}>
              Trofy 0.2.11 · trofy.online
            </Label>
            <Label size={17} color={p.muted} style={{ marginTop: 10 }}>
              Um espaço para seus jogos, conquistas e memórias.
            </Label>
            <Label size={16} color={p.muted} style={{ marginTop: 8 }}>Dados locais em somente leitura. Preferências e cache ficam apenas nesta sessão.</Label>
            <View style={{ flexDirection: "row", gap: 30, marginTop: 16 }}>
            <Button p={p} focusKey="settings-diagnostics" onPress={() => go("diagnostics")}><Label color={p.accent}>Diagnóstico de leitura</Label><Icon name="arrow" color={p.accent} /></Button>
            <Button
              p={p}
              onPress={() => {
                setSnapshot(
                  snapshot.mode === "demo"
                    ? localSnapshot.current
                    : demoSnapshot,
                );
                go("home");
              }}
              style={{ alignSelf: "flex-start" }}
            >
              <Label color={p.accent}>
                {snapshot.mode === "demo"
                  ? "Sair da demonstração"
                  : "Explorar demonstração"}
              </Label>
              <Icon name="arrow" color={p.accent} />
            </Button>
            </View>
          </Box>
        </Panel>
      </>
    );
  }
  function content() {
    if (selected)
      return (
        <>
          <View
            style={{
              height: 48,
              flexDirection: "row",
              alignItems: "center",
              gap: 16,
            }}
          >
            <Button p={p} onPress={closeGame}>
              <Icon name="back" color={p.accent} />
              <Label color={p.accent}>Voltar</Label>
            </Button>
            <Label size={30} bold color={p.ink}>
              {selected.title}
            </Label>
          </View>
          <View style={{ flexDirection: "row", gap: 14, marginTop: 8 }}>
            {["Resumo", "Troféus", "Memórias"].map((tab) => (
              <Pill
                key={tab}
                p={p}
                label={tab}
                selected={detailTab === tab}
                onPress={() => {
                  setDetailTab(tab);
                  setTrophyPage(0);
                }}
              />
            ))}
          </View>
          <Box y={110} w={1290}>
            {detailTab === "Resumo" ? (
              <GameSummary {...props} game={selected} setTab={setDetailTab} />
            ) : detailTab === "Troféus" ? (
              <Trophies {...trophyProps} game={selected} />
            ) : (
              <GameMemories {...props} game={selected} index={memoryPage} setIndex={setMemoryPage} />
            )}
          </Box>
        </>
      );
    if (
      snapshot.mode === "unavailable" &&
      page !== "home" &&
      page !== "diagnostics" &&
      page !== "settings"
    )
      return (
        <Empty
          p={p}
          title="Não foi possível ler sua coleção"
          subtitle="Abra Configurações para consultar o diagnóstico de leitura. Seus dados não foram alterados."
          action="Explorar demonstração"
          onAction={props.demo}
        />
      );
    switch (page) {
      case "home":
        return <Home {...props} />;
      case "games":
        return (
          <Games
            {...props}
            libraryPage={libraryPage}
            setLibraryPage={setLibraryPage}
            filter={gameFilter}
            setFilter={setGameFilter}
            query={query}
            search={search}
            clear={() => setQuery("")}
          />
        );
      case "trophies":
        return <Trophies {...trophyProps} />;
      case "gallery":
        return <Gallery {...props} />;
      case "activity":
        return <Activity {...props} />;
      case "stats":
        return <Stats {...props} />;
      case "settings":
        return settings();
      case "diagnostics":
        return <Diagnostics p={p} snapshot={localSnapshot.current} close={() => go("settings")} />;
    }
  }
  const labLibrary = page === "games" && !selected;
  return (
    <FocusScope autoFocus={!labLibrary} onBack={back} onAction={tabs}>
      <div className={`lab-app${entry.entry ? " lab-app-entering" : ""}`} data-game-entering={entry.entry ? "true" : "false"} onKeyDown={detailKeys}>
      <View
        style={{
          width: 1600,
          height: 900,
          backgroundColor: p.bg,
          overflow: "hidden",
        }}
      >
        {selected && !image && !trophy && detailTab !== "Memórias" ? <GameAmbient game={selected} background={p.bg} night={theme === "night"} /> : null}
        {!image && !trophy ? <FocusScope key={`${page}:${selected?.id ?? "overview"}`} autoFocus={!labLibrary}>
          {labLibrary ? <CandidateLibrary {...props} index={libraryPage} setIndex={setLibraryPage} filter={gameFilter} setFilter={setGameFilter} query={query} search={search} clear={() => setQuery("")} openTrophies={(g) => { open(g); setDetailTab("Troféus"); }} /> : page === "home" && !selected ? <Home {...props} /> : <>
            <div className={selected ? "lab-detail-content" : undefined}>
              <Box x={155} y={108} w={1290}><CollectionMetrics s={snapshot} p={p} width={1290} /></Box>
              <Box x={155} y={190} w={1290} h={658}>{content()}</Box>
            </div>
          </>}
          {!labLibrary ? <ConsoleHeader p={p} s={snapshot} page={page} home={page === "home" && !selected} go={go} search={search} /> : null}
        </FocusScope> : null}
        {!labLibrary ? <Box x={36} y={872} w={1518}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Label size={13} color={p.muted}>X Abrir registro   ○ Voltar   L1 / R1 Navegar   OPTIONS Sair</Label>
            <Label size={12} color={p.muted}>{snapshot.mode === "demo" ? "Demonstração · Dados ilustrativos" : snapshot.mode === "live" ? snapshot.partial ? "Dados locais · Informações parciais" : "Dados locais · Somente leitura" : "Trofy · Dados indisponíveis"}</Label>
          </View>
        </Box> : null}
        {keyboard ? (
          <Box w={1600} h={900} c="#112236E8" style={{ zIndex: 10 }}>
            <FocusScope
              autoFocus
              trap
              onBack={() => {
                setKeyboard(false);
                return true;
              }}
            >
              <Panel x={410} y={150} w={780} h={595} p={p}>
                <Box x={30} y={26} w={720}>
                  <Label size={28} bold color={p.ink}>
                    Buscar na sua coleção
                  </Label>
                  <View
                    style={{
                      height: 70,
                      padding: 18,
                      marginTop: 18,
                      borderRadius: 10,
                      backgroundColor: p.soft,
                    }}
                  >
                    <Label size={24} color={p.ink}>
                      {draft || "Escolha as letras abaixo"}
                    </Label>
                  </View>
                  <View
                    style={{
                      flexDirection: "row",
                      flexWrap: "wrap",
                      gap: 10,
                      marginTop: 22,
                    }}
                  >
                    {"ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"
                      .split("")
                      .map((letter) => (
                        <Button
                          key={letter}
                          p={p}
                          onPress={() =>
                            setDraft((d) => (d.length < 40 ? d + letter : d))
                          }
                          label={`Letra ${letter}`}
                          style={{
                            width: 70,
                            height: 48,
                            justifyContent: "center",
                            backgroundColor: p.bg,
                          }}
                        >
                          <Label size={20} color={p.ink}>
                            {letter}
                          </Label>
                        </Button>
                      ))}
                  </View>
                  <View
                    style={{ flexDirection: "row", gap: 14, marginTop: 24 }}
                  >
                    <Button
                      p={p}
                      onPress={() =>
                        setDraft((d) => (d.length < 40 ? d + " " : d))
                      }
                    >
                      <Label color={p.accent}>Espaço</Label>
                    </Button>
                    <Button
                      p={p}
                      onPress={() => setDraft((d) => d.slice(0, -1))}
                    >
                      <Label color={p.accent}>Apagar letra</Label>
                    </Button>
                    <Button
                      p={p}
                      onPress={() => {
                        setQuery(draft);
                        go("games");
                      }}
                      primary
                    >
                      <Label color="#FFFFFF">Buscar</Label>
                      <Icon name="search" color="#FFFFFF" />
                    </Button>
                    <Button p={p} onPress={() => setKeyboard(false)}>
                      <Label color={p.muted}>Cancelar</Label>
                    </Button>
                  </View>
                </Box>
              </Panel>
            </FocusScope>
          </Box>
        ) : null}
        {trophy && !image ? <TrophyDetail trophy={trophy} snapshot={snapshot} p={p} show={setImage} close={() => setTrophy(null)} /> : null}
        {image ? (
          <Box w={1600} h={900} c="#0D1725" style={{ zIndex: 12 }}>
            <FocusScope
              autoFocus
              trap
              onBack={() => {
                setImage(null);
                return true;
              }}
            >
              <Box x={110} y={45} w={1380}>
                <View
                  style={{
                    flexDirection: "row",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <Label size={24} color="#FFFFFF" bold>
                    {image.title}
                  </Label>
                  <Button
                    p={p}
                    onPress={() => setImage(null)}
                    label="Fechar imagem"
                  >
                    <Icon name="close" color="#FFFFFF" size={26} />
                  </Button>
                </View>
              </Box>
              <Box x={110} y={112}>
                <MemoryImage memory={image} width={1380} height={665} />
              </Box>
              {image.kind === "video" ? <Box x={110} y={780} w={1380}><Label size={19} color="#B7C9DD">Prévia do clipe · A reprodução de vídeo ainda não está disponível neste candidato.</Label></Box> : null}
              <Box x={110} y={825} w={1380}>
                <View
                  style={{
                    flexDirection: "row",
                    justifyContent: "space-between",
                  }}
                >
                  <Label color="#B7C9DD" size={18}>
                    {playedDate(image.date)} · {image.artKey ? "Imagem ilustrativa" : image.kind === "video" ? "Prévia de vídeo local" : "Captura local"}
                  </Label>
                  <Label color="#B7C9DD" size={18}>
                    ○ Voltar
                  </Label>
                </View>
              </Box>
            </FocusScope>
          </Box>
        ) : null}
        {opening ? (
          <motion.View
            initial={{ opacity: 1, y: 0 }}
            animate={{ opacity: splashExit ? 0 : 1, y: splashExit ? -18 : 0 }}
            transition={{ duration: 0.24 }}
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              width: 1600,
              height: 900,
              backgroundColor: "#112236",
              zIndex: 20,
              alignItems: "center",
              justifyContent: "center",
              gap: 22,
            }}
          >
            <View
              style={{
                width: 112,
                height: 128,
                backgroundColor: "#176DE8",
                borderRadius: 24,
                justifyContent: "center",
                alignItems: "center",
              }}
            >
              <Icon name="trophy" size={76} color="#FFFFFF" />
            </View>
            <Label size={56} color="#FFFFFF" bold>
              Trofy
            </Label>
            <Label size={18} color="#B7C9DD">
              Sua história em jogos
            </Label>
          </motion.View>
        ) : null}
        {entry.entry ? <GameEntryOverlay key={entry.entry.id} entry={entry.entry} complete={entry.clear} /> : null}
      </View>
      </div>
    </FocusScope>
  );
}
