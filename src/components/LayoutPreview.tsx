import {getLayoutInfo,type BoothLayout,type BoothKind} from '../lib/types';
import {assets} from '../generated/assets';
import {getComposition,type Composition} from '../lib/compositor';

export function LayoutPreview({layout,kind,color='#ffd7e5',className='',maxHeight}:{layout:BoothLayout;kind:BoothKind;color?:string;className?:string;maxHeight?:number}){
 const info=getLayoutInfo(layout);const meme=kind==='meme';const composition=getComposition(layout);
 const animals=[assets.memes[2].src,assets.memes[8].src,assets.memes[16].src,assets.memes[23].src];
 const renderPhoto=(rect:Composition['frameRects'][number],src:string,key:string,memeCell=false)=><div key={key} className={'layout-preview-photo'+(memeCell?' meme-cell':'')} style={{left:`${rect.x/composition.width*100}%`,top:`${rect.y/composition.height*100}%`,width:`${rect.w/composition.width*100}%`,height:`${rect.h/composition.height*100}%`}}><img src={src} alt="" loading="lazy"/></div>;
 return <div
  className={'layout-preview layout-preview-composition '+(meme?'layout-preview-meme ':'layout-preview-plain ')+className}
  role="img"
  aria-label={`${info.label} preview with ${info.count} ${meme?`photos and ${info.count} meme reactions`:'sample portraits'}`}
  style={{backgroundColor:color,aspectRatio:`${composition.width}/${composition.height}`,width:maxHeight?`min(100%, ${Math.min(meme?220:160,maxHeight*composition.width/composition.height)}px)`:undefined,maxWidth:info.cols===1&&!meme?138:240}}
 >
  {composition.frameRects.map((rect,index)=>[
   renderPhoto(rect,meme?animals[index%animals.length]:`/assets/portraits/portrait-${index%4+1}.jpg`,`photo-${index}`),
   meme?renderPhoto(composition.memeRects[index],assets.memes[(index+19)%assets.memes.length].src,`meme-${index}`,true):null,
  ])}
  <div className="layout-preview-footer" style={{top:`${(composition.footerY+24)/composition.height*100}%`}}>good times</div>
 </div>;
}
