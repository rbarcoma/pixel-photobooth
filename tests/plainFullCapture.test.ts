import {test} from 'node:test';
import assert from 'node:assert/strict';
import {getComposition,renderComposition} from '../src/lib/compositor';
import {createDraft,filters} from '../src/lib/types';

class RecordingContext {
 font='';filter='';fillStyle='';textAlign='';imageSmoothingEnabled=true;
 images:{source:{width:number;height:number};x:number;y:number;w:number;h:number}[]=[];
 texts:{text:string;x:number;y:number;font:string}[]=[];
 save(){} restore(){} beginPath(){} clip(){}
 rect(){} translate(){} scale(){} clearRect(){} fillRect(){}
 drawImage(source:{width:number;height:number},x:number,y:number,w:number,h:number){this.images.push({source,x,y,w,h});}
 fillText(text:string,x:number,y:number){this.texts.push({text,x,y,font:this.font});}
}
class RecordingCanvas {
 width=0;height=0;
 context=new RecordingContext();
 getContext(){return this.context;}
}
class CaptureImage {
 width=960;height=720;naturalWidth=960;naturalHeight=720;
 onload:(()=>void)|null=null;
 set src(_value:string){queueMicrotask(()=>this.onload?.());}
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

const gridLayouts=[{id:'plain-2x2',count:4,height:948},{id:'plain-3x2',count:6,height:1202}] as const;

test('all filters preserve the full 4:3 capture in both Plain grids',async()=>{
 await withCaptureCanvas(async temporary=>{
  for(const layout of gridLayouts){
   const draft=createDraft('plain',layout.id);
   draft.shots=draft.shots.map((_,index)=>`full-capture-fixture-${index}`);
   const composition=getComposition(draft.layout);
   for(const filter of filters){
    draft.filter=filter.id;temporary.length=0;
    const canvas=new RecordingCanvas();
    await renderComposition(canvas as unknown as HTMLCanvasElement,draft);
    assert.equal(canvas.width,937);assert.equal(canvas.height,layout.height);
    assert.equal(canvas.context.images.length,layout.count,filter.id);
    canvas.context.images.forEach((image,index)=>{
     const rect=composition.frameRects[index];
     // An uncropped source occupies exactly its slot: no overdraw, stretching or clipped edges.
     near(image.x,rect.x);near(image.y,rect.y);near(image.w,rect.w);near(image.h,rect.h);
     near(image.source.width/image.source.height,rect.w/rect.h);
    });
    if(filter.id==='pixel'){
     assert.equal(temporary.length,layout.count);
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
   const draft=createDraft('plain',layout.id);
   draft.shots=draft.shots.map((_,index)=>`full-capture-fixture-${index}`);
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
    if(showCaption&&showDate)assert.ok(texts[1].y-texts[0].y>=48);
   }
  }
 });
});
