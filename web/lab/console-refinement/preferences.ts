import {hiddenGameIds} from "../../../trofy/visibility.ts";
import type {LanguagePreference} from "../../../trofy/i18n.ts";
export const photoStyles = ["ceramic", "cinematic", "editorial"] as const;
export type PhotoStyle = typeof photoStyles[number];
export interface Preferences {
  motion:boolean;sound:number;haptic:number;light:boolean;theme:"blue"|"night";
  vibration:boolean;
  momentLimit:number;hiddenGames:string[];photoStyle:PhotoStyle;
  language:LanguagePreference;
}
// The product defaults remain in effect unless the user disables a controller effect.
export function normalizePreferences(value:unknown):Preferences {
  const p=value&&typeof value==="object"?value as Partial<Preferences>:{};
  const savedPhotoStyle:unknown=p.photoStyle;
  const vibration=p.vibration!==false;
  return {theme:"blue",motion:p.motion!==false,momentLimit:3,haptic:vibration?0:-1,light:p.light!==false,vibration,sound:3,
    language:p.language==="pt-BR"||p.language==="en"||p.language==="es"||p.language==="fr"?p.language:"auto",
    hiddenGames:hiddenGameIds(p.hiddenGames),photoStyle:savedPhotoStyle==="cinematic"?"cinematic":savedPhotoStyle==="editorial"||savedPhotoStyle==="diagonal"?"editorial":"ceramic"};
}
