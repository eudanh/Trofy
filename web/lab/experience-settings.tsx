import { View } from "@ps5-react/core";
import { useState } from "react";
import { Box, Button, Icon, Label, Panel, Pill } from "../../trofy/ui";
import type { Colors } from "../../trofy/ui";
import { useLabPreferences } from "./preferences";
import { useNavigationSound } from "./navigation-sound";
import { hapticPresets, soundPresets } from "./feedback-presets";
import type { HapticPreference, TonePreference } from "./feedback-presets";

export function ExperienceSettings({ p, close }: { p: Colors; close: () => void }) {
  const { preferences, reduced, systemReduced, update } = useLabPreferences();
  const sound = useNavigationSound();
  const [pulseStatus, setPulseStatus] = useState("");
  const haptic = hapticPresets[preferences.haptic];
  function tryPulse(id: HapticPreference = preferences.haptic) {
    setPulseStatus(sound.pulse(id, true) ? "Pulso enviado ao controle." : "Vibração indisponível neste controle/navegador, ou aguarde um instante entre testes.");
  }
  return <>
    <View style={{ flexDirection: "row", alignItems: "center", gap: 18 }}>
      <Button p={p} label="Voltar às configurações" onPress={close}><Icon name="back" color={p.accent}/></Button>
      <Label size={30} bold color={p.ink}>Animações, sons e controle</Label>
    </View>
    <Panel y={75} w={1290} h={172} p={p}><Box x={28} y={20} w={1234}>
      <Label size={23} bold color={p.ink}>Animações</Label>
      <View style={{ flexDirection: "row", gap: 14, marginTop: 10 }}>
        <Pill p={p} label="Ativadas" selected={preferences.motion === "on"} onPress={() => update({ motion: "on" })}/>
        <Pill p={p} label="Reduzidas" selected={preferences.motion === "reduced"} onPress={() => update({ motion: "reduced" })}/>
        <Pill p={p} label="Seguir o sistema" selected={preferences.motion === "system"} onPress={() => update({ motion: "system" })}/>
      </View>
      <Label size={16} color={p.muted} style={{ marginTop: 10 }}>{systemReduced ? reduced ? "O sistema pede movimento reduzido; as transições estão desativadas." : "O sistema pede movimento reduzido. Nesta prévia, você escolheu exibir as animações." : reduced ? "Transições desativadas nesta prévia." : "Rolagem das capas e expansão ao abrir o jogo estão ativadas."}</Label>
    </Box></Panel>
    <Panel y={263} w={1290} h={171} p={p}><Box x={28} y={20} w={1234}>
      <Label size={23} bold color={p.ink}>Som ao passar os jogos</Label>
      <View style={{ flexDirection: "row", gap: 14, marginTop: 10 }}>
        {(Object.keys(soundPresets) as TonePreference[]).map(id => <Pill key={id} p={p} label={soundPresets[id].label} selected={preferences.sound && preferences.tone === id} onPress={() => { update({ sound: true, tone: id }); sound.preview(id); }}/>) }
        <Pill p={p} label="Sem som" selected={!preferences.sound} onPress={() => update({ sound: false })}/>
      </View>
      <Label size={16} color={p.muted} style={{ marginTop: 10 }}>Cinco opções temporárias de avaliação. Ao final, manteremos apenas o padrão escolhido.</Label>
    </Box></Panel>
    <Panel y={450} w={1290} h={184} p={p}><Box x={28} y={20} w={1234}>
      <Label size={23} bold color={p.ink}>Vibração leve · teste de sensações</Label>
      <View style={{ flexDirection: "row", gap: 12, marginTop: 8 }}>
        {(Object.keys(hapticPresets) as HapticPreference[]).map(id => <Pill key={id} p={p} label={hapticPresets[id].label} selected={preferences.haptics && preferences.haptic === id} onPress={() => { update({ haptics: true, haptic: id }); tryPulse(id); }}/>) }
        <Pill p={p} label="Desligada" selected={!preferences.haptics} onPress={() => update({ haptics: false })}/>
        <Button p={p} label="Testar vibração" onPress={() => tryPulse()}><Label color={p.accent}>Testar</Label></Button>
      </View>
      <Label size={16} color={p.ink} style={{ marginTop: 8 }}>Intensidade: {Math.round(haptic.weak * 100)}% · {haptic.duration} ms por pulso · {haptic.count} {haptic.count === 1 ? "pulso" : "pulsos"} · motor forte: 0%</Label>
      <Label size={13} color={p.muted} style={{ marginTop: 5 }}>{pulseStatus || "Faixa de teste limitada a 3–10%. A sensação depende do controle e do navegador."}</Label>
    </Box></Panel>
  </>;
}
