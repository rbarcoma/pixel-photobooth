import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {MemoryRouter} from 'react-router-dom';
import ExportConfirmation,{type ExportResult} from '../src/components/ExportConfirmation';
import {createDraft,plainLayouts,memeLayouts,restartCaptureSession} from '../src/lib/types';

test('restarting clears every photo and GIF frame while keeping the chosen layout and settings',()=>{
 for(const layout of [...plainLayouts,...memeLayouts]){
  const draft=createDraft(layout.id.startsWith('meme-')?'meme':'plain',layout.id);
  draft.shots=draft.shots.map((_,index)=>`captured-photo-${index}`);
  const frame={width:1,height:1,data:new Uint8ClampedArray([0,0,0,255]),colorSpace:'srgb'} as ImageData;
  draft.liveFrames=[frame,frame];
  draft.dateTaken='2000-01-01T00:00:00.000Z';
  draft.mode='click';draft.timer=10;draft.frameColor='#b9d9fa';draft.filter='warm';
  draft.caption='MY LITTLE MOMENTS';draft.showDate=false;
  draft.stickers=[{id:'sticker',src:'/sticker.png',x:.2,y:.3,size:.1,rotation:15}];
  if(draft.kind==='meme')draft.memeImages=draft.shots.map((_,index)=>`chosen-meme-${index}`);
  const before=Date.now();
  const restarted=restartCaptureSession(draft);
  assert.deepEqual(restarted,{
   ...draft,shots:Array(layout.count).fill(null),liveFrames:[],dateTaken:restarted.dateTaken,
  },layout.id);
  assert.ok(Date.parse(restarted.dateTaken)>=before);
  assert.ok(Date.parse(restarted.dateTaken)<=Date.now());
  assert.notEqual(restarted.shots,draft.shots);
  assert.notEqual(restarted.liveFrames,draft.liveFrames);
  assert.equal(draft.shots.filter(Boolean).length,layout.count,'existing photo state is not mutated');
  assert.equal(draft.liveFrames.length,2);
  assert.equal(draft.dateTaken,'2000-01-01T00:00:00.000Z');
 }
});

test('restarting a partial or already restarted session begins with every slot empty',()=>{
 const draft=createDraft('meme','meme-4x2');
 draft.shots[2]='only-photo';
 const restarted=restartCaptureSession(draft);
 assert.deepEqual(restarted.shots,[null,null,null,null]);
 assert.deepEqual(restartCaptureSession(restarted).shots,[null,null,null,null]);
});

function confirmation(kind:ExportResult['kind']){
 return renderToStaticMarkup(createElement(MemoryRouter,{initialEntries:['/decorate']},
  createElement(ExportConfirmation,{result:{kind,preview:'data:image/png;base64,cGhvdG8='},onClose:()=>{},onRestart:()=>{}}),
 ));
}
test('PNG and GIF download confirmations make Start new session the primary action',()=>{
 for(const kind of ['png','gif'] as const){
  const markup=confirmation(kind);
  const primary=markup.match(/<button[^>]*data-confirmation-primary[^>]*>([\s\S]*?)<\/button>/)?.[1].replace(/<[^>]+>/g,'').trim();
  assert.equal(primary,'Start new session',kind);
  assert.match(markup,/class="btn btn-outline"[^>]*>Keep decorating<\/button>/);
  assert.ok(!markup.includes('Retake session'),'the completed download offers a new session');
 }
});

test('other export confirmations keep their current actions',()=>{
 for(const kind of ['print','share','gallery'] as const){
  const markup=confirmation(kind);
  assert.ok(!markup.includes('Start new session'));
  assert.ok(markup.includes('Keep decorating'));
  if(kind==='gallery')assert.ok(markup.includes('View gallery'));
 }
});
