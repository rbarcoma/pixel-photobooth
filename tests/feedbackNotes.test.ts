import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {FeedbackNotes} from '../src/components/FeedbackNotes';
import {getFeedbackScroll} from '../src/lib/feedbackScroll';
import type {FeedbackRecord} from '../src/lib/types';

const note=(id:string,message:string):FeedbackRecord=>({
 id,name:`Visitor ${id}`,message,rating:5,likes:0,createdAt:'2026-12-03T12:00:00Z',
});
const render=(reviews:FeedbackRecord[])=>renderToStaticMarkup(createElement(FeedbackNotes,{reviews,onLike:()=>{}}));

test('feedback displays exactly one card and one like button per saved note',()=>{
 const reviews=[note('1','First lovely note'),note('2','Second lovely note'),note('3','Third lovely note')];
 for(const items of [reviews.slice(0,1),reviews]){
  const markup=render(items);
  assert.equal((markup.match(/class="review-note"/g)??[]).length,items.length);
  assert.equal((markup.match(/title="Like this comment"/g)??[]).length,items.length);
  assert.equal((markup.match(/<button/g)??[]).length,items.length);
  for(const item of items){
   // Check the visible message, excluding its tooltip attribute.
   assert.equal(markup.split(`>“${item.message}”</p>`).length-1,1);
  }
 }
});

test('side-scrolling wraps each original card outside the viewport without clones',()=>{
 for(const viewport of [375,1440]){
  for(const count of [1,3,10]){
   const width=325,scroll=getFeedbackScroll(viewport,width,count);
   assert.equal(scroll.start,viewport);
   assert.ok(scroll.end+width<0,'the card leaves the viewport before restarting');
   const speed=(scroll.start-scroll.end)/scroll.duration;
   assert.equal(speed,28);
   for(let index=0;index<count;index++){
    assert.equal(scroll.start+speed*scroll.delay(index),index*(width+25));
   }
   assert.ok(scroll.start-scroll.end>=count*(width+25),'all original cards fit in one lap');
  }
 }
});

test('different visitors can leave identical messages without losing a note',()=>{
 const markup=render([note('1','Love the booth!'),note('2','Love the booth!')]);
 assert.equal((markup.match(/class="review-note"/g)??[]).length,2);
 assert.ok(markup.includes('Visitor 1'));
 assert.ok(markup.includes('Visitor 2'));
});
