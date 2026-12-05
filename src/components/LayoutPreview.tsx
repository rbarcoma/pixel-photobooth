import {DEFAULT_CAPTION,getLayoutInfo,type BoothLayout,type BoothKind} from '../lib/types';
import {assets} from '../generated/assets';
import {getComposition,isFullCaptureLayout,hasCompactFooter,type Composition} from '../lib/compositor';

const plainPreviewPhotos:Partial<Record<BoothLayout,string[]>>={
 'plain-2':['black.jpg','blue.jpg'],
 'plain-3':['blurred.jpg','book.jpg','camera.jpg'],
 'plain-4':['coffee.jpg','flower.jpg','green.jpg','outside.jpg'],
 'plain-2x2':['people.png','phone-camera.jpg','pocket.jpg','red-flower.jpg'],
 'plain-3x2':['sun.jpg','telephone.jpg','vintage.jpg','water.jpg','white-flower.jpg','with-cat.jpg'],
};
const memePreviewImages:Partial<Record<BoothLayout,string[]>>={
 'meme-2x2':['animal-cat2','animation-animation','animal-cat5','animation-animation3'],
 'meme-3x2':['animal-lion-monkey','animation-animation5','animal-cat3','people-people9','animal-cappy','animation-animation4'],
 'meme-4x2':['animal-cat1','animation-animation2','animal-monkey1','people-people10','animal-monkey2','animation-animation1','animal-mouse1','people-people8'],
};

export function LayoutPreview({layout,kind,color='#ffd7e5',className='',maxHeight}:{layout:BoothLayout;kind:BoothKind;color?:string;className?:string;maxHeight?:number}){
 const info=getLayoutInfo(layout);const meme=kind==='meme';const composition=getComposition(layout);
 const footerOffset=hasCompactFooter(layout)?35:isFullCaptureLayout(layout)?50:24;
 const plainPhotos=plainPreviewPhotos[layout]??[];
 const memePhotos=(memePreviewImages[layout]??[]).map(id=>assets.memes.find(item=>item.id===id)!.src);
 const renderPhoto=(rect:Composition['frameRects'][number],src:string,key:string,memeCell=false)=><div key={key} className={'layout-preview-photo'+(memeCell?' meme-cell':'')} style={{left:`${rect.x/composition.width*100}%`,top:`${rect.y/composition.height*100}%`,width:`${rect.w/composition.width*100}%`,height:`${rect.h/composition.height*100}%`}}><img src={src} alt="" loading="lazy"/></div>;
 return <div
  className={'layout-preview layout-preview-composition '+(meme?'layout-preview-meme ':'layout-preview-plain ')+className}
  role="img"
  aria-label={`${info.label} preview with ${info.count} ${meme?`photos and ${info.count} meme reactions`:'sample images'}`}
  style={{backgroundColor:color,aspectRatio:`${composition.width}/${composition.height}`,width:maxHeight?`min(100%, ${Math.min(meme?220:160,maxHeight*composition.width/composition.height)}px)`:undefined,maxWidth:info.cols===1&&!meme?138:240}}
 >
  {composition.frameRects.map((rect,index)=>[
   renderPhoto(rect,meme?memePhotos[index*2]:`/assets/plain-previews/${plainPhotos[index]}`,`photo-${index}`),
   meme?renderPhoto(composition.memeRects[index],memePhotos[index*2+1],`meme-${index}`,true):null,
  ])}
  <div className="layout-preview-footer" style={{top:`${(composition.footerY+footerOffset)/composition.height*100}%`}}>{DEFAULT_CAPTION}</div>
 </div>;
}
