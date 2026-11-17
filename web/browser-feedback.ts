import {soundPresets,hapticPresets} from "./lab/feedback-presets";
import photoBlupUrl from "../trofy/assets/photo-blup.wav?url";
// Browser-only bridge for the same UI used by the native build. No HID prompts.
let audio:AudioContext|undefined,lastTone=-Infinity,lastPulse=-Infinity;
const timers=new Set<ReturnType<typeof setTimeout>>();
const stop=()=>{for(const timer of timers)clearTimeout(timer);timers.clear();};
// Match the additional keyboard and game-details cues in the native mixer.
const navigationTones=Object.values(soundPresets);
const tones=[...navigationTones,
 {start:1380,end:950,duration:.028,peak:.026,wave:"triangle"},
 {start:640,end:295,duration:.051,peak:.033,wave:"triangle"},
 {start:400,end:710,duration:.086,peak:.033,wave:"sine"},
 {start:740,end:370,duration:.077,peak:.028,wave:"sine"},
 {start:385,end:650,duration:.104,peak:.042,wave:"sine"},
] as const;
const pulses=Object.values(hapticPresets);
let squareEnabled=false,holdHaptics=false;
const photoBytes=fetch(photoBlupUrl).then(r=>r.ok?r.arrayBuffer():null).catch(()=>null);
let photoBuffer:AudioBuffer|undefined;
globalThis.__trofyFeedback={
 photoOpen:()=>{try{audio??=new AudioContext();const context=audio;if(context.state==="suspended")void context.resume().catch(()=>{});void photoBytes.then(async bytes=>{if(!bytes||context.state!=="running")return;photoBuffer??=await context.decodeAudioData(bytes.slice(0));const node=context.createBufferSource();node.buffer=photoBuffer;const gain=context.createGain();gain.gain.value=1.2589;node.connect(gain).connect(context.destination);node.onended=()=>{node.disconnect();gain.disconnect();};node.start();}).catch(()=>{});return true;}catch{return false;}},
 squareHold:(enabled,haptics=false)=>{squareEnabled=enabled;holdHaptics=haptics;},
 squareHoldEnabled:()=>squareEnabled,
 holdPulse:progress=>{if(!holdHaptics||document.hidden||!document.hasFocus())return;try{const pad=[...navigator.getGamepads()].find(p=>p?.connected);const motor=pad?.vibrationActuator;if(motor)void motor.playEffect("dual-rumble",{duration:progress>0?90:1,startDelay:0,weakMagnitude:progress>0?.015+.075*Math.min(1,progress):0,strongMagnitude:0}).catch(()=>{});}catch{}},
 readPreferences:()=>sessionStorage.getItem("trofy-experience")??"",
 savePreferences:value=>{sessionStorage.setItem("trofy-experience",value);return true;},
 light:()=>false, // The browser Gamepad API exposes no standard light-bar output.
 tone:index=>{if(!tones[index]||performance.now()-lastTone<30)return false;try{audio??=new AudioContext();if(audio.state==="suspended")void audio.resume().catch(()=>{});if(audio.state!=="running")return false;lastTone=performance.now();const p=tones[index],time=audio.currentTime,o=audio.createOscillator(),g=audio.createGain();o.type=p.wave;o.frequency.setValueAtTime(p.start,time);o.frequency.exponentialRampToValueAtTime(p.end,time+p.duration*.75);g.gain.setValueAtTime(0,time);g.gain.linearRampToValueAtTime(p.peak*(index<navigationTones.length?1.4962:1.2589),time+.004);g.gain.exponentialRampToValueAtTime(.0001,time+p.duration-.002);o.connect(g).connect(audio.destination);o.onended=()=>{o.disconnect();g.disconnect();};o.start(time);o.stop(time+p.duration);return true;}catch{return false;}},
 pulse:index=>{if(!pulses[index]||document.hidden||!document.hasFocus())return false;try{const pad=[...navigator.getGamepads()].find(p=>p?.connected) as (Gamepad&{vibrationActuator?:{playEffect:(type:string,value:object)=>Promise<unknown>}})|undefined;const motor=pad?.vibrationActuator;if(!motor)return false;stop();lastPulse=performance.now();const p=pulses[index];const emit=()=>{try{if(!document.hidden&&document.hasFocus()&&pad&&navigator.getGamepads()[pad.index]?.connected)void motor.playEffect("dual-rumble",{duration:p.duration,startDelay:0,weakMagnitude:p.weak,strongMagnitude:0}).catch(()=>{});}catch{}};emit();for(let i=1;i<p.count;i++){const timer=setTimeout(()=>{timers.delete(timer);emit();},p.interval*i);timers.add(timer);}return true;}catch{return false;}}
};
window.addEventListener("pagehide",()=>{stop();void audio?.close().catch(()=>{});});
document.addEventListener("visibilitychange",()=>{if(document.hidden)stop();});
