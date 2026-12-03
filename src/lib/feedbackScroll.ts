// Each card crosses the viewport once per lap. Its reset happens offscreen,
// so the carousel needs no cloned cards, even when there are only a few notes.
export function getFeedbackScroll(viewport:number,cardWidth:number,count:number){
 const speed=28;
 const stride=cardWidth+25;
 const distance=Math.max(viewport+stride,count*stride);
 return {
  start:viewport,
  end:viewport-distance,
  duration:distance/speed,
  delay:(index:number)=>(index*stride-viewport)/speed,
 };
}
