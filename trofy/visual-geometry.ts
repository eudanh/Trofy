// Clockwise rectangular progress from the top centre. No dash-array support
// or animation required by the native SVG renderer.
export function perimeterPath(width: number, height: number, value: number, inset = 2): string {
  if (![width, height, value, inset].every(Number.isFinite) || width <= inset * 2 || height <= inset * 2) return "";
  const ratio = Math.max(0, Math.min(1, value));
  if (!ratio) return "";
  const left = inset, right = width - inset, top = inset, bottom = height - inset, middle = width / 2;
  const points = [[middle, top], [right, top], [right, bottom], [left, bottom], [left, top], [middle, top]];
  let remaining = 2 * (right - left + bottom - top) * ratio;
  let path = `M${middle} ${top}`;
  for (let i = 1; i < points.length && remaining > 0; i++) {
    const [x, y] = points[i - 1], [nextX, nextY] = points[i];
    const length = Math.abs(nextX - x) + Math.abs(nextY - y);
    const fraction = Math.min(1, remaining / length);
    const endX = Math.round((x + (nextX - x) * fraction) * 100) / 100;
    const endY = Math.round((y + (nextY - y) * fraction) * 100) / 100;
    path += `L${endX} ${endY}`; remaining -= length;
  }
  return path + (ratio === 1 ? "Z" : "");
}

// Small circular progress, clockwise from twelve o'clock. No dash support needed.
export function ringPath(size:number,value:number):string{
 if(!Number.isFinite(value)||size<6)return "";
 const ratio=Math.max(0,Math.min(1,value));if(!ratio)return "";
 const c=size/2,r=c-2,steps=Math.max(1,Math.ceil(48*ratio));let path=`M${c} 2`;
 for(let i=1;i<=steps;i++){const a=2*Math.PI*ratio*i/steps;path+=`L${(c+Math.sin(a)*r).toFixed(2)} ${(c-Math.cos(a)*r).toFixed(2)}`;}
 return path;
}
