import {test} from 'node:test';
import assert from 'node:assert/strict';
import {getComposition,renderComposition} from '../src/lib/compositor';
import {createServer} from 'vite';
import {DEFAULT_CAPTION,createDraft,filters,plainLayouts,memeLayouts} from '../src/lib/types';

class RecordingContext {
 font='';filter='';fillStyle='';textAlign='';imageSmoothingEnabled=true;
 images:{source:{width:number;height:number};x:number;y:number;w:number;h:number}[]=[];
 texts:{text:string;x:number;y:number;font:string;color:string}[]=[];
 save(){} restore(){} beginPath(){} clip(){}
 rect(){} translate(){} scale(){} clearRect(){} fillRect(){}
 drawImage(source:{width:number;height:number},x:number,y:number,w:number,h:number){this.images.push({source,x,y,w,h});}
 fillText(text:string,x:number,y:number){this.texts.push({text,x,y,font:this.font,color:this.fillStyle});}
 getImageData(_x:number,_y:number,width:number,height:number){return {data:new Uint8ClampedArray(width*height*4).fill(255)};}
}
class RecordingCanvas {
 width=0;height=0;
 context=new RecordingContext();
 getContext(){return this.context;}
}
class CaptureImage {
 width=960;height=720;naturalWidth=960;naturalHeight=720;
 onload:(()=>void)|null=null;
 set src(value:string){
  if(value.startsWith('square-meme-')){this.width=this.naturalWidth=600;this.height=this.naturalHeight=600;}
  if(value.startsWith('portrait-meme-')){this.width=this.naturalWidth=600;this.height=this.naturalHeight=900;}
  if(value.startsWith('wide-meme-')){this.width=this.naturalWidth=1200;this.height=this.naturalHeight=600;}
  queueMicrotask(()=>this.onload?.());
 }
}
async function withCaptureCanvas(run:(temporary:RecordingCanvas[])=>Promise<void>){
 const oldDocument=Object.getOwnPropertyDescriptor(globalThis,'document');
 const oldImage=Object.getOwnPropertyDescriptor(globalThis,'Image');
 const temporary:RecordingCanvas[]=[];
 Object.defineProperty(globalThis,'document',{configurable:true,value:{
  fonts:{load:async()=>[]},
  createElement:(tag:string)=>{assert.equal(tag,'canvas');const canvas=new RecordingCanvas();temporary.push(canvas);return canvas;},
 }});
 Object.defineProperty(globalThis,'Image',{configurable:true,value:CaptureImage});
 try{await run(temporary);}finally{
  if(oldDocument)Object.defineProperty(globalThis,'document',oldDocument);else Reflect.deleteProperty(globalThis,'document');
  if(oldImage)Object.defineProperty(globalThis,'Image',oldImage);else Reflect.deleteProperty(globalThis,'Image');
 }
}
const near=(actual:number,expected:number)=>assert.ok(Math.abs(actual-expected)<1e-8,`${actual} !== ${expected}`);

const gridLayouts=[
 {id:'plain-2x2',count:4,width:937,height:838},
 {id:'plain-3x2',count:6,width:937,height:1202},
 {id:'meme-2x2',count:2,width:837,height:763},
 {id:'meme-3x2',count:3,width:837,height:1060},
 {id:'meme-4x2',count:4,width:837,height:1356},
] as const;
function filledDraft(layout:typeof gridLayouts[number]){
 const draft=createDraft(layout.id.startsWith('meme-')?'meme':'plain',layout.id);
 draft.shots=draft.shots.map((_,index)=>`full-capture-fixture-${index}`);
 if(draft.kind==='meme')draft.memeImages=draft.shots.map((_,index)=>`full-capture-meme-fixture-${index}`);
 return draft;
}

test('all filters preserve full 4:3 captures in Plain grids and every Meme size',async()=>{
 await withCaptureCanvas(async temporary=>{
  for(const layout of gridLayouts){
   const draft=filledDraft(layout);
   const composition=getComposition(draft.layout);
   const rectangles=draft.kind==='meme'?composition.frameRects.flatMap((rect,index)=>[rect,composition.memeRects[index]]):composition.frameRects;
   for(const filter of filters){
    draft.filter=filter.id;temporary.length=0;
    const canvas=new RecordingCanvas();
    await renderComposition(canvas as unknown as HTMLCanvasElement,draft);
    assert.equal(canvas.width,layout.width);assert.equal(canvas.height,layout.height);
    assert.equal(canvas.context.images.length,rectangles.length,filter.id);
    canvas.context.images.forEach((image,index)=>{
     const rect=rectangles[index];
     // An uncropped source occupies exactly its slot: no overdraw, stretching or clipped edges.
     near(image.x,rect.x);near(image.y,rect.y);near(image.w,rect.w);near(image.h,rect.h);
     near(image.source.width/image.source.height,rect.w/rect.h);
    });
    if(filter.id==='pixel'){
     assert.equal(temporary.length,rectangles.length);
     for(const tiny of temporary){
      const image=tiny.context.images[0];
      near(image.x,0);near(image.y,0);near(image.w,tiny.width);near(image.h,tiny.height);
      near(tiny.width/tiny.height,4/3);
     }
    }
   }
  }
 });
});

test('caption and date have separate space below the photos and obey their visibility toggles',async()=>{
 await withCaptureCanvas(async()=>{
  for(const layout of gridLayouts){
   const draft=filledDraft(layout);
   draft.caption='a little moment, forever yours';
   draft.dateTaken='2026-12-04T04:00:00Z';
   const composition=getComposition(draft.layout);
   for(const showCaption of [true,false])for(const showDate of [true,false]){
    draft.showCaption=showCaption;draft.showDate=showDate;
    const canvas=new RecordingCanvas();
    await renderComposition(canvas as unknown as HTMLCanvasElement,draft);
    const texts=canvas.context.texts;
    assert.equal(texts.length,Number(showCaption)+Number(showDate));
    for(const text of texts){
     assert.equal(text.x,composition.width/2);
     assert.ok(text.y-36>composition.footerY,'text clears the bottom row of photos');
     assert.ok(text.y<composition.height-36,'text clears the bottom edge');
    }
    assert.equal(texts.some(text=>text.text===draft.caption),showCaption);
    assert.equal(texts.some(text=>text.text==='DEC 04, 2026'),showDate);
    if(showCaption&&showDate)assert.ok(texts[1].y-texts[0].y>=42);
   }
  }
 });
});

test('every layout defaults to PIXBOOTH and keeps proportional Arcade Classic captions with matching date ink',async()=>{
 assert.equal(DEFAULT_CAPTION,'PIXBOOTH');
 await withCaptureCanvas(async()=>{
  for(const layout of [...plainLayouts,...memeLayouts]){
   const draft=createDraft(layout.id.startsWith('meme-')?'meme':'plain',layout.id);
   assert.equal(draft.caption,'PIXBOOTH',layout.id);
   draft.shots=draft.shots.map((_,index)=>`full-capture-fixture-${index}`);
   if(draft.kind==='meme')draft.memeImages=draft.shots.map((_,index)=>`full-capture-meme-fixture-${index}`);
   draft.dateTaken='2026-12-05T04:00:00Z';
   for(const caption of [DEFAULT_CAPTION,'MY LITTLE MOMENTS','keep smiling']){
    draft.caption=caption;
    for(const frameColor of ['#ffd7e5','#3d3b4d']){
     draft.frameColor=frameColor;
     const canvas=new RecordingCanvas();
     await renderComposition(canvas as unknown as HTMLCanvasElement,draft);
     const [captionText,date]=canvas.context.texts;
     assert.equal(canvas.context.texts.length,2);
     assert.equal(captionText.text,caption);
     assert.ok(captionText.font.includes('"Arcade Classic"'),layout.id);
     near(Number.parseFloat(captionText.font)/canvas.width,32/438);
     assert.equal(date.text,'DEC 05, 2026');
     assert.ok(date.font.includes('"DM Sans"'),'date retains its normal font');
     near(Number.parseFloat(date.font)/canvas.width,16/438);
     assert.equal(captionText.color,date.color,'caption and date share the exact same ink');
     assert.equal(date.color,frameColor==='#3d3b4d'?'#fffaf5':'#8a7286');
    }
   }
   draft.caption='';
   const canvas=new RecordingCanvas();
   await renderComposition(canvas as unknown as HTMLCanvasElement,draft);
   assert.deepEqual(canvas.context.texts.map(text=>text.text),['DEC 05, 2026'],'blank custom text stays hidden');
  }
 });
});

test('GIF exports use the default and custom Arcade Classic caption style',async()=>{
 // Load the browser encoder through Vite, which resolves gifenc's ESM entry.
 const vite=await createServer({configFile:false,logLevel:'silent',server:{middlewareMode:true,hmr:false,watch:null},ssr:{noExternal:['gifenc']}});
 try{
  const {makeSessionGif}=await vite.ssrLoadModule('/src/lib/gif.ts');
  await withCaptureCanvas(async temporary=>{
   const draft=createDraft();
   for(const caption of [DEFAULT_CAPTION,'MY LITTLE MOMENTS']){
    draft.caption=caption;
    for(const frameColor of ['#ffd7e5','#3d3b4d']){
     draft.frameColor=frameColor;temporary.length=0;
     const gif=await makeSessionGif(draft);
     assert.equal(gif.type,'image/gif');
     assert.equal(new TextDecoder().decode((await gif.arrayBuffer()).slice(0,6)),'GIF89a');
     const text=temporary[0].context.texts[0];
     assert.equal(text.text,caption);
     assert.ok(text.font.includes('"Arcade Classic"'));
     near(Number.parseFloat(text.font)/temporary[0].width,32/438);
     assert.equal(text.color,frameColor==='#3d3b4d'?'#fffaf5':'#8a7286');
    }
   }
  });
 }finally{await vite.close();}
});

test('switching between strips, 2x2 and 3x2 repeatedly never carries a smaller caption size forward',async()=>{
 await withCaptureCanvas(async()=>{
  const canvas=new RecordingCanvas();
  const sequence=['plain-3','meme-2x2','plain-3x2','plain-2x2','meme-3x2','plain-3','meme-2x2','meme-4x2','plain-3x2','plain-2x2','plain-3'] as const;
  const rendered=new Map<string,{caption:number;date:number}>();
  for(const layout of sequence){
   const draft=createDraft(layout.startsWith('meme-')?'meme':'plain',layout);
   draft.shots=draft.shots.map((_,index)=>`full-capture-fixture-${index}`);
   if(draft.kind==='meme')draft.memeImages=draft.shots.map((_,index)=>`full-capture-meme-fixture-${index}`);
   canvas.context.font='8px serif';canvas.context.texts.length=0;
   await renderComposition(canvas as unknown as HTMLCanvasElement,draft);
   const [caption,date]=canvas.context.texts;
   const sizes={caption:Number.parseFloat(caption.font),date:Number.parseFloat(date.font)};
   near(sizes.caption/canvas.width,32/438);
   near(sizes.date/canvas.width,16/438);
   if(rendered.has(layout))assert.deepEqual(sizes,rendered.get(layout),layout);
   rendered.set(layout,sizes);
   // Arcade Classic's actual capital glyphs fit inside the existing footer at this scale.
   assert.ok(caption.y-sizes.caption*.563>getComposition(layout).footerY);
   assert.ok(caption.y<date.y-sizes.date*.7);
   assert.ok(date.y<canvas.height-20);
  }
 });
});

test('square, portrait and wide meme reactions fill the same photo frame without stretching under every filter',async()=>{
 await withCaptureCanvas(async temporary=>{
  const draft=filledDraft(gridLayouts[4]);
  draft.memeImages=['square-meme-1','portrait-meme-1','wide-meme-1','portrait-meme-2'];
  const composition=getComposition(draft.layout);
  for(const filter of filters){
   draft.filter=filter.id;temporary.length=0;
   const canvas=new RecordingCanvas();
   await renderComposition(canvas as unknown as HTMLCanvasElement,draft);
   for(let index=0;index<draft.memeImages.length;index++){
    const pixel=filter.id==='pixel';
    const target=pixel?temporary[index*2+1]:canvas;
    const rect=pixel?{x:0,y:0,w:target.width,h:target.height}:composition.memeRects[index];
    const image=target.context.images[pixel?0:index*2+1];
    assert.ok(image.x<=rect.x+1e-8&&image.y<=rect.y+1e-8);
    assert.ok(image.x+image.w>=rect.x+rect.w-1e-8);
    assert.ok(image.y+image.h>=rect.y+rect.h-1e-8);
    near(image.w/image.h,image.source.width/image.source.height);
    near(Math.min(image.w/rect.w,image.h/rect.h),1);
    near(image.x+image.w/2,rect.x+rect.w/2);
    near(image.y+image.h/2,rect.y+rect.h/2);
   }
  }
 });
});
