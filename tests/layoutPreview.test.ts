import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {existsSync,readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {LayoutPreview} from '../src/components/LayoutPreview';
import {getComposition} from '../src/lib/compositor';
import {createDraft,plainLayouts,memeLayouts,getLayoutInfo} from '../src/lib/types';

test('Plain previews use all 19 supplied images exactly once across their photo slots',()=>{
 const sources:string[]=[];
 for(const layout of plainLayouts){
  const markup=renderToStaticMarkup(createElement(LayoutPreview,{layout:layout.id,kind:'plain',maxHeight:220}));
  assert.equal((markup.match(/<img /g)??[]).length,layout.count,layout.id);
  assert.ok(!markup.includes('/assets/memes/'),layout.id);
  const images=Array.from(markup.matchAll(/<img src="([^"]+)"/g),match=>match[1]);
  assert.equal(images.length,layout.count,layout.id);
  for(const image of images){
   assert.ok(image.startsWith('/assets/plain-previews/'),layout.id);
   assert.ok(existsSync(`public${image}`),image);
  }
  sources.push(...images);
 }
 assert.equal(sources.length,19);
 assert.equal(new Set(sources).size,19);
});
test('Plain compositions retain their approved orientation and every photo fits inside the frame',()=>{
 for(const layout of plainLayouts){
  const composition=getComposition(layout.id);
  assert.ok(layout.id==='plain-2x2'?composition.width>composition.height:composition.height>composition.width,layout.id);
  assert.equal(composition.frameRects.length,layout.count,layout.id);
  for(const rect of composition.frameRects){
   assert.ok(rect.x>=0&&rect.y>=0);
   assert.ok(rect.x+rect.w<=composition.width);
   assert.ok(rect.y+rect.h<=composition.footerY);
  }
 }
});
test('the six-photo grid retains six capture slots in two columns and three rows',()=>{
 const layout=getLayoutInfo('plain-3x2');
 assert.equal(layout.count,6);assert.equal(layout.cols,2);assert.equal(layout.rows,3);
 assert.equal(createDraft('plain','plain-3x2').shots.length,6);
 const composition=getComposition('plain-3x2');
 assert.equal(composition.width,937);
 assert.equal(composition.height,1202);
 assert.equal(composition.height-composition.footerY,180);
 assert.ok(composition.frameRects.every(rect=>rect.w/rect.h===4/3));
 assert.equal(new Set(composition.frameRects.map(rect=>rect.x)).size,2);
 assert.equal(new Set(composition.frameRects.map(rect=>rect.y)).size,3);
});
test('the other Plain layouts retain their existing dimensions',()=>{
 for(const [layout,width,height] of [
  ['plain-2',438,747],['plain-3',438,1058],['plain-4',438,1369],
 ] as const){
  const composition=getComposition(layout);
  assert.equal(composition.width,width,layout);
  assert.equal(composition.height,height,layout);
 }
});
test('the four-photo Plain grid uses full 4:3 slots and the approved compact footer',()=>{
 const composition=getComposition('plain-2x2');
 assert.equal(composition.width,937);
 assert.equal(composition.height,838);
 assert.equal(composition.frameRects.length,4);
 assert.equal(new Set(composition.frameRects.map(rect=>rect.x)).size,2);
 assert.equal(new Set(composition.frameRects.map(rect=>rect.y)).size,2);
 assert.ok(composition.frameRects.every(rect=>rect.w/rect.h===4/3));
 assert.equal(composition.height-composition.footerY,150);
 assert.equal(createDraft('plain','plain-2x2').shots.length,4);
});

test('Meme previews show every photo/meme pair for 2x2, 3x2 and 4x2',()=>{
 for(const layout of memeLayouts){
  const markup=renderToStaticMarkup(createElement(LayoutPreview,{layout:layout.id,kind:'meme',maxHeight:230}));
  assert.equal((markup.match(/<img /g)??[]).length,layout.rows*2,layout.id);
  assert.equal((markup.match(/class="layout-preview-photo meme-cell"/g)??[]).length,layout.rows,layout.id);
  assert.ok(!markup.includes('object-fit:contain'),layout.id);
  assert.ok(markup.includes(`${layout.count} photos and ${layout.count} meme reactions`),layout.id);
 }
});
test('all 18 Meme preview slots use distinct images from the existing collection',()=>{
 const sources:string[]=[],hashes:string[]=[];
 for(const layout of memeLayouts){
  const markup=renderToStaticMarkup(createElement(LayoutPreview,{layout:layout.id,kind:'meme',maxHeight:230}));
  const images=Array.from(markup.matchAll(/<img src="([^"]+)"/g),match=>match[1]);
  for(const image of images){
   assert.ok(image.startsWith('/assets/memes/'),image);
   hashes.push(createHash('sha256').update(readFileSync(`public${image}`)).digest('hex'));
  }
  sources.push(...images);
 }
 assert.equal(sources.length,18);
 assert.equal(new Set(sources).size,18);
 assert.equal(new Set(hashes).size,18);
});
test('Meme exports use full 4:3 cells, the requested rows and compact caption/date footers',()=>{
 const heights={'meme-2x2':763,'meme-3x2':1060,'meme-4x2':1356};
 for(const layout of memeLayouts){
  const composition=getComposition(layout.id);
  assert.equal(composition.width,837);
  assert.equal(composition.height,heights[layout.id as keyof typeof heights]);
  assert.equal(composition.height-composition.footerY,150);
  assert.ok(layout.rows===2?composition.width>composition.height:composition.height>composition.width,layout.id);
  assert.equal(composition.frameRects.length,layout.rows);
  assert.equal(composition.memeRects.length,layout.rows);
  assert.equal(new Set(composition.frameRects.map(rect=>rect.y)).size,layout.rows);
  assert.equal(new Set([...composition.frameRects,...composition.memeRects].map(rect=>rect.x)).size,2);
  for(let i=0;i<layout.rows;i++){
   const photo=composition.frameRects[i],meme=composition.memeRects[i];
   assert.equal(photo.y,meme.y);assert.equal(photo.h,meme.h);assert.equal(photo.w,meme.w);
   assert.equal(photo.w/photo.h,4/3);
   assert.ok(photo.x+photo.w<meme.x);assert.ok(meme.x+meme.w<composition.width);
   assert.ok(photo.y+photo.h<=composition.footerY);
   assert.ok(meme.y+meme.h<=composition.footerY);
  }
 }
});
