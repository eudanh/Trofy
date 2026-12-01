export type PadLike = { buttons: readonly { pressed?: boolean; value?: number }[]; axes: readonly number[] };
export type ControllerSample = { direction: string | null; keys: string[] };

export function sampleController(pad: PadLike): ControllerSample {
  const down = (index: number) => !!pad.buttons[index]?.pressed || (pad.buttons[index]?.value ?? 0) > .55;
  const horizontal = pad.axes[0] ?? 0, vertical = pad.axes[1] ?? 0;
  const direction = down(12) ? "ArrowUp" : down(13) ? "ArrowDown" : down(14) ? "ArrowLeft" : down(15) ? "ArrowRight"
    : horizontal < -.6 ? "ArrowLeft" : horizontal > .6 ? "ArrowRight" : vertical < -.6 ? "ArrowUp" : vertical > .6 ? "ArrowDown" : null;
  const mappings: [number, string][] = [[0,"Enter"],[1,"Escape"],[2,"f"],[3,"t"],[4,"q"],[5,"e"],[6,"["],[7,"]"],[9,"o"],[17,"p"]];
  return { direction, keys: mappings.filter(([id]) => down(id)).map(([,key]) => key) };
}

// Read edges every frame. Only directional/trigger navigation repeats;
// accepting, returning, or opening a menu must never repeat while held.
export class ControllerRepeater {
  private keys = new Set<string>();
  private held: string | null = null;
  private next = 0;
  private square=new SquarePress();
  reset() { this.keys.clear(); this.held = null; this.next = 0;this.square.reset(); }
  cancelSquare(){this.square.reset();}
  step(sample: ControllerSample, now: number, squareEligible=false) {
    const events = sample.keys.filter(key => !this.keys.has(key));
    const squareDown=sample.keys.includes("f"),squarePressed=events.includes("f");
    if(squareEligible){const i=events.indexOf("f");if(i>=0)events.splice(i,1);}
    events.push(...this.square.step(squareDown,squarePressed,squareEligible&&!sample.direction&&!sample.keys.some(k=>k!=="f"),now));
    const navigation = sample.direction ?? sample.keys.find(key => key === "[" || key === "]") ?? null;
    if (navigation !== this.held) {
      this.held = navigation; this.next = now + 360;
      if (navigation && !events.includes(navigation)) events.unshift(navigation);
    } else if (navigation && now >= this.next) {
      events.unshift(navigation); this.next = now + 130;
    }
    this.keys = new Set(sample.keys);
    return events;
  }
}

const squareHoldMs=1200, squareProgressDelayMs=250;
export class SquarePress {
 private active=false;private fired=false;private since=0;private progress=-1;
 reset(){this.active=false;this.fired=false;this.progress=-1;}
 step(held:boolean,pressed:boolean,usable:boolean,now:number):string[]{
  const previous=this.progress;
  if(!usable){this.reset();return previous>=0?["square-cancel"]:[];}
  if(pressed){this.active=true;this.fired=false;this.since=now;}
  if(!this.active)return [];
  if(!held){const fired=this.fired;this.reset();return [...(previous>=0?["square-cancel"]:[]),...(!fired?["f"]:[])];}
  if(!this.fired&&now-this.since>=squareHoldMs){this.fired=true;this.progress=-1;return ["square-cancel","square-hold"];}
  if(this.fired||now-this.since<squareProgressDelayMs)return [];
  this.progress=Math.min(95,Math.floor((now-this.since-squareProgressDelayMs)/((squareHoldMs-squareProgressDelayMs)/20))*5);
  return this.progress!==previous?[`square-progress-${this.progress}`]:[];
 }
}
