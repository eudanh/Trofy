import {soundPresets,hapticPresets} from "./lab/feedback-presets";
import photoBlupUrl from "../trofy/assets/photo-blup.wav?url";
// Browser-only bridge for the same UI used by the native build. No HID prompts.
let audio:AudioContext|undefined,lastTone=-Infinity,lastPulse=-Infinity;
const timers=new Set<ReturnType<typeof setTimeout>>();
const stop=()=>{for(const timer of timers)clearTimeout(timer);timers.clear();};
const tones=Object.values(soundPresets),pulses=Object.values(hapticPresets);
let squareEnabled=false,holdHaptics=false;
const photoBytes=fetch(photoBlupUrl).then(r=>r.ok?r.arrayBuffer():null).catch(()=>null);
let photoBuffer:AudioBuffer|undefined;
globalThis.__trofyFeedback={
 photoOpen:()=>{try{audio??=new AudioContext();const context=audio;if(context.state==="suspended")void context.resume().catch(()=>{});void photoBytes.then(async bytes=>{if(!bytes||context.state!=="running")return;photoBuffer??=await context.decodeAudioData(bytes.slice(0));const node=context.createBufferSource();node.buffer=photoBuffer;node.connect(context.destination);node.onended=()=>node.disconnect();node.start();}).catch(()=>{});return true;}catch{return false;}},
 squareHold:(enabled,haptics=false)=>{squareEnabled=enabled;holdHaptics=haptics;},
 squareHoldEnabled:()=>squareEnabled,
 holdPulse:progress=>{if(!holdHaptics||document.hidden||!document.hasFocus())return;try{const pad=[...navigator.getGamepads()].find(p=>p?.connected);const motor=pad?.vibrationActuator;if(motor)void motor.playEffect("dual-rumble",{duration:progress>0?90:1,startDelay:0,weakMagnitude:progress>0?.015+.075*Math.min(1,progress):0,strongMagnitude:0}).catch(()=>{});}catch{}},
 readPreferences:()=>sessionStorage.getItem("trofy-experience")??"",
 savePreferences:value=>{sessionStorage.setItem("trofy-experience",value);return true;},
 light:()=>false, // The browser Gamepad API exposes no standard light-bar output.
 tone:index=>{if(!tones[index]||performance.now()-lastTone<30)return false;try{audio??=new AudioContext();if(audio.state==="suspended")void audio.resume().catch(()=>{});if(audio.state!=="running")return false;lastTone=performance.now();const p=tones[index],time=audio.currentTime,o=audio.createOscillator(),g=audio.createGain();o.type=p.wave;o.frequency.setValueAtTime(p.start,time);o.frequency.exponentialRampToValueAtTime(p.end,time+p.duration*.75);g.gain.setValueAtTime(0,time);g.gain.linearRampToValueAtTime(p.peak,time+.004);g.gain.exponentialRampToValueAtTime(.0001,time+p.duration-.002);o.connect(g).connect(audio.destination);o.onended=()=>{o.disconnect();g.disconnect();};o.start(time);o.stop(time+p.duration);return true;}catch{return false;}},
 pulse:index=>{if(!pulses[index]||document.hidden||!document.hasFocus())return false;try{const pad=[...navigator.getGamepads()].find(p=>p?.connected) as (Gamepad&{vibrationActuator?:{playEffect:(type:string,value:object)=>Promise<unknown>}})|undefined;const motor=pad?.vibrationActuator;if(!motor)return false;stop();lastPulse=performance.now();const p=pulses[index];const emit=()=>{try{if(!document.hidden&&document.hasFocus()&&pad&&navigator.getGamepads()[pad.index]?.connected)void motor.playEffect("dual-rumble",{duration:p.duration,startDelay:0,weakMagnitude:p.weak,strongMagnitude:0}).catch(()=>{});}catch{}};emit();for(let i=1;i<p.count;i++){const timer=setTimeout(()=>{timers.delete(timer);emit();},p.interval*i);timers.add(timer);}return true;}catch{return false;}}
};
window.addEventListener("pagehide",()=>{stop();void audio?.close().catch(()=>{});});
document.addEventListener("visibilitychange",()=>{if(document.hidden)stop();});
