import type {Draft,BoothLayout,FilterName,StickerOverlay} from './types';
import {DEFAULT_CAPTION,getLayoutInfo} from './types';
import {BODY_FONT_FAMILY,PIXEL_FONT_FAMILY,getFrameFontSizes,loadBodyFont,loadPixelFont} from './fonts';

export interface Composition {width:number;height:number;frameRects:{x:number;y:number;w:number;h:number}[];memeRects:{x:number;y:number;w:number;h:number}[];footerY:number;}
export const isFullCaptureLayout=(layout:BoothLayout)=>layout==='plain-2x2'||layout==='plain-3x2'||layout.startsWith('meme-');
export const hasCompactFooter=(layout:BoothLayout)=>layout==='plain-2x2'||layout.startsWith('meme-');
export const getFrameTextColor=(frameColor:string)=>['#3d3b4d','#24202c'].includes(frameColor.toLowerCase())?'#fffaf5':'#8a7286';
export function getComposition(layout:BoothLayout):Composition{
 const info=getLayoutInfo(layout);
 const isMeme=layout.startsWith('meme-');
 const isStrip=!isMeme&&info.cols===1;
 const fullCapture=isFullCaptureLayout(layout);
 const margin=isStrip?39:42, gap=isStrip?19:23, header=margin, footer=hasCompactFooter(layout)?150:fullCapture?180:isStrip?105:128;
 const cellW=isStrip?360:isMeme?365:415;
 const cellH=fullCapture?cellW*3/4:isStrip?292:520;
 const cols=isMeme?2:info.cols;
 const width=margin*2+cols*cellW+(cols-1)*gap;
 const height=Math.ceil(header+info.rows*cellH+(info.rows-1)*gap+footer);
 const frameRects=[] as Composition['frameRects'];const memeRects=[] as Composition['memeRects'];
 for(let i=0;i<info.count;i++){
  const row=isMeme?i:Math.floor(i/cols),col=isMeme?0:i%cols;
  frameRects.push({x:margin+col*(cellW+gap),y:header+row*(cellH+gap),w:cellW,h:cellH});
  if(isMeme)memeRects.push({x:margin+cellW+gap,y:header+row*(cellH+gap),w:cellW,h:cellH});
 }
 return {width,height,frameRects,memeRects,footerY:height-footer};
}
const cache=new Map<string,Promise<HTMLImageElement>>();
const imageAspectRatios=new Map<string,number>();
export function loadImage(src:string):Promise<HTMLImageElement>{
 if(!cache.has(src)) cache.set(src,new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>{imageAspectRatios.set(src,img.naturalHeight/img.naturalWidth);resolve(img);};img.onerror=()=>{cache.delete(src);reject(Error(`Could not load image: ${src}`));};img.src=src;}));
 return cache.get(src)!;
}
export function getStickerRect(sticker:StickerOverlay,layout:Composition){
 const w=sticker.size*layout.width;
 return {x:sticker.x*layout.width,y:sticker.y*layout.height,w,h:w*(imageAspectRatios.get(sticker.src)??1)};
}
export function drawCover(ctx:CanvasRenderingContext2D,img:CanvasImageSource,rect:{x:number;y:number;w:number;h:number},mirror=false){
 const dimensions=img as HTMLImageElement;const iw=dimensions.naturalWidth||dimensions.width,ih=dimensions.naturalHeight||dimensions.height;
 if(!iw||!ih)return;
 const scale=Math.max(rect.w/iw,rect.h/ih);const w=iw*scale,h=ih*scale;
 ctx.save();ctx.beginPath();ctx.rect(rect.x,rect.y,rect.w,rect.h);ctx.clip();
 if(mirror){ctx.translate(2*rect.x+rect.w,0);ctx.scale(-1,1);}
 ctx.drawImage(img,rect.x+(rect.w-w)/2,rect.y+(rect.h-h)/2,w,h);ctx.restore();
}
const filterMap:Record<FilterName,string>={
 original:'none',bnw:'grayscale(1) contrast(1.17)',retro:'sepia(.68) saturate(1.35) contrast(1.07)',soft:'saturate(.75) brightness(1.11) contrast(.91)',warm:'sepia(.25) saturate(1.22) brightness(1.06)',cool:'hue-rotate(19deg) saturate(.80) contrast(1.06)',pixel:'contrast(1.12) saturate(1.12)'
};
function drawPhoto(ctx:CanvasRenderingContext2D,img:HTMLImageElement,rect:{x:number;y:number;w:number;h:number},filter:FilterName,fullCapture=false){
 ctx.save();ctx.filter=filterMap[filter];
 if(filter==='pixel'){
  // Keep the sampling canvas in the same ratio as the full-capture slots.
  const tiny=document.createElement('canvas');tiny.width=fullCapture?80:75;tiny.height=fullCapture?60:65;
  const t=tiny.getContext('2d')!;drawCover(t,img,{x:0,y:0,w:tiny.width,h:tiny.height});
  ctx.imageSmoothingEnabled=false;ctx.drawImage(tiny,rect.x,rect.y,rect.w,rect.h);
 }else drawCover(ctx,img,rect);
 ctx.restore();
}
function drawPlaceholder(ctx:CanvasRenderingContext2D,rect:{x:number;y:number;w:number;h:number},index:number){
 ctx.fillStyle='#fffaf5';ctx.fillRect(rect.x,rect.y,rect.w,rect.h);
 ctx.fillStyle='#eee6e2';ctx.fillRect(rect.x+rect.w/2-18,rect.y+rect.h/2-30,36,36);
 ctx.fillStyle='#afa2ab';ctx.textAlign='center';ctx.font=`18px ${BODY_FONT_FAMILY}`;ctx.fillText(`PHOTO ${index+1}`,rect.x+rect.w/2,rect.y+rect.h/2+42);
}
export async function renderComposition(canvas:HTMLCanvasElement,draft:Draft,selectedId?:string){
 await Promise.all([loadBodyFont(),loadPixelFont()]);
 const composition=getComposition(draft.layout);
 canvas.width=composition.width;canvas.height=composition.height;
 const ctx=canvas.getContext('2d');if(!ctx)throw Error('Canvas is not available.');
 ctx.clearRect(0,0,canvas.width,canvas.height);
 ctx.fillStyle=draft.frameColor;ctx.fillRect(0,0,canvas.width,canvas.height);
 const ink=getFrameTextColor(draft.frameColor);
 const fullCapture=isFullCaptureLayout(draft.layout);
 const captionOffset=hasCompactFooter(draft.layout)?65:fullCapture?80:44;
 const dateOffset=hasCompactFooter(draft.layout)?110:fullCapture?128:75;
 for(let i=0;i<composition.frameRects.length;i++){
  const rect=composition.frameRects[i];const src=draft.shots[i];
  if(src){try{drawPhoto(ctx,await loadImage(src),rect,draft.filter,fullCapture);}catch{drawPlaceholder(ctx,rect,i);}}else drawPlaceholder(ctx,rect,i);
  if(draft.kind==='meme'){
   const memeRect=composition.memeRects[i];const memeSrc=draft.memeImages[i];
   if(memeSrc){try{drawPhoto(ctx,await loadImage(memeSrc),memeRect,draft.filter,fullCapture);}catch{drawPlaceholder(ctx,memeRect,i);}}else drawPlaceholder(ctx,memeRect,i);
  }
 }
 // Stickers use canvas-relative coordinates so previews and exports match.
 for(const sticker of draft.stickers)await drawSticker(ctx,sticker,composition,selectedId);
 const fontSizes=getFrameFontSizes(composition.width);
 ctx.save();ctx.textAlign='center';ctx.textBaseline='alphabetic';ctx.fillStyle=ink;ctx.font=`${fontSizes.caption}px ${PIXEL_FONT_FAMILY}`;
 const caption=(draft.caption??DEFAULT_CAPTION).trim();
 if((draft.showCaption??true)&&caption)ctx.fillText(caption,canvas.width/2,composition.footerY+captionOffset,canvas.width*.86);
 if(draft.showDate){const label=new Date(draft.dateTaken).toLocaleDateString('en-US',{month:'short',day:'2-digit',year:'numeric'}).toUpperCase();ctx.font=`${fontSizes.date}px ${BODY_FONT_FAMILY}`;ctx.fillText(label,canvas.width/2,composition.footerY+dateOffset);}
 ctx.restore();
}
async function drawSticker(ctx:CanvasRenderingContext2D,sticker:StickerOverlay,layout:Composition,selectedId?:string){
 try{
  const img=await loadImage(sticker.src);const {x,y,w,h}=getStickerRect(sticker,layout);
  ctx.save();ctx.translate(x,y);ctx.rotate(sticker.rotation*Math.PI/180);ctx.drawImage(img,-w/2,-h/2,w,h);
  if(selectedId===sticker.id){ctx.setLineDash([12,8]);ctx.strokeStyle='#f0679d';ctx.lineWidth=4;ctx.strokeRect(-w/2,-h/2,w,h);}
  ctx.restore();
 }catch{/* Skip a missing sticker without losing the rest of the photo. */}
}
export function identifyOverlay(draft:Draft,x:number,y:number):string|null{
 const layout=getComposition(draft.layout);
 for(const item of [...draft.stickers].reverse()){
  const rect=getStickerRect(item,layout);const angle=item.rotation*Math.PI/180;
  const dx=x*layout.width-rect.x,dy=y*layout.height-rect.y;
  const localX=dx*Math.cos(angle)+dy*Math.sin(angle),localY=-dx*Math.sin(angle)+dy*Math.cos(angle);
  const padding=layout.width*.02;
  if(Math.abs(localX)<=rect.w/2+padding&&Math.abs(localY)<=rect.h/2+padding)return item.id;
 }
 return null;
}
export function canvasPng(canvas:HTMLCanvasElement):Promise<Blob>{return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error('Could not save the image.')),'image/png'));}
export function downloadBlob(blob:Blob,filename:string){const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30_000);}
export function fileToDataUrl(file:File):Promise<string>{return new Promise((resolve,reject)=>{if(!['image/png','image/jpeg','image/webp','image/gif'].includes(file.type)){reject(Error('Please select a PNG, JPEG, WEBP or GIF image.'));return;}if(file.size>15_000_000){reject(Error('The image is too large (15MB max).'));return;}const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=()=>reject(Error('Unable to read file.'));reader.readAsDataURL(file);});}
export function makeFileName(prefix='pixel-booth'){return `${prefix}-${new Date().toISOString().slice(0,10)}.png`;}
