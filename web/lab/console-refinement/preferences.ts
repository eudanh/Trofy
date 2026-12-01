import {hiddenGameIds} from "../../../trofy/visibility.ts";
import type {LanguagePreference} from "../../../trofy/i18n.ts";
export interface Preferences {
  motion:boolean;sound:number;haptic:number;light:boolean;theme:"blue"|"night";
  vibration:boolean;
  momentLimit:number;hiddenGames:string[];photoStyle:"ceramic"|"cinematic";
  language:LanguagePreference;
  web?: { enabled:true; automatic:true; pin:string; ticket?:string; expires?:number };
}
// The product defaults remain in effect unless the user disables a controller effect.
export function normalizePreferences(value:unknown):Preferences {
  const p=value&&typeof value==="object"?value as Partial<Preferences>:{};
  const web=p.web;
  const validWeb=web?.automatic===true&&typeof web.pin==="string"&&/^[0-9]{6}$/.test(web.pin);
  const vibration=p.vibration!==false;
  return {theme:"blue",motion:p.motion!==false,momentLimit:3,haptic:vibration?0:-1,light:p.light!==false,vibration,sound:3,
    language:p.language==="pt-BR"||p.language==="en"||p.language==="es"||p.language==="fr"?p.language:"auto",
    hiddenGames:hiddenGameIds(p.hiddenGames),photoStyle:p.photoStyle==="cinematic"?"cinematic":"ceramic",
    ...(validWeb ? {web:{enabled:true,automatic:true,pin:web.pin,
      ...(typeof web.ticket==="string"&&/^[0-9a-f]{32}$/.test(web.ticket)&&Number.isSafeInteger(web.expires)
        ? {ticket:web.ticket,expires:web.expires} : {})}} : {})};
}

